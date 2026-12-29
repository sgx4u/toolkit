import {
    maximumCrawlDelay,
    maximumRobotsTxtLength,
} from "../constants/robots-txt.constant.js";
import type {
    RobotsTxtGroupType,
    RobotsTxtType,
} from "./parse-robots-txt.type.js";

/** Where the name of a crawler ends on a `User-agent` line. */
const agentNameEndPattern = /[\s/,]|(?<!^)\*/;

const decimalPattern = /^(?:\d+(?:\.\d*)?|\.\d+)$/;

/** What has been read so far. */
type StateType = {
    result: RobotsTxtType;
    /** The group that rules belong to. */
    group: RobotsTxtGroupType | undefined;
    /** Whether the next `User-agent` line joins that group. */
    isNamingAgents: boolean;
};

/**
 * Reads the text of a robots.txt file into its groups of rules and its
 * sitemaps, as RFC 9309 describes it.
 *
 * It never fails: every line it understands counts, and the rest is skipped.
 *
 * `User-agent` lines that follow each other share a group. Only an `allow` or
 * `disallow` line, even an empty one, ends that list, so blank, unknown,
 * `Sitemap` and `Crawl-delay` lines between two agents do not. Field names
 * ignore case and `#` starts a comment.
 *
 * The name of a crawler is cut at the first space, `/` or `,`, or at a `*`
 * after its first character, so `Googlebot, Bingbot` names `Googlebot`. Digits
 * and `.` are kept, so `AI2Bot` is not read as `AI`. A group left without a
 * name is dropped. Rules before the first group, empty rules and rules that do
 * not start with `/` or `*` are dropped, and paths stay as written.
 * `crawlDelay` is a number from 0 to 1,000,000,000, the largest of the group.
 * Sitemaps are kept as written, wherever they are in the file.
 *
 * Only the first 512,000 characters are read, cut back to the last line break
 * in them.
 *
 * When the server answers a 4xx status for the file, parse `""`: everything is
 * allowed. When it answers a 5xx status or cannot be reached, treat every URL
 * of the site as disallowed.
 *
 * @example
 * parseRobotsTxt("User-agent: *\nDisallow: /admin # private\nSitemap: https://a.com/s.xml");
 * // { groups: [{ userAgents: ["*"], rules: [{ type: "disallow", path: "/admin" }] }],
 * //   sitemaps: ["https://a.com/s.xml"] }
 * @example
 * parseRobotsTxt("<html>");
 * // { groups: [], sitemaps: [] }
 *
 * @see {@link isAllowedByRobotsTxt}
 * @see {@link getRobotsTxtGroup}
 * @see {@link formatRobotsTxt}
 */
export function parseRobotsTxt(text: string): RobotsTxtType {
    const state: StateType = {
        result: { groups: [], sitemaps: [] },
        group: undefined,
        isNamingAgents: false,
    };
    const source = cutToLimit(text.replace(/^\uFEFF/, ""));
    for (const line of source.split(/\r\n|\r|\n/)) readLine(line, state);
    const { groups, sitemaps } = state.result;

    return {
        groups: groups.filter((group) => group.userAgents.length > 0),
        sitemaps,
    };
}

/** The whole lines within the length that is read. */
function cutToLimit(text: string): string {
    if (text.length <= maximumRobotsTxtLength) return text;
    // One more character shows whether the last line ends at the limit.
    const head = text.slice(0, maximumRobotsTxtLength + 1);
    const end = Math.max(head.lastIndexOf("\n"), head.lastIndexOf("\r"));

    return end === -1 ? "" : head.slice(0, end);
}

/** Adds what one line says to the state. */
function readLine(line: string, state: StateType): void {
    const comment = line.indexOf("#");
    const content = comment === -1 ? line : line.slice(0, comment);
    const colon = content.indexOf(":");
    if (colon === -1) return;
    const field = content.slice(0, colon).trim().toLowerCase();
    const value = content.slice(colon + 1).trim();

    if (field === "user-agent") {
        addUserAgent(value, state);
    } else if (field === "sitemap") {
        if (value !== "") state.result.sitemaps.push(value);
    } else if (state.group === undefined) {
        return;
    } else if (field === "allow" || field === "disallow") {
        state.isNamingAgents = false;
        if (value.startsWith("/") || value.startsWith("*")) {
            state.group.rules.push({ type: field, path: value });
        }
    } else if (field === "crawl-delay") {
        addCrawlDelay(value, state.group);
    }
}

/** Adds a crawler to the group being named, or starts a group with it. */
function addUserAgent(value: string, state: StateType): void {
    if (state.group === undefined || !state.isNamingAgents) {
        state.group = { userAgents: [], rules: [] };
        state.result.groups.push(state.group);
        state.isNamingAgents = true;
    }

    const end = value.search(agentNameEndPattern);
    const name = end === -1 ? value : value.slice(0, end);
    if (name !== "") state.group.userAgents.push(name);
}

/** Keeps the largest delay of the group. */
function addCrawlDelay(value: string, group: RobotsTxtGroupType): void {
    if (!decimalPattern.test(value)) return;
    const delay = Number(value);
    if (delay > maximumCrawlDelay) return;
    group.crawlDelay = Math.max(delay, group.crawlDelay ?? 0);
}
