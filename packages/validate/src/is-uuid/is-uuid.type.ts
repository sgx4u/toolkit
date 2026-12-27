/**
 * Which RFC 9562 version `isUuid` accepts.
 *
 * `"any"` allows versions 1 through 8 with a variant digit of `8`, `9`,
 * `a` or `b`, plus the nil and max UUIDs. A number checks that version
 * digit.
 */
export type UuidVersionType = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | "any";
export type IsUuidArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * Which RFC 9562 version to accept.
     *
     * @defaultValue `"any"`
     */
    version?: UuidVersionType;
};
