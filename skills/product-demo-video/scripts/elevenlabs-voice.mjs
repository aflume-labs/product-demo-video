#!/usr/bin/env node
/**
 * ElevenLabs voice audition & per-scene voice-over generator for product-demo-video.
 *
 * Uses the authenticated `@elevenlabs/cli` (via npx) and `probe-media.py` to:
 *   1. Audition multiple candidate voices on one domain-heavy test sentence and
 *      compare duration, active RMS, and silence noise floor (target < -55 dBFS).
 *   2. Generate per-scene MP3s from a JSON script with request stitching
 *      (previous_text / next_text) and write a synced manifest.json.
 *
 * Defaults to `eleven_multilingual_v2` + `use_speaker_boost: true` because
 * Voice Library clones in `eleven_v4` can preserve room noise from source samples.
 */

import { execFile } from "node:child_process";
import * as fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROBE_SCRIPT = path.join(SCRIPT_DIR, "probe-media.py");

function usage() {
  console.log(`Usage:
  elevenlabs-voice.mjs audition --text "<sample>" --voices "<id1:label1,id2:label2>" --out-dir <dir> [options]
  elevenlabs-voice.mjs generate --scenes <scenes.json> --voice-id <id> --out-dir <dir> [options]

Options:
  --model <id>              Model ID (default: eleven_multilingual_v2)
  --language-code <code>    ISO 639-1 code (ignored on eleven_multilingual_v2; e.g. pt for eleven_v4)
  --output-format <fmt>     ElevenLabs format (default: mp3_44100_192)
  --stability <0..1>        Voice stability (default: 0.52)
  --similarity-boost <0..1> Similarity boost (default: 0.80)
  --style <0..1>            Style exaggeration (v2/v3 only, default: 0.14)
  --speed <num>             Speech speed multiplier (v2/v3 only, default: 1.05)
  --no-speaker-boost        Disable use_speaker_boost (v2/v3 only)
  --compositor-dir <dir>    Optional Remotion compositor dir for ffprobe/ffmpeg
  --help                    Show this help

scenes.json format:
  [
    { "id": "scene-01", "title": "Opening", "text": "..." },
    { "id": "scene-02", "title": "Dashboard", "text": "..." }
  ]`);
}

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const opts = {
    model: "eleven_multilingual_v2",
    outputFormat: "mp3_44100_192",
    stability: "0.52",
    similarityBoost: "0.80",
    style: "0.14",
    speed: "1.05",
    speakerBoost: true,
    languageCode: null,
    compositorDir: null,
  };
  for (let i = 0; i < rest.length; i++) {
    const k = rest[i];
    if (k === "--help" || k === "-h") return { command: "help", opts };
    if (k === "--no-speaker-boost") {
      opts.speakerBoost = false;
      continue;
    }
    const v = rest[i + 1];
    if (v === undefined) throw new Error(`Missing value for ${k}`);
    i++;
    if (k === "--text") opts.text = v;
    else if (k === "--voices") opts.voices = v;
    else if (k === "--scenes") opts.scenes = v;
    else if (k === "--voice-id") opts.voiceId = v;
    else if (k === "--out-dir") opts.outDir = v;
    else if (k === "--model") opts.model = v;
    else if (k === "--language-code") opts.languageCode = v;
    else if (k === "--output-format") opts.outputFormat = v;
    else if (k === "--stability") opts.stability = v;
    else if (k === "--similarity-boost") opts.similarityBoost = v;
    else if (k === "--style") opts.style = v;
    else if (k === "--speed") opts.speed = v;
    else if (k === "--compositor-dir") opts.compositorDir = v;
    else throw new Error(`Unknown option: ${k}`);
  }
  return { command, opts };
}

function buildConvertArgs({ voiceId, text, outPath, previousText, nextText, opts }) {
  const isV4 = opts.model.startsWith("eleven_v4");
  const isMv2 = opts.model === "eleven_multilingual_v2";
  const args = [
    "-y",
    "@elevenlabs/cli@latest",
    "text-to-speech",
    "convert",
    "--voice-id",
    voiceId,
    "--model-id",
    opts.model,
    "--output-format",
    opts.outputFormat,
    "--apply-text-normalization",
    "on",
    "--voice-settings.stability",
    String(opts.stability),
    "--voice-settings.similarity-boost",
    String(opts.similarityBoost),
    "--text",
    text,
    "-o",
    outPath,
  ];
  if (opts.languageCode && !isMv2) {
    args.push("--language-code", opts.languageCode);
  }
  if (!isV4) {
    args.push("--voice-settings.style", String(opts.style));
    args.push("--voice-settings.speed", String(opts.speed));
    args.push("--voice-settings.use-speaker-boost", opts.speakerBoost ? "true" : "false");
  }
  if (previousText) args.push("--previous-text", previousText);
  if (nextText) args.push("--next-text", nextText);
  return args;
}

async function runProbe(target, compositorDir, asJson = false) {
  const args = [PROBE_SCRIPT, target];
  if (compositorDir) args.push("--compositor-dir", compositorDir);
  if (asJson) args.push("--json");
  const { stdout } = await execFileAsync("python3", args, { maxBuffer: 10 * 1024 * 1024 });
  return asJson ? JSON.parse(stdout) : stdout;
}

async function cmdAudition(opts) {
  if (!opts.text || !opts.voices || !opts.outDir) {
    throw new Error("audition requires --text, --voices, and --out-dir");
  }
  await fs.mkdir(opts.outDir, { recursive: true });
  const entries = opts.voices.split(",").map((pair) => {
    const [id, label] = pair.split(":").map((s) => s.trim());
    if (!id) throw new Error(`Invalid voice entry: ${pair}`);
    return { id, label: (label || id).replace(/[^a-zA-Z0-9_-]+/g, "-") };
  });

  for (const { id, label } of entries) {
    const outPath = path.join(opts.outDir, `${label}.mp3`);
    console.log(`Auditioning ${label} (${id}) with ${opts.model}...`);
    const args = buildConvertArgs({ voiceId: id, text: opts.text, outPath, opts });
    await execFileAsync("npx", args, { maxBuffer: 20 * 1024 * 1024 });
  }

  console.log("\n=== Audition Quality Report (target noise floor <= -55 dBFS) ===");
  try {
    const report = await runProbe(opts.outDir, opts.compositorDir, false);
    console.log(report.trim());
  } catch (err) {
    console.warn("Note: skipped probe-media.py:", err.message);
  }
}

async function cmdGenerate(opts) {
  if (!opts.scenes || !opts.voiceId || !opts.outDir) {
    throw new Error("generate requires --scenes, --voice-id, and --out-dir");
  }
  const scenes = JSON.parse(await fs.readFile(opts.scenes, "utf8"));
  if (!Array.isArray(scenes) || scenes.length === 0) {
    throw new Error("scenes.json must be a non-empty array");
  }
  await fs.mkdir(opts.outDir, { recursive: true });

  const manifest = [];
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const file = `${scene.id}.mp3`;
    const outPath = path.join(opts.outDir, file);
    console.log(`[${i + 1}/${scenes.length}] Generating ${file} (${scene.title || scene.id})...`);
    const args = buildConvertArgs({
      voiceId: opts.voiceId,
      text: scene.text,
      outPath,
      previousText: i > 0 ? scenes[i - 1].text : undefined,
      nextText: i < scenes.length - 1 ? scenes[i + 1].text : undefined,
      opts,
    });
    await execFileAsync("npx", args, { maxBuffer: 20 * 1024 * 1024 });
    const st = await fs.stat(outPath);
    manifest.push({
      id: scene.id,
      title: scene.title || scene.id,
      text: scene.text,
      file,
      bytes: st.size,
      voiceId: opts.voiceId,
      modelId: opts.model,
    });
  }

  try {
    const probed = await runProbe(opts.outDir, opts.compositorDir, true);
    const byName = new Map(probed.items.map((it) => [it.name, it]));
    for (const item of manifest) {
      const m = byName.get(item.file);
      if (m) {
        item.durationSec = m.duration_sec;
        if (m.audio_metrics) {
          item.activeRmsDbfs = m.audio_metrics.active_rms_dbfs;
          item.peakDbfs = m.audio_metrics.peak_dbfs;
          item.noiseFloorP05Dbfs = m.audio_metrics.noise_floor_p05_dbfs;
        }
      }
    }
    console.log(
      `\nAudio summary: total=${probed.summary.total_duration_sec}s | ` +
        `rms_spread=${probed.summary.rms_spread_db}dB | ` +
        `worst_floor=${probed.summary.worst_noise_floor_dbfs}dBFS`,
    );
  } catch (err) {
    console.warn("Note: skipped probe-media.py:", err.message);
  }

  const manifestPath = path.join(opts.outDir, "manifest.json");
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`Saved ${manifestPath}`);
}

const { command, opts } = parseArgs(process.argv.slice(2));
if (!command || command === "help" || command === "--help" || command === "-h") {
  usage();
  process.exit(0);
}
if (command === "audition") {
  await cmdAudition(opts);
} else if (command === "generate") {
  await cmdGenerate(opts);
} else {
  usage();
  process.exit(1);
}
