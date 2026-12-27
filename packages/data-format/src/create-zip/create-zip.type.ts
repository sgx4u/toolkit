/** One file to write into an archive. */
export type CreateZipFileType = {
    /**
     * Where the file sits in the archive, with `/` between folders, such as
     * `"invoices/2026-01.pdf"`. No two files may have the same path, and no
     * path may also be the folder of another.
     */
    path: string;
    /** The bytes of the file. A string is written as UTF-8. */
    content: string | Uint8Array | Blob;
    /**
     * When the file was last changed, from 1980 to 2107. It is stored as the
     * local time of the machine that writes it, in steps of two seconds.
     *
     * @defaultValue midnight at the start of 1980, so that equal files give
     * equal bytes
     */
    modifiedAt?: Date;
};

/** The arguments of `createZip`. */
export type CreateZipArgumentsType = {
    /**
     * The files, in the order they are written. At most 65,535, and the
     * archive must stay under 4 GB.
     */
    files: readonly CreateZipFileType[];
};
