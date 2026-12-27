/** The statuses a decision can have. */
export type DecisionStatusType =
    "proposed" | "accepted" | "superseded" | "cancelled";

/** One decision section of `product.md` or a module README. */
export type DecisionType = {
    /** The page, relative to the docs folder, with `/`. */
    path: string;

    /** The line of the heading, counted from 1. */
    line: number;

    /** The number in the heading, such as `D-001`. */
    name: string;

    /** `<path>#d-<nnn>`, unique in the docs. */
    key: string;

    /** The status in the badge's text, in lower case; absent without a status badge. */
    badgeStatus?: string;

    /** The status the line after the badge says; absent when it says none. */
    lineStatus?: DecisionStatusType;

    /** The keys of the decisions its status line says it supersedes. */
    supersedes: string[];

    /** The keys of the decisions its status line says supersede it. */
    supersededBy: string[];
};
