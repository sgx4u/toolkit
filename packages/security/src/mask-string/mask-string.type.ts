import type { StringUnitType } from "@sgx4u/string";

/** A bare string masks every unit. */
export type MaskStringArgumentsType = {
    /** The text to mask. */
    text: string;
    /**
     * The mask text. The first grapheme is written once per masked unit.
     * An empty string is read as `"*"`.
     *
     * @defaultValue `"*"`
     */
    maskCharacter?: string;
    /**
     * Units left visible at the start.
     *
     * @defaultValue 0
     */
    unmaskedStartLength?: number;
    /**
     * Units left visible at the end.
     *
     * @defaultValue 0
     */
    unmaskedEndLength?: number;
    /**
     * The unit that `unmaskedStartLength` and `unmaskedEndLength` count.
     *
     * @defaultValue `"grapheme"`
     */
    unit?: StringUnitType;
};
