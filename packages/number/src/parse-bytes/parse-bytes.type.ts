export type ParseBytesArgumentsType = {
    /** The size as written, such as `1.5 MB` or `2 GiB`. */
    text: string;
    /**
     * Whether `kB`, `MB` and the like are steps of 1024, as memory is counted.
     * `KiB`, `MiB` and the like, and a single letter such as `M`, are always
     * steps of 1024.
     *
     * @defaultValue `false`
     */
    binary?: boolean;
};
