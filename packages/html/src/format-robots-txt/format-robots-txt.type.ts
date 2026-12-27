import type { RobotsTxtGroupType } from "../parse-robots-txt/parse-robots-txt.type.js";

export type FormatRobotsTxtArgumentsType = {
    /** The groups to write, in order. */
    groups: RobotsTxtGroupType[];

    /**
     * Absolute `http` or `https` URLs of sitemaps, without a `#`.
     *
     * @defaultValue []
     */
    sitemaps?: string[];
};
