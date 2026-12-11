# `getWcagContrastLevel`

Returns the strongest WCAG 2.2 contrast level a foreground and background meet.

## Import

```ts
import { getWcagContrastLevel } from "@sgx4u/contrast";
```

## Signature

```ts
function getWcagContrastLevel(
    options: GetWcagContrastLevelArgumentsType,
): "AAA" | "AA" | "fail" | undefined;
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

### `usage`

- **Type:** `"normal-text" | "large-text" | "non-text"`
- **Required:** no
- **Default:** `"normal-text"`
- **Meaning:** How the contrast is used. Large text is at least 18pt, or at least 14pt and bold. Non-text has no AAA criterion, so the AAA threshold is the same 3:1 as AA, and a passing non-text pair is `"AAA"`.

## Examples

```ts
getWcagContrastLevel({ foreground: "black", background: "white" });
// "AAA"

getWcagContrastLevel({ foreground: "red", background: "white" });
// "fail"

getWcagContrastLevel({
    foreground: "red",
    background: "white",
    usage: "large-text",
});
// "AA"
```

## Edge cases

`"AAA"` means the ratio meets the AAA threshold for the usage. `"AA"` means it meets AA and not AAA. `"fail"` means it is below AA. The thresholds match `meetsWcagContrast`. Non-text uses 3:1 for both levels, so a non-text pass is `"AAA"`. An unrecognized color or a translucent background returns `undefined`. A value that is not a non-array object, a color of the wrong type, or an unknown `usage`, throws `TypeError`. The message names the argument and the received value. The argument is not modified.

## Related

- [`meetsWcagContrast`](../meets-wcag-contrast/meets-wcag-contrast.md) answers whether one chosen level passes.
- [`getNearestPassingColor`](../get-nearest-passing-color/get-nearest-passing-color.md) finds a foreground that reaches the threshold.
