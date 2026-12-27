export type SmsSegmentsType = {
    /** The encoding the text needs: `"gsm7"` when every character is in the GSM 7-bit alphabet, `"ucs2"` otherwise. */
    encoding: "gsm7" | "ucs2";
    /** The units the text takes: septets for `"gsm7"`, UTF-16 code units for `"ucs2"`. */
    length: number;
    /** How many SMS parts the text is sent as. `0` for an empty text. */
    segments: number;
    /** The units that still fit in the last part, or in one part for an empty text. */
    remaining: number;
    /** The distinct characters that force `"ucs2"`, as graphemes, in the order they first appear. */
    unsupported: string[];
};
