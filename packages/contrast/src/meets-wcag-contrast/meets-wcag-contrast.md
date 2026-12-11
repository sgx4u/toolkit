# `meetsWcagContrast`

Reports whether a foreground and background meet a WCAG 2.2 contrast threshold.

## Import

```ts
import { meetsWcagContrast } from "@sgx4u/contrast";
```

## Signature

```ts
function meetsWcagContrast(
    options: MeetsWcagContrastArgumentsType,
): boolean | undefined;
```

## Parameters

### `foreground`

- **Type:** `string | RgbColor`
- **Required:** yes
- **Default:**
- **Meaning:** The color drawn on top. A translucent foreground is composited over the background first.

### `background`

- **Type:** `string | RgbColor`
- **Required:** yes
- **Default:**
- **Meaning:** The color behind the foreground. A translucent background returns `undefined`.

### `level`

- **Type:** `"AA" | "AAA"`
- **Required:** no
- **Default:** `"AA"`
- **Meaning:** The WCAG 2.2 level to test. `AA` is the minimum. `AAA` is the enhanced level.

### `usage`

- **Type:** `"normal-text" | "large-text" | "non-text"`
- **Required:** no
- **Default:** `"normal-text"`
- **Meaning:** How the contrast is used. Large text is at least 18pt, or at least 14pt and bold. Non-text covers user interface components and graphical objects. Non-text contrast has no AAA success criterion, so `level: "AAA"` with `usage: "non-text"` uses the same 3:1 threshold as AA.

## Examples

```ts
meetsWcagContrast({ foreground: "black", background: "white" });
// true

meetsWcagContrast({
    foreground: "red",
    background: "white",
    level: "AA",
    usage: "normal-text",
});
// false

meetsWcagContrast({
    foreground: "red",
    background: "white",
    level: "AA",
    usage: "large-text",
});
// true
```

## Edge cases

The thresholds are AA normal text 4.5:1, AA large text 3:1, AA non-text 3:1, AAA normal text 7:1, and AAA large text 4.5:1. A ratio equal to the threshold passes. The ratio is not rounded, so 4.499 fails AA normal text. An unrecognized color or a translucent background returns `undefined`. A value that is not a non-array object, or a color of the wrong type, throws `TypeError`. An unknown `level` or `usage` throws `TypeError`. The message names the argument and the received value. The argument is not modified.

## Related

- [`getContrastRatio`](../get-contrast-ratio/get-contrast-ratio.md) returns the ratio this function compares with the threshold.
- [`getWcagContrastLevel`](../get-wcag-contrast-level/get-wcag-contrast-level.md) reports the strongest level the same pair meets.
