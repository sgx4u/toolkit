/** The parts of the URL of a git repository. */
export type GitUrlType = {
    /**
     * How git connects. The scp form `user@host:path` is `ssh`, and
     * `git+https` is `https`.
     */
    protocol: "https" | "http" | "ssh" | "git";
    /**
     * The host in lower case. A name with letters outside ASCII is in its
     * `xn--` form. An IPv6 address keeps its `[` and `]`.
     */
    host: string;
    /**
     * The port written in the URL, or `undefined`. The default port of
     * `http` and `https` is `undefined` too.
     */
    port: number | undefined;
    /** The user name written in the URL, or `undefined`. */
    user: string | undefined;
    /**
     * Every part of `path` before the last one, such as `group/subgroup`,
     * or `undefined` when the path has one part.
     */
    owner: string | undefined;
    /** The last part of `path`, the name of the repository. */
    name: string;
    /** The path of the repository, with no `/` at its ends and no `.git`. */
    path: string;
};
