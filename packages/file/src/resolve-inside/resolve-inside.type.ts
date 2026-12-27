/** Arguments for {@link resolveInside}. */
export type ResolveInsideArgumentsType = {
    /** The folder the path must stay in. It must exist. */
    directory: string;
    /** A path from that folder that you do not trust, such as a file name from a request. */
    path: string;
};

/** Why a path was refused. */
export type ResolveInsideReasonType =
    "unsafePath" | "outsideDirectory" | "brokenLink";

/** The path to use, or why there is none. */
export type ResolveInsideResultType =
    | { success: true; path: string }
    | { success: false; reason: ResolveInsideReasonType };
