export type RobotsTxtRuleType = {
    /** Whether the rule permits or forbids the paths it matches. */
    type: "allow" | "disallow";

    /**
     * The path pattern, which starts with `/` or `*`. `*` matches any
     * characters and a final `$` the end of the URL.
     */
    path: string;
};

export type RobotsTxtGroupType = {
    /** The crawlers the group is for, such as `Googlebot` or `*`. */
    userAgents: string[];

    /** The `allow` and `disallow` lines, in the order of the file. */
    rules: RobotsTxtRuleType[];

    /** The seconds to wait between requests, when the group says. */
    crawlDelay?: number;
};

export type RobotsTxtType = {
    /** The groups, in the order of the file. */
    groups: RobotsTxtGroupType[];

    /** The values of the `Sitemap` lines, which may be relative. */
    sitemaps: string[];
};
