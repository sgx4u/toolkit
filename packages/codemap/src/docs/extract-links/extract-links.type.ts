/** One link of a page. */
export type PageLinkType = {
    /** The link as written, such as `./T-001-x.md#goal`. */
    target: string;

    /** The line it is on, counted from 1. */
    line: number;
};
