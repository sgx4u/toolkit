/** How many colors `createCategoricalPalette` makes, and which. */
export type CreateCategoricalPaletteArgumentsType = {
    /**
     * How many colors to make: a whole number from 0 to 10,000, or from 0 to
     * 8 with `colorBlindSafe`. Any other value leaves the call without an
     * answer.
     */
    count: number;
} & (
    | {
          /**
           * Takes the colors from a fixed list of eight that stay apart for
           * color-blind eyes, instead of spacing hues. `lightness`, `chroma`
           * and `hue` cannot be given with it.
           *
           * @defaultValue false
           */
          colorBlindSafe?: false;

          /**
           * The OKLCH lightness of every color, from 0 to 1. About 0.65 reads
           * on light and dark backgrounds.
           *
           * @defaultValue 0.65
           */
          lightness?: number;

          /**
           * The OKLCH chroma of every color, from 0. A hue that cannot reach
           * it in sRGB is less vivid.
           *
           * @defaultValue 0.15
           */
          chroma?: number;

          /**
           * The OKLCH hue of the first color, in degrees.
           *
           * @defaultValue 250
           */
          hue?: number;
      }
    | {
          colorBlindSafe: true;
          lightness?: never;
          chroma?: never;
          hue?: never;
      }
);
