import { describe, expect, it } from "vitest";
import { parseLinkHeader } from "../parse-link-header/parse-link-header.js";
import { formatLinkHeader } from "./format-link-header.js";

describe("formatLinkHeader", () => {
    it("writes what parseLinkHeader reads", () => {
        const links = [
            {
                url: "https://example.com/a?b=1,2;c",
                rel: ["next", "prefetch"],
                parameters: { title: 'a "b", c', "title*": "naïve" },
            },
            { url: "/plain", rel: [], parameters: {} },
        ];

        expect(parseLinkHeader(formatLinkHeader(links)!)).toEqual(links);
    });

    it("writes rel once", () => {
        expect(
            formatLinkHeader([
                { url: "/a", rel: "next", parameters: { rel: "other" } },
            ]),
        ).toBe('</a>; rel="next"');
        expect(formatLinkHeader([])).toBe("");
    });

    it.each([
        { url: "/a b" },
        { url: "/a>" },
        { url: "/é" },
        { url: "/a\r\n" },
        { url: "/a", rel: "next\r\n" },
        { url: "/a", parameters: { "a;b": "x" } },
        { url: "/a", parameters: { title: "naïve" } },
    ])("gives undefined for %o", (link) => {
        expect(formatLinkHeader([link])).toBeUndefined();
    });
});
