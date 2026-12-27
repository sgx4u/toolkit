/**
 * The space colors are mixed in. `"oklch"` turns the hue the short way
 * around and keeps mixes vivid, `"oklab"` goes straight between two colors,
 * and `"srgb"` mixes the channels as CSS `color-mix(in srgb, …)` does.
 */
export type InterpolationSpaceType = "oklch" | "oklab" | "srgb";
