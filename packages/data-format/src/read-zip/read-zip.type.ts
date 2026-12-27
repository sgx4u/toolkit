/** The arguments of `readZip`. */
export type ReadZipArgumentsType = {
    /** The whole archive. */
    bytes: Uint8Array;
    /**
     * The most bytes the files read may hold together once unpacked: a
     * positive integer, or `Infinity` for an archive you made yourself.
     */
    maximumSize: number;
    /**
     * The most files that may be read: a positive integer or `Infinity`.
     * Folders and files the filter leaves out are not counted.
     */
    maximumFiles: number;
    /**
     * Says which files to read, by path, as the result gives it. A file left
     * out is not unpacked, and it may be encrypted or use a method that is not
     * supported.
     *
     * @defaultValue every file is read
     */
    filter?: (path: string) => boolean;
};

/** One file read from an archive. */
export type ZipFileType = {
    /** Where the file sits in the archive, with `/` between folders. */
    path: string;
    /** The bytes of the file, checked against its checksum. */
    content: Uint8Array<ArrayBuffer>;
    /** When the file was last changed, read as local time. */
    modifiedAt: Date;
};

/** What `readZip` gives: the files, or why the archive is refused. */
export type ReadZipResultType =
    | {
          /** Every file asked for was read. */
          isValid: true;
          /** The files, in the order the archive lists them. */
          files: ZipFileType[];
      }
    | {
          /** The archive is refused and no file is given. */
          isValid: false;
          /**
           * `"damaged"`: not a ZIP archive, cut off, or it contradicts itself.
           * `"tooLarge"`: more than `maximumSize` bytes or `maximumFiles`
           * files. `"unsafePath"`: a path that could write outside the target
           * folder. `"encrypted"`: a file needs a password. `"unsupported"`:
           * ZIP64, several disks, a compression other than deflate, or a
           * symbolic link.
           */
          reason:
              | "damaged"
              | "tooLarge"
              | "unsafePath"
              | "encrypted"
              | "unsupported";
      };
