import { describe, expect, it } from "vitest";
import { findInlineLinks } from "./inline-links.util.js";
import { findLastCodeFences } from "./inline-tokens.util.js";

function find(text: string): {
    links: [string, boolean, number][];
    autolinks: string[];
} {
    const { links, autolinks } = findInlineLinks(
        text,
        new Map([["R", "/r"]]),
        findLastCodeFences(text),
    );

    return {
        links: links.map(({ start, next, isImage, depth }) => [
            text.slice(start, next),
            isImage,
            depth,
        ]),
        autolinks: autolinks.map(({ url }) => url),
    };
}

describe("findInlineLinks", () => {
    it.each<[string, [string, boolean, number][]]>([
        ["a [b](/c) d", [["[b](/c)", false, 0]]],
        ["[r] [x][r]", [["[r]", false, 0], ["[x][r]", false, 0]]], // prettier-ignore
        ["[![a](/b)](/c)", [["![a](/b)", true, 0], ["[![a](/b)](/c)", false, 1]]], // prettier-ignore
        ["[a [b](/c)](/d)", [["[b](/c)", false, 0]]],
        ["`[a](/b)` \\[c](/d) <i t='[e](/f)'>", []],
        ["[a](/b [c]", []],
    ])("finds the links of %j", (text, expected) => {
        expect(find(text).links).toEqual(expected);
    });

    it("finds autolinks, also in the text of a link", () => {
        expect(find("<ab:c> [<de:f>](/e)")).toEqual({
            links: [["[<de:f>](/e)", false, 0]],
            autolinks: ["ab:c", "de:f"],
        });
    });
});
