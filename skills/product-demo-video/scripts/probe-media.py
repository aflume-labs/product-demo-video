#!/usr/bin/env python3
"""Programmatic audio/video validation for product-demo-video.

Inspects MP4/WebM/MP3/WAV artifacts using ffprobe/ffmpeg (from PATH or from a
local Remotion compositor package), reporting:
  - container & stream metadata (resolution, fps, codecs, duration, bitrate)
  - optional full-stream frame/packet decode verification (--count-frames)
  - active RMS dBFS, peak dBFS, 5th-percentile silence noise floor, and SNR
  - multi-file loudness spread and noise-floor threshold check
"""

from __future__ import annotations

import argparse
import glob
import json
import math
import os
import shutil
import struct
import subprocess
import sys
import tempfile
import wave
from pathlib import Path
from typing import Any


def find_ffmpeg_tools(compositor_dir: str | None = None) -> tuple[str, str, dict[str, str]]:
    env = dict(os.environ)

    if compositor_dir:
        cdir = Path(compositor_dir).expanduser().resolve()
        ff = cdir / "ffmpeg"
        fp = cdir / "ffprobe"
        if ff.is_file() and fp.is_file():
            env["DYLD_LIBRARY_PATH"] = f"{cdir}:{env.get('DYLD_LIBRARY_PATH', '')}".rstrip(":")
            env["LD_LIBRARY_PATH"] = f"{cdir}:{env.get('LD_LIBRARY_PATH', '')}".rstrip(":")
            return str(ff), str(fp), env

    ff_path = shutil.which("ffmpeg")
    fp_path = shutil.which("ffprobe")
    if ff_path and fp_path:
        return ff_path, fp_path, env

    # Auto-discover Remotion bundled compositor inside cwd or parent/child trees
    search_roots = [Path.cwd(), *Path.cwd().parents[:3]]
    patterns = [
        "node_modules/@remotion/compositor-*",
        "*/node_modules/@remotion/compositor-*",
        "*/*/node_modules/@remotion/compositor-*",
    ]
    for root in search_roots:
        for pat in patterns:
            for candidate in sorted(glob.glob(str(root / pat))):
                cdir = Path(candidate).resolve()
                ff = cdir / "ffmpeg"
                fp = cdir / "ffprobe"
                if ff.is_file() and fp.is_file():
                    env["DYLD_LIBRARY_PATH"] = f"{cdir}:{env.get('DYLD_LIBRARY_PATH', '')}".rstrip(":")
                    env["LD_LIBRARY_PATH"] = f"{cdir}:{env.get('LD_LIBRARY_PATH', '')}".rstrip(":")
                    return str(ff), str(fp), env

    raise SystemExit(
        "ERROR: ffmpeg/ffprobe not found in PATH or @remotion/compositor-*. "
        "Pass --compositor-dir <path> or install ffmpeg."
    )


def measure_audio_metrics(
    media_path: Path, ffmpeg: str, env: dict[str, str]
) -> dict[str, float] | None:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        wav_path = tmp.name
    try:
        res = subprocess.run(
            [ffmpeg, "-v", "error", "-y", "-i", str(media_path), "-vn", "-ac", "1", "-ar", "24000", wav_path],
            env=env,
            capture_output=True,
            text=True,
        )
        if res.returncode != 0 or not os.path.exists(wav_path) or os.path.getsize(wav_path) <= 44:
            return None
        with wave.open(wav_path, "rb") as wf:
            raw = wf.readframes(wf.getnframes())
        if len(raw) < 2:
            return None
        samples = struct.unpack(f"<{len(raw) // 2}h", raw)
        peak = max(abs(x) for x in samples) / 32768.0
        active = [x * x for x in samples if abs(x) > 120]
        active_rms = math.sqrt(sum(active) / max(1, len(active))) / 32768.0

        # 100ms sliding windows (50ms hop) to measure noise floor & speech body
        win = 2400
        if len(samples) >= win:
            wins = sorted(
                20.0 * math.log10(max(math.sqrt(sum(x * x for x in samples[i : i + win]) / win) / 32768.0, 1e-9))
                for i in range(0, len(samples) - win + 1, win // 2)
            )
            p05_floor = wins[max(0, int(len(wins) * 0.05))]
            p75_speech = wins[min(len(wins) - 1, int(len(wins) * 0.75))]
            snr = p75_speech - p05_floor
        else:
            p05_floor = -90.0
            snr = 0.0

        return {
            "active_rms_dbfs": round(20.0 * math.log10(max(active_rms, 1e-9)), 1),
            "peak_dbfs": round(20.0 * math.log10(max(peak, 1e-9)), 1),
            "noise_floor_p05_dbfs": round(p05_floor, 1),
            "snr_db": round(snr, 1),
        }
    finally:
        if os.path.exists(wav_path):
            os.remove(wav_path)


def probe_file(
    media_path: Path,
    ffmpeg: str,
    ffprobe: str,
    env: dict[str, str],
    count_frames: bool,
    measure_audio: bool,
) -> dict[str, Any]:
    raw = subprocess.check_output(
        [ffprobe, "-v", "error", "-show_format", "-show_streams", "-of", "json", str(media_path)],
        env=env,
        text=True,
    )
    data = json.loads(raw)
    fmt = data.get("format", {})
    streams = data.get("streams", [])

    result: dict[str, Any] = {
        "file": str(media_path),
        "name": media_path.name,
        "format": fmt.get("format_name"),
        "duration_sec": round(float(fmt.get("duration", 0.0)), 3),
        "size_bytes": int(fmt.get("size", 0)),
        "bit_rate": int(fmt["bit_rate"]) if fmt.get("bit_rate") else None,
        "video": None,
        "audio": None,
    }

    for s in streams:
        ctype = s.get("codec_type")
        if ctype == "video" and result["video"] is None:
            result["video"] = {
                "codec": s.get("codec_name"),
                "width": s.get("width"),
                "height": s.get("height"),
                "pix_fmt": s.get("pix_fmt"),
                "r_frame_rate": s.get("r_frame_rate"),
                "avg_frame_rate": s.get("avg_frame_rate"),
                "nb_frames": int(s["nb_frames"]) if s.get("nb_frames", "").isdigit() else None,
                "bit_rate": int(s["bit_rate"]) if s.get("bit_rate") else None,
            }
        elif ctype == "audio" and result["audio"] is None:
            result["audio"] = {
                "codec": s.get("codec_name"),
                "sample_rate": int(s["sample_rate"]) if s.get("sample_rate") else None,
                "channels": s.get("channels"),
                "bit_rate": int(s["bit_rate"]) if s.get("bit_rate") else None,
            }

    if count_frames:
        cf = subprocess.run(
            [
                ffprobe,
                "-v",
                "error",
                "-count_frames",
                "-show_entries",
                "stream=codec_type,nb_read_frames",
                "-of",
                "json",
                str(media_path),
            ],
            env=env,
            capture_output=True,
            text=True,
        )
        counted: dict[str, int] = {}
        if cf.returncode == 0:
            for s in json.loads(cf.stdout).get("streams", []):
                if s.get("nb_read_frames", "").isdigit():
                    counted[s["codec_type"]] = int(s["nb_read_frames"])
        result["decode_check"] = {
            "ok": cf.returncode == 0 and not cf.stderr.strip(),
            "read_frames": counted,
            "stderr": cf.stderr.strip() or None,
        }

    if measure_audio and result["audio"] is not None:
        result["audio_metrics"] = measure_audio_metrics(media_path, ffmpeg, env)

    return result


def collect_targets(paths: list[str]) -> list[Path]:
    exts = {".mp4", ".mov", ".webm", ".mkv", ".mp3", ".wav", ".m4a", ".aac", ".flac", ".ogg"}
    targets: list[Path] = []
    for raw in paths:
        p = Path(raw)
        if p.is_dir():
            for child in sorted(p.iterdir()):
                if child.is_file() and child.suffix.lower() in exts:
                    targets.append(child)
        elif p.is_file():
            targets.append(p)
        else:
            raise SystemExit(f"ERROR: path not found: {raw}")
    if not targets:
        raise SystemExit("ERROR: no media files found in provided paths.")
    return targets


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Validate video/audio metadata, decode integrity, loudness, and noise floor."
    )
    parser.add_argument("paths", nargs="+", help="Media files or directories to inspect")
    parser.add_argument("--compositor-dir", help="Path containing bundled ffmpeg & ffprobe")
    parser.add_argument("--count-frames", action="store_true", help="Decode and count every frame/packet")
    parser.add_argument("--no-audio-metrics", action="store_true", help="Skip PCM loudness/noise analysis")
    parser.add_argument(
        "--max-noise-floor",
        type=float,
        default=-55.0,
        help="Max acceptable p05 silence floor in dBFS for voice clips (default: -55.0)",
    )
    parser.add_argument(
        "--max-rms-spread",
        type=float,
        default=3.0,
        help="Max acceptable active RMS spread in dB across multiple clips (default: 3.0)",
    )
    parser.add_argument("--json", action="store_true", dest="as_json", help="Emit JSON output")
    args = parser.parse_args()

    ffmpeg, ffprobe, env = find_ffmpeg_tools(args.compositor_dir)
    targets = collect_targets(args.paths)

    items = [
        probe_file(t, ffmpeg, ffprobe, env, args.count_frames, not args.no_audio_metrics)
        for t in targets
    ]

    rms_vals = [
        it["audio_metrics"]["active_rms_dbfs"]
        for it in items
        if it.get("audio_metrics") is not None
    ]
    floor_vals = [
        it["audio_metrics"]["noise_floor_p05_dbfs"]
        for it in items
        if it.get("audio_metrics") is not None
    ]
    summary: dict[str, Any] = {
        "count": len(items),
        "total_duration_sec": round(sum(it["duration_sec"] for it in items), 3),
    }
    if rms_vals:
        spread = round(max(rms_vals) - min(rms_vals), 1)
        summary["rms_spread_db"] = spread
        summary["rms_spread_ok"] = spread <= args.max_rms_spread
    if floor_vals:
        worst_floor = max(floor_vals)
        summary["worst_noise_floor_dbfs"] = worst_floor
        summary["noise_floor_ok"] = worst_floor <= args.max_noise_floor

    if args.as_json:
        print(json.dumps({"items": items, "summary": summary}, indent=2, ensure_ascii=False))
        return

    for it in items:
        parts = [f"{it['name']:<32}", f"dur={it['duration_sec']:6.2f}s"]
        if it["video"]:
            v = it["video"]
            parts.append(f"vid={v['codec']} {v['width']}x{v['height']}@{v['r_frame_rate']}")
        if it["audio"]:
            a = it["audio"]
            parts.append(f"aud={a['codec']} {a['sample_rate']}Hz/{a['channels']}ch")
        if it.get("audio_metrics"):
            m = it["audio_metrics"]
            flag = "OK" if m["noise_floor_p05_dbfs"] <= args.max_noise_floor else "NOISY"
            parts.append(
                f"rms={m['active_rms_dbfs']:5.1f} peak={m['peak_dbfs']:5.1f} "
                f"floor={m['noise_floor_p05_dbfs']:6.1f} ({flag}) snr={m['snr_db']:4.1f}dB"
            )
        if it.get("decode_check"):
            dc = it["decode_check"]
            parts.append(f"decode={'PASS' if dc['ok'] else 'FAIL'} {dc['read_frames']}")
        print(" | ".join(parts))

    if len(items) > 1 or rms_vals:
        print(
            f"\nSUMMARY: files={summary['count']} total={summary['total_duration_sec']:.2f}s"
            + (
                f" | rms_spread={summary['rms_spread_db']}dB ({'PASS' if summary['rms_spread_ok'] else 'WARN'})"
                if "rms_spread_db" in summary
                else ""
            )
            + (
                f" | worst_floor={summary['worst_noise_floor_dbfs']}dBFS ({'PASS' if summary['noise_floor_ok'] else 'WARN'})"
                if "worst_noise_floor_dbfs" in summary
                else ""
            )
        )


if __name__ == "__main__":
    main()
