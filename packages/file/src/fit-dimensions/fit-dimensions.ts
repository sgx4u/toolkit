import type {
    FitDimensionsArgumentsType,
    FittedDimensionsType,
} from "./fit-dimensions.type.js";

/**
 * Works out the size of a picture resized to fit a box, keeping its shape.
 *
 * Use it before a resize, or to reserve the space of a picture before it
 * loads. The sides are whole pixels and at least 1, also for a very long and
 * thin picture. They are rounded, so a side can pass a box whose own side is
 * not a whole number by less than a pixel. With only one side of the box, that
 * side decides. A picture smaller than the box keeps its size unless
 * `isEnlarging` is set, also with `"cover"`, so it may then not fill the box.
 *
 * @throws {@link RangeError} When a side is not a finite number above 0.
 * @example
 * fitDimensions({ width: 4000, height: 3000, boxWidth: 800, boxHeight: 800 }) // { width: 800, height: 600 }
 * fitDimensions({ width: 4000, height: 3000, boxWidth: 800, boxHeight: 800, fit: "cover" }) // { width: 1067, height: 800 }
 * fitDimensions({ width: 100, height: 50, boxWidth: 800 }) // { width: 100, height: 50 }
 * @see {@link getImageDimensions} Reads the size of a picture from its bytes.
 */
export function fitDimensions({
    width,
    height,
    boxWidth,
    boxHeight,
    fit = "contain",
    isEnlarging = false,
}: FitDimensionsArgumentsType): FittedDimensionsType {
    const sides = { width, height, boxWidth, boxHeight };
    for (const [name, value] of Object.entries(sides)) {
        if (value === undefined || (value > 0 && value < Infinity)) continue;

        throw new RangeError(
            `fitDimensions: ${name} must be a finite number above 0, received ${value}`,
        );
    }

    const scales = [
        ...(boxWidth === undefined ? [] : [boxWidth / width]),
        ...(boxHeight === undefined ? [] : [boxHeight / height]),
    ];
    const fitted =
        scales.length === 0
            ? 1
            : fit === "cover"
              ? Math.max(...scales)
              : Math.min(...scales);
    const scale = isEnlarging ? fitted : Math.min(fitted, 1);

    return {
        width: Math.max(1, Math.round(width * scale)),
        height: Math.max(1, Math.round(height * scale)),
    };
}
