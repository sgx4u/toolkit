import { getContrastRatio } from "../get-contrast-ratio/get-contrast-ratio.js";
import type { ColorInputType } from "../types/color.type.js";
import type { GetMostReadableColorArgumentsType } from "./get-most-readable-color.type.js";

const blackAndWhite: readonly string[] = ["#000000", "#ffffff"];

/**
 * Returns the candidate color with the highest WCAG 2.2 contrast on a
 * background.
 *
 * Without `candidates` it chooses between black and white, which is the text
 * color to put on a background that is only known at run time. The result is
 * the candidate as it was passed, a string or a color object, and the first one
 * wins when two have the same contrast. The highest contrast can still be below
 * a WCAG threshold. It is `undefined` when the background or any candidate is a
 * string that is not a color, when the background is not fully opaque, and when
 * there is no candidate. The input is not changed. The result is typed as your
 * candidate type, and as a `string` when black and white can be chosen.
 *
 * @decision One candidate string that is not a color gives `undefined` for the whole call. Choosing among the rest would pass over a mistyped color in silence, and every other function of the package gives `undefined` for such a string.
 * @decision The first of two candidates with the same contrast wins, so the order of `candidates` is the order of preference.
 * @example
 * getMostReadableColor({ background: "#1e3a8a" }) // "#ffffff"
 * getMostReadableColor({ background: "#fde047" }) // "#000000"
 * getMostReadableColor({ background: "white", candidates: ["#94a3b8", "#475569", "#e2e8f0"] }) // "#475569"
 * getMostReadableColor({ background: "white", candidates: ["black", "blak"] }) // undefined
 * @see {@link getContrastRatio} Gives the contrast the choice is made by.
 * @see {@link meetsWcagContrast} Checks the chosen color against a WCAG level.
 * @see {@link getNearestPassingColor} Changes a color until it passes instead of choosing one.
 */
export function getMostReadableColor<Candidate extends ColorInputType = string>(
    getMostReadableColorArguments: GetMostReadableColorArgumentsType<Candidate> & {
        candidates: readonly Candidate[];
    },
): Candidate | undefined;
export function getMostReadableColor(
    getMostReadableColorArguments: GetMostReadableColorArgumentsType & {
        candidates?: undefined;
    },
): string | undefined;
export function getMostReadableColor<Candidate extends ColorInputType = string>(
    getMostReadableColorArguments: GetMostReadableColorArgumentsType<Candidate>,
): Candidate | string | undefined;
export function getMostReadableColor({
    background,
    candidates = blackAndWhite,
}: GetMostReadableColorArgumentsType<ColorInputType>):
    ColorInputType | undefined {
    let best: ColorInputType | undefined;
    let bestRatio = 0;
    for (const candidate of candidates) {
        const ratio = getContrastRatio({ foreground: candidate, background });
        if (ratio === undefined) return undefined;
        if (ratio > bestRatio) {
            best = candidate;
            bestRatio = ratio;
        }
    }

    return best;
}
