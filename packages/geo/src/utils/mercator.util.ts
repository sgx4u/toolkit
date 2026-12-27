import type { CoordinateType } from "../types/geo.type.js";
import { readRadians } from "./sphere.util.js";

/**
 * Where a checked coordinate falls on the Web Mercator square, with both
 * values from 0 to 1, counted from the west and from the north. A latitude
 * past about ±85.05 is held at the edge.
 */
export function projectMercator({ latitude, longitude }: CoordinateType): {
    x: number;
    y: number;
} {
    const y = 0.5 - Math.asinh(Math.tan(readRadians(latitude))) / (2 * Math.PI);

    return {
        x: (longitude + 180) / 360,
        y: Math.min(1, Math.max(0, y)),
    };
}
