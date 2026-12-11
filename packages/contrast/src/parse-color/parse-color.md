# `parseColor`

Parses a CSS sRGB color into channels from 0 to 255 and an alpha from 0 to 1.

## Import

```ts
import { parseColor } from "@sgx4u/contrast";
```

## Signature

```ts
function parseColor(value: string): (RgbColor & { alpha: number }) | undefined;
```

`RgbColor` is `{ red: number; green: number; blue: number; alpha?: number }`. Channels are not rounded. `alpha` on the returned color is always present.

## Parameters

### `value`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** A CSS color in hex, `rgb()` / `rgba()`, `hsl()` / `hsla()`, one of the 148 named colors, or `transparent`.

## Examples

```ts
parseColor("#f00");
// { red: 255, green: 0, blue: 0, alpha: 1 }

parseColor("rgb(255 0 0 / 50%)");
// { red: 255, green: 0, blue: 0, alpha: 0.5 }

parseColor("hsl(120, 100%, 50%)");
// { red: 0, green: 255, blue: 0, alpha: 1 }

parseColor("rebeccapurple");
// { red: 102, green: 51, blue: 153, alpha: 1 }

parseColor("transparent");
// { red: 0, green: 0, blue: 0, alpha: 0 }
```

## Edge cases

Surrounding CSS whitespace (space, tab, line feed, carriage return, and form feed) is ignored, and so is that whitespace inside a function. Another space, such as U+00A0 or U+3000, makes the value invalid, as it does in a browser, and so does any other non-ASCII character. Names and units ignore ASCII case only. Hex digits are case-insensitive. `#rgb` and `#rgba` expand each digit, and an 8-digit or 4-digit hex stores alpha as the integer divided by 255. `rgb()` and `rgba()` accept comma syntax and space syntax, with numbers or percentages and an optional alpha. Comma syntax cannot mix numbers and percentages, and cannot use `/`. Space syntax may mix them. `hsl()` and `hsla()` take a hue in degrees, `deg`, `turn`, `rad`, or `grad`, including numbers above 360 and negative numbers, which wrap. Legacy comma syntax requires saturation and lightness as percentages. Space syntax also accepts a number on the 0 to 100 scale, where `50` and `50%` are the same. A component outside the sRGB range is clamped: channels to 0–255, alpha to 0–1, and saturation and lightness to 0%–100%. A decimal point in a number must be followed by a digit, so `5.` and `5.e1` are not colors. A number past the JavaScript number range, such as `1e309`, is not clamped and returns `undefined`, and so does a hue that passes it when converted to degrees. `transparent` is black at alpha 0. `currentcolor`, system colors, `hwb()`, `lab()`, `lch()`, `oklch()`, `color()`, and the keyword `none` return `undefined`. A non-string throws `TypeError`. The message names `value` and the received value. No string throws.

## Related

- [`getRelativeLuminance`](../get-relative-luminance/get-relative-luminance.md) turns a parsed color, or a color string, into WCAG relative luminance.
- [`getContrastRatio`](../get-contrast-ratio/get-contrast-ratio.md) compares two colors. A string is parsed with `parseColor` first.
