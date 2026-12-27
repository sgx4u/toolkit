/** A platform whose file-name rules `isFileName` can apply. */
export type FileNamePlatformType = "windows" | "macos" | "linux";

export type IsFileNameArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * `"windows"`, `"macos"` or `"linux"`. When omitted, the name must work
     * on all three. A value that names no platform gives `false`.
     *
     * @defaultValue none, so the name must work on Windows, macOS and Linux
     */
    platform?: FileNamePlatformType;
};
