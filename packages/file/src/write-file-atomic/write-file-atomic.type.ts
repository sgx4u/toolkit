/** Arguments for {@link writeFileAtomic}. */
export type WriteFileAtomicArgumentsType = {
    /**
     * The file to write. Its folder must exist. A symbolic link stays, and the
     * file it names is written.
     */
    path: string;
    /**
     * The new content. Text is written as UTF-8. An async iterable, such as a
     * readable stream, is written piece by piece. A stream of `node:stream` is
     * destroyed when the call rejects.
     */
    data: string | Uint8Array | AsyncIterable<string | Uint8Array>;
    /**
     * The permission bits of the file, such as `0o600`, set as they are,
     * without the umask. Windows keeps only whether the owner may write.
     *
     * @defaultValue the mode of the file that is there, else `0o666` less the umask
     */
    mode?: number;
    /**
     * Whether the data, and on POSIX the folder, are flushed to the disk before
     * the call resolves. `false` is faster, and after a power loss the file may
     * then be empty or missing.
     *
     * @defaultValue `true`
     */
    isFlushed?: boolean;
};
