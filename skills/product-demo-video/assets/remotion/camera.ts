/**
 * Product-agnostic Remotion camera rig for smooth screen-recording zooms & pans.
 *
 * Uses normalized 0..1 focal coordinates inside the capture viewport and clamps
 * translation automatically so zoomed frames never expose empty viewport edges.
 * Returns CSS `scale` / `translate` properties (Remotion markup best practice).
 */

import type { CSSProperties } from "react";
import { Easing } from "remotion";

export interface CameraKeyframe {
  /** Timestamp in seconds relative to the start of the scene/clip. */
  readonly atSec: number;
  /** Zoom factor (>= 1.0 keeps full viewport coverage when clamped). */
  readonly scale: number;
  /** Normalized horizontal focal point (0 = left edge, 0.5 = center, 1 = right edge). */
  readonly focusX: number;
  /** Normalized vertical focal point (0 = top edge, 0.5 = center, 1 = bottom edge). */
  readonly focusY: number;
}

export interface CameraViewport {
  readonly width: number;
  readonly height: number;
}

export interface CameraTransform {
  readonly scale: number;
  readonly tx: number;
  readonly ty: number;
}

export interface CameraOptions {
  readonly easing?: (t: number) => number;
  /** Keep zoomed media covering the entire viewport with no exposed gutters (default: true). */
  readonly clampEdges?: boolean;
}

export const EASE_CAMERA_SMOOTH = Easing.bezier(0.37, 0, 0.22, 1);
export const EASE_CAMERA_OUT = Easing.bezier(0.22, 1, 0.36, 1);

export function computeCameraTransform(
  kf: Pick<CameraKeyframe, "scale" | "focusX" | "focusY">,
  viewport: CameraViewport,
  clampEdges = true,
): CameraTransform {
  const s = kf.scale;
  const rawTx = (0.5 - kf.focusX) * viewport.width * (s - 1);
  const rawTy = (0.5 - kf.focusY) * viewport.height * (s - 1);

  if (!clampEdges || s <= 1) {
    return { scale: s, tx: rawTx, ty: rawTy };
  }

  const maxTx = (viewport.width * (s - 1)) / 2;
  const maxTy = (viewport.height * (s - 1)) / 2;

  return {
    scale: s,
    tx: Math.max(-maxTx, Math.min(maxTx, rawTx)),
    ty: Math.max(-maxTy, Math.min(maxTy, rawTy)),
  };
}

export function evaluateCamera(
  sec: number,
  keyframes: readonly CameraKeyframe[],
  viewport: CameraViewport,
  options: CameraOptions = {},
): CameraTransform {
  const easing = options.easing ?? EASE_CAMERA_SMOOTH;
  const clampEdges = options.clampEdges ?? true;

  if (keyframes.length === 0) {
    return { scale: 1, tx: 0, ty: 0 };
  }
  if (sec <= keyframes[0].atSec) {
    return computeCameraTransform(keyframes[0], viewport, clampEdges);
  }
  const last = keyframes[keyframes.length - 1];
  if (sec >= last.atSec) {
    return computeCameraTransform(last, viewport, clampEdges);
  }

  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (sec >= a.atSec && sec <= b.atSec) {
      const span = Math.max(0.0001, b.atSec - a.atSec);
      const t = easing((sec - a.atSec) / span);
      return computeCameraTransform(
        {
          scale: a.scale + (b.scale - a.scale) * t,
          focusX: a.focusX + (b.focusX - a.focusX) * t,
          focusY: a.focusY + (b.focusY - a.focusY) * t,
        },
        viewport,
        clampEdges,
      );
    }
  }

  return computeCameraTransform(last, viewport, clampEdges);
}

export function cameraStyle(transform: CameraTransform): CSSProperties {
  return {
    transformOrigin: "center center",
    scale: `${transform.scale}`,
    translate: `${transform.tx}px ${transform.ty}px`,
  };
}
