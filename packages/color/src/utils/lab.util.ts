import type { RgbChannelsType } from "../types/color.type.js";
import { linearizeChannel } from "./srgb.util.js";

/** A color in CIE L*a*b*. */
export type LabColorType = {
    lightness: number;
    a: number;
    b: number;
};

/** D65 white point used with sRGB, as CIE 15. */
const d65X = 0.95047;
const d65Y = 1;
const d65Z = 1.08883;

/** CIE Lab breakpoint (6/29)^3 and the linear slope 1/(3*(6/29)^2). */
const labEpsilon = /* @__PURE__ */ (() => 216 / 24389)();
const labKappa = /* @__PURE__ */ (() => 24389 / 27)();

/** Converts sRGB channels to CIE L*a*b* under D65. */
export function srgbToLab(color: RgbChannelsType): LabColorType {
    const red = linearizeChannel(color.red);
    const green = linearizeChannel(color.green);
    const blue = linearizeChannel(color.blue);
    const x = 0.4124564 * red + 0.3575761 * green + 0.1804375 * blue;
    const y = 0.2126729 * red + 0.7151522 * green + 0.072175 * blue;
    const z = 0.0193339 * red + 0.119192 * green + 0.9503041 * blue;
    const fx = labPivot(x / d65X);
    const fy = labPivot(y / d65Y);
    const fz = labPivot(z / d65Z);

    return {
        lightness: 116 * fy - 16,
        a: 500 * (fx - fy),
        b: 200 * (fy - fz),
    };
}

/** Applies the CIE Lab pivot to a white-relative XYZ channel. */
function labPivot(value: number): number {
    return value > labEpsilon
        ? Math.cbrt(value)
        : (labKappa * value + 16) / 116;
}
