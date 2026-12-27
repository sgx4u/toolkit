import type { RobotsTxtType } from "../parse-robots-txt/parse-robots-txt.type.js";

export type GetRobotsTxtGroupArgumentsType = {
    /** The file, as `parseRobotsTxt` reads it. */
    robotsTxt: RobotsTxtType;

    /**
     * The product token of the crawler, such as `Googlebot`: letters, digits,
     * `_`, `.` and `-`, or `*`. It is not the whole `User-Agent` header.
     */
    userAgent: string;
};
