/**
 * How a value between two steps is rounded: `"halfExpand"` to the nearest, a
 * half away from zero; `"halfEven"` to the nearest, a half to the even step;
 * `"ceil"` up; `"floor"` down; `"trunc"` towards zero.
 */
export type RoundingModeType =
    "halfExpand" | "halfEven" | "ceil" | "floor" | "trunc";
