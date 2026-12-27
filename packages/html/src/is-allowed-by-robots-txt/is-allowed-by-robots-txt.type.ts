import type { RobotsTxtType } from "../parse-robots-txt/parse-robots-txt.type.js";

export type IsAllowedByRobotsTxtArgumentsType = {
    /** The robots.txt of the URL's own origin, as `parseRobotsTxt` reads it. */
    robotsTxt: RobotsTxtType;

    /** An absolute `http` or `https` URL, or a path that starts with `/`. */
    url: string;

    /**
     * The product token of the crawler, such as `Googlebot`: letters, digits,
     * `_`, `.` and `-`, or `*`. It is not the whole `User-Agent` header.
     */
    userAgent: string;
};
