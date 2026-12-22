/**
 * Reusable Playwright helpers for crisp product demo captures (web or Electron).
 *
 * Playwright's built-in recordVideo does not render the OS pointer. This module:
 *   - injects a clean SVG pointer cursor + subtle click ripple in the page;
 *   - moves the cursor along smooth cubic-Bezier arcs before hovers and clicks;
 *   - transcodes Playwright WebM captures into intra-friendly 30fps H.264 MP4s
 *     suitable for frame-accurate Remotion <Video> playback and seeking.
 */

import { execFile } from "node:child_process";
import * as fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/**
 * Installs window.__demoCursorMove / __demoCursorClick / __demoCursorHide.
 * Pass `{ accentColor }` to match the product's visual identity.
 */
export function buildCursorInitScript({
  accentColor = "#2a6ab0",
  pointerFill = "#0e1d30",
  pointerStroke = "#ffffff",
} = {}) {
  return ({ accent, fill, stroke }) => {
    const ensure = () => {
      if (!document.body) return null;
      let cursor = document.getElementById("__demo_cursor");
      if (!cursor) {
        cursor = document.createElement("div");
        cursor.id = "__demo_cursor";
        cursor.style.cssText = [
          "position:fixed",
          "left:640px",
          "top:400px",
          "width:24px",
          "height:24px",
          "pointer-events:none",
          "z-index:2147483647",
          "transform:translate(-2px,-2px)",
          "transition:opacity 180ms ease",
          "opacity:0",
          "filter:drop-shadow(0 2px 4px rgba(0,0,0,0.28))",
        ].join(";");
        cursor.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4.5 2.5L4.5 19.2L8.9 15.1L12.1 21.4L14.7 20.1L11.5 13.8L17.4 13.8L4.5 2.5Z"
            fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>
        </svg>`;
        document.body.appendChild(cursor);
      }
      return cursor;
    };

    window.__demoCursorMove = (x, y, visible = true) => {
      const el = ensure();
      if (!el) return;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.opacity = visible ? "1" : "0";
    };

    window.__demoCursorHide = () => {
      const el = document.getElementById("__demo_cursor");
      if (el) el.style.opacity = "0";
    };

    window.__demoCursorClick = (x, y) => {
      if (!document.body) return;
      const ring = document.createElement("div");
      ring.style.cssText = [
        "position:fixed",
        `left:${x}px`,
        `top:${y}px`,
        "width:14px",
        "height:14px",
        "border-radius:9999px",
        `border:2.5px solid ${accent}`,
        "background:transparent",
        "pointer-events:none",
        "z-index:2147483646",
        "transform:translate(-50%,-50%) scale(0.6)",
        "opacity:0.9",
        "transition:transform 360ms cubic-bezier(0.22,1,0.36,1), opacity 360ms ease-out",
      ].join(";");
      document.body.appendChild(ring);
      requestAnimationFrame(() => {
        ring.style.transform = "translate(-50%,-50%) scale(2.8)";
        ring.style.opacity = "0";
      });
      setTimeout(() => ring.remove(), 400);
    };
  };
}

export class CursorDriver {
  constructor(page, options = {}) {
    this.page = page;
    this.x = options.startX ?? 640;
    this.y = options.startY ?? 400;
    this.colors = {
      accent: options.accentColor ?? "#2a6ab0",
      fill: options.pointerFill ?? "#0e1d30",
      stroke: options.pointerStroke ?? "#ffffff",
    };
  }

  async init() {
    await this.page.evaluate(buildCursorInitScript(), this.colors);
  }

  async hide() {
    await this.page.evaluate(() => window.__demoCursorHide?.());
  }

  async moveTo(tx, ty, durationMs = 460) {
    const sx = this.x;
    const sy = this.y;
    const steps = Math.max(12, Math.round(durationMs / 16));
    const cx = (sx + tx) / 2 + (ty - sy) * 0.08;
    const cy = (sy + ty) / 2 - (tx - sx) * 0.06;

    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      const t = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      const x = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cx + t * t * tx;
      const y = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * cy + t * t * ty;
      await this.page.mouse.move(x, y);
      await this.page.evaluate(
        ([px, py]) => window.__demoCursorMove?.(px, py, true),
        [x, y],
      );
      await this.page.waitForTimeout(Math.max(8, Math.round(durationMs / steps)));
    }
    this.x = tx;
    this.y = ty;
  }

  async moveToLocator(locator, durationMs = 460, offset = { dx: 0, dy: 0 }) {
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    if (!box) throw new Error("CursorDriver: target locator has no boundingBox");
    const tx = box.x + box.width / 2 + (offset.dx ?? 0);
    const ty = box.y + box.height / 2 + (offset.dy ?? 0);
    await this.moveTo(tx, ty, durationMs);
    return { tx, ty, box };
  }

  async clickLocator(locator, durationMs = 460, pauseAfterMs = 180) {
    const { tx, ty } = await this.moveToLocator(locator, durationMs);
    await this.page.waitForTimeout(90);
    await this.page.evaluate(
      ([px, py]) => window.__demoCursorClick?.(px, py),
      [tx, ty],
    );
    await locator.click();
    if (pauseAfterMs > 0) await this.page.waitForTimeout(pauseAfterMs);
    return { tx, ty };
  }

  async typeText(text, delayMs = 30) {
    await this.page.keyboard.type(text, { delay: delayMs });
  }
}

/**
 * Resolves ffmpeg & ffprobe from a Remotion compositor dir or system PATH.
 */
export function resolveFfmpeg(compositorDir = null) {
  if (compositorDir) {
    const ff = path.join(compositorDir, "ffmpeg");
    const fp = path.join(compositorDir, "ffprobe");
    if (fs.existsSync(ff) && fs.existsSync(fp)) {
      return {
        ffmpeg: ff,
        ffprobe: fp,
        env: {
          ...process.env,
          DYLD_LIBRARY_PATH: `${compositorDir}:${process.env.DYLD_LIBRARY_PATH ?? ""}`,
          LD_LIBRARY_PATH: `${compositorDir}:${process.env.LD_LIBRARY_PATH ?? ""}`,
        },
      };
    }
  }
  return { ffmpeg: "ffmpeg", ffprobe: "ffprobe", env: { ...process.env } };
}

/**
 * Transcodes a raw Playwright WebM capture into an intra-friendly H.264 MP4
 * trimmed cleanly at `trimStartSec` for frame-accurate Remotion playback.
 */
export async function transcodeForRemotion({
  rawPath,
  mp4Path,
  trimStartSec = 0,
  fps = 30,
  crf = 16,
  compositorDir = null,
}) {
  const { ffmpeg, ffprobe, env } = resolveFfmpeg(compositorDir);
  await execFileAsync(
    ffmpeg,
    [
      "-y",
      "-ss",
      Math.max(0, trimStartSec).toFixed(3),
      "-i",
      rawPath,
      "-r",
      String(fps),
      "-c:v",
      "libx264",
      "-preset",
      "slow",
      "-crf",
      String(crf),
      "-g",
      String(Math.max(15, Math.round(fps / 2))),
      "-pix_fmt",
      "yuv420p",
      "-an",
      "-movflags",
      "+faststart",
      mp4Path,
    ],
    { env, maxBuffer: 20 * 1024 * 1024 },
  );
  const { stdout } = await execFileAsync(
    ffprobe,
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=nw=1:nk=1",
      mp4Path,
    ],
    { env },
  );
  return {
    rawPath,
    mp4Path,
    durationSec: Number(Number(stdout.trim()).toFixed(3)),
  };
}
