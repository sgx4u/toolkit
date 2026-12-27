export type FormatBytesArgumentsType = {
    /** The number of bytes. */
    bytes: number;
    /**
     * Whether to step by 1024 and write `KiB`, `MiB` and so on.
     *
     * @defaultValue `false`
     */
    binary?: boolean;
    /**
     * The locale that writes the number.
     *
     * @defaultValue `"en"`
     */
    locale?: string;
    /**
     * Most decimal places to show, from 0 to 20.
     *
     * @defaultValue `2`
     */
    maximumFractionDigits?: number;
};
