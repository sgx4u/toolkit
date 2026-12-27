import type { RobotsTxtGroupType } from "../parse-robots-txt/parse-robots-txt.type.js";
import { assertUserAgentToken } from "../utils/product-token.util.js";
import type { GetRobotsTxtGroupArgumentsType } from "./get-robots-txt-group.type.js";

/**
 * Gives the group of a robots.txt file that a crawler must obey, with all its
 * groups merged into one.
 *
 * Use it to read the crawler's `crawlDelay`.
 *
 * A group is for the crawler when one of its names is the same, ignoring case.
 * When none is, the `*` groups apply. The merged group has the rules in the
 * order of the file and the largest `crawlDelay`. The rules are the objects of
 * `robotsTxt`, not copies. Its `userAgents` is `[userAgent]`, or `["*"]` for
 * the `*` groups.
 *
 * @returns `undefined` when no group is for the crawler and there is no `*`
 * group.
 * @throws {RangeError} When `userAgent` is not `*` or a product token. A whole
 * `User-Agent` header would otherwise match the wrong group without a sign.
 *
 * @example
 * const robotsTxt = parseRobotsTxt(
 *     "User-agent: A\nCrawl-delay: 2\nDisallow: /x\n\nUser-agent: a\nDisallow: /y",
 * );
 * getRobotsTxtGroup({ robotsTxt, userAgent: "a" });
 * // { userAgents: ["a"], rules: [{ type: "disallow", path: "/x" },
 * //   { type: "disallow", path: "/y" }], crawlDelay: 2 }
 * getRobotsTxtGroup({ robotsTxt, userAgent: "b" });
 * // undefined
 *
 * @see {@link parseRobotsTxt}
 * @see {@link isAllowedByRobotsTxt}
 */
export function getRobotsTxtGroup({
    robotsTxt,
    userAgent,
}: GetRobotsTxtGroupArgumentsType): RobotsTxtGroupType | undefined {
    assertUserAgentToken("getRobotsTxtGroup", userAgent);
    let name = userAgent;
    let groups = findGroups(robotsTxt.groups, name);
    if (groups.length === 0) {
        name = "*";
        groups = findGroups(robotsTxt.groups, name);
    }

    return groups.length === 0 ? undefined : mergeGroups(groups, name);
}

/** The groups that name the crawler, ignoring case. */
function findGroups(
    groups: RobotsTxtGroupType[],
    userAgent: string,
): RobotsTxtGroupType[] {
    const wanted = userAgent.toLowerCase();

    return groups.filter((group) =>
        group.userAgents.some((name) => name.toLowerCase() === wanted),
    );
}

/** One group with the rules of all of them and the largest delay. */
function mergeGroups(
    groups: RobotsTxtGroupType[],
    userAgent: string,
): RobotsTxtGroupType {
    const merged: RobotsTxtGroupType = {
        userAgents: [userAgent],
        rules: groups.flatMap((group) => group.rules),
    };
    for (const { crawlDelay } of groups) {
        if (crawlDelay !== undefined) {
            merged.crawlDelay = Math.max(crawlDelay, merged.crawlDelay ?? 0);
        }
    }

    return merged;
}
