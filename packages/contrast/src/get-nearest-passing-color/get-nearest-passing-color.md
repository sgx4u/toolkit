# `getNearestPassingColor`

Returns the nearest sRGB color whose contrast against the background meets the WCAG threshold.

## Import

```ts
import { getNearestPassingColor } from "@sgx4u/contrast";
```

## Signature

```ts
function getNearestPassingColor(
    options: GetNearestPassingColorArgumentsType,
): string | undefined;
```

## Parameters

### `foreground`

- **Type:** `string | RgbColor`
- **Required:** yes
- **Default:**
- **Meaning:** The color to adjust. A translucent foreground is composited over the background first, and the search starts from that visible color.

### `background`

- **Type:** `string | RgbColor`
- **Required:** yes
- **Default:**
- **Meaning:** The color that stays put. A translucent background returns `undefined`, because the backdrop behind it is unknown.

### `level`

- **Type:** `"AA" | "AAA"`
- **Required:** no
- **Default:** `"AA"`
- **Meaning:** The WCAG 2.2 level the result must meet.

### `usage`

- **Type:** `"normal-text" | "large-text" | "non-text"`
- **Required:** no
- **Default:** `"normal-text"`
- **Meaning:** How the contrast is used. Large text is at least 18pt, or at least 14pt and bold. Non-text has no AAA criterion, so AAA non-text uses 3:1.

## Examples

```ts
getNearestPassingColor({ foreground: "black", background: "white" });
// "#000000"

getNearestPassingColor({ foreground: "red", background: "white" });
// "#ee0000"

getNearestPassingColor({
    foreground: "#808080",
    background: "#808080",
    level: "AAA",
});
// undefined
```

## Edge cases

The result is a lowercase `#rrggbb`. When the foreground already meets the threshold, the result is that color normalized to 8-bit sRGB, after compositing a translucent foreground. Otherwise the foreground is converted to OKLCH and its lightness is binary-searched toward black and toward white, keeping the hue. At each step chroma is reduced until the color is inside sRGB, at constant lightness and hue. The search keeps the side whose lightness moves less. An equal move prefers the lighter color. A neutral gray stays neutral. The result, when defined, meets `meetsWcagContrast` for the same options. `undefined` means neither black nor white can reach the threshold, so the background has to change. An unrecognized color or a translucent background also returns `undefined`. A value that is not a non-array object, a color of the wrong type, or an unknown `level` or `usage`, throws `TypeError`. The message names the argument and the received value. The argument is not modified. No color string throws.

## Related

- [`meetsWcagContrast`](../meets-wcag-contrast/meets-wcag-contrast.md) is the check the returned color passes.
- [`getWcagContrastLevel`](../get-wcag-contrast-level/get-wcag-contrast-level.md) reports the level of a pair without changing either color.
