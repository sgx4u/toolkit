/** Converts one sRGB channel, 0 to 255, to linear light, 0 to 1, with the IEC 61966-2-1 threshold 0.04045. */
export function linearizeChannel(channel: number): number {
    const encoded = channel / 255;

    return encoded <= 0.04045
        ? encoded / 12.92
        : ((encoded + 0.055) / 1.055) ** 2.4;
}

/** Converts linear light to one sRGB channel, 0 to 255 and not rounded; light outside 0 to 1 gives the nearest end. */
export function encodeChannel(linear: number): number {
    const light = clamp(linear, 0, 1);
    const encoded =
        light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055;

    return encoded * 255;
}

/** Returns `value`, or the nearer limit when it lies outside `lower` to `upper`. */
export function clamp(value: number, lower: number, upper: number): number {
    return Math.min(Math.max(value, lower), upper);
}
