import { assertPositiveInteger } from "./number.util.js";

/** Where one window sits in an array: `start` inclusive, `end` exclusive. */
export type WindowBoundsType = { start: number; end: number };

/**
 * Lists the windows of an array that start at `0`, `step`, `2 * step`, and so
 * on. A window that starts within `size` of the end holds only the items that
 * remain, so it is shorter than `size`, and is dropped unless `partial` is
 * `true`.
 *
 * @throws {@link RangeError} When `size` or `step` is not a positive integer.
 */
export function listWindowBounds({
    functionName,
    length,
    size,
    step,
    partial,
}: {
    functionName: string;
    length: number;
    size: number;
    step: number;
    partial: boolean;
}): WindowBoundsType[] {
    assertPositiveInteger({ functionName, name: "size", value: size });
    assertPositiveInteger({ functionName, name: "step", value: step });

    const windows: WindowBoundsType[] = [];
    for (let start = 0; start < length; start += step) {
        const end = Math.min(start + size, length);
        if (!partial && end - start < size) break;

        windows.push({ start, end });
    }

    return windows;
}
