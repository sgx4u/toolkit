import { describe, expect, it } from "vitest";
import { parseRobotsTxt } from "../parse-robots-txt/parse-robots-txt.js";
import { getRobotsTxtGroup } from "./get-robots-txt-group.js";

const robotsTxt = parseRobotsTxt(
    "User-agent: A\nCrawl-delay: 2\nDisallow: /x\n\nUser-agent: a\nDisallow: /y",
);

describe("getRobotsTxtGroup", () => {
    it("merges the groups that name the agent", () => {
        expect(getRobotsTxtGroup({ robotsTxt, userAgent: "a" })).toEqual({
            userAgents: ["a"],
            rules: [
                { type: "disallow", path: "/x" },
                { type: "disallow", path: "/y" },
            ],
            crawlDelay: 2,
        });
    });

    it("gives the rules of the file itself, not copies", () => {
        const group = getRobotsTxtGroup({ robotsTxt, userAgent: "a" });

        expect(group?.rules[1]).toBe(robotsTxt.groups[1]?.rules[0]);
    });

    it("gives undefined with no group for the agent", () => {
        expect(
            getRobotsTxtGroup({ robotsTxt, userAgent: "b" }),
        ).toBeUndefined();
        expect(
            getRobotsTxtGroup({ robotsTxt, userAgent: "*" }),
        ).toBeUndefined();
    });

    it("falls back to the * groups only when none names the agent", () => {
        const file = parseRobotsTxt(
            "User-agent: *\nDisallow: /all\nCrawl-delay: 4\nUser-agent: Bot\nDisallow: /bot\nUser-agent: *\nCrawl-delay: 9\nDisallow: /more",
        );

        expect(getRobotsTxtGroup({ robotsTxt: file, userAgent: "x" })).toEqual({
            userAgents: ["*"],
            rules: [
                { type: "disallow", path: "/all" },
                { type: "disallow", path: "/more" },
            ],
            crawlDelay: 9,
        });
        expect(
            getRobotsTxtGroup({ robotsTxt: file, userAgent: "BOT" }),
        ).toEqual({
            userAgents: ["BOT"],
            rules: [{ type: "disallow", path: "/bot" }],
        });
    });

    it("compares whole names", () => {
        const file = parseRobotsTxt("User-agent: AI2Bot\nDisallow: /");

        expect(
            getRobotsTxtGroup({ robotsTxt: file, userAgent: "AI" }),
        ).toBeUndefined();
    });

    it.each(["", "Foo Bar", "Googlebot/2.1", "Foobot*", "ツ"])(
        "refuses the agent %j",
        (userAgent) => {
            expect(() => getRobotsTxtGroup({ robotsTxt, userAgent })).toThrow(
                /^getRobotsTxtGroup: userAgent must be/,
            );
        },
    );
});
