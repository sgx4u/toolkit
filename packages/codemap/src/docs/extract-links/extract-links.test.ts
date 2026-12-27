import { describe, expect, it } from "vitest";
import { maskCode } from "../../utils/mask-code.util.js";
import { extractLinks, listLinkedFiles, resolveLink } from "./extract-links.js";

const targets = (text: string): string[] =>
    extractLinks(maskCode(text)).map(({ target }) => target);

describe("extractLinks", () => {
    it.each<[string, string[]]>([
        ["[a](./a.md)", ["./a.md"]],
        ['[a]( a.md#x "Title")', ["a.md#x"]],
        ["![a](a.png) and [`code`](b.md)", ["a.png", "b.md"]],
        ["[![a](a.png)](b.md)", ["a.png", "b.md"]],
        ["[a](<my file.md>)", ["my file.md"]],
        ["([a](app/(shop)/page.tsx))", ["app/(shop)/page.tsx"]],
        ["[guide]: ./GUIDE.md\n[x]: <y.md>", ["./GUIDE.md", "y.md"]],
        ['<a href="a.md"><img alt="" src=\'b.svg\' /></a>', ["a.md", "b.svg"]],
        [
            '[a](https://x.dev) [b](mailto:a) [c](//x.dev) <a href="HTTP://x">',
            [],
        ],
        ["`[a](a.md)`\n\n```md\n[b](b.md)\n```", []],
        ["<!-- [a](a.md)\n -->", []],
        ["[a]() [b] (b.md)", []],
        ["Call handlers[name](the event) to run it. [a](my file.md)", []],
        [
            "[a](a.md 'T') [b](b.md (T)) [c](<c.md> \"T\"\n)",
            ["a.md", "b.md", "c.md"],
        ],
        ["[^1]: Some text here\n[Q-001]: see this", []],
        [
            "[a]: <./a b.md>\n[b]: ./b.md 'Title'\n[c]: c.md (T) ",
            ["./a b.md", "./b.md", "c.md"],
        ],
        ["[a]:\n  ./x.md\n[b]:\r\n<y.md>\n[c]:\n\n./z.md", ["./x.md", "y.md"]],
        ['[d]: d.md "T" more', []],
        ["[e]: <e.md> trailing", []],
        ['<a href="a.md" data-src="x.md" xsrc="y.md">', ["a.md"]],
        ['<img\nsrc="b.md">', ["b.md"]],
        ["\\](a.md) \\\\](b.md) x\\](c.md)", ["b.md"]],
        ["[a\\](./x.md)", []],
        ["[a\\\\](./x.md)", ["./x.md"]],
    ])("finds the links of %j", (text, expected) => {
        expect(targets(text)).toEqual(expected);
    });

    it("takes a long run of unclosed comments in linear time", () => {
        const page = `${"<!--\n".repeat(100_000)}[a](a.md)`;
        const durations = Array.from({ length: 3 }, () => {
            const start = performance.now();
            expect(targets(page)).toEqual(["a.md"]);
            return performance.now() - start;
        });

        // The fastest run: another process can hold up a single one.
        expect(Math.min(...durations)).toBeLessThan(500);
    });

    it("gives the line", () => {
        expect(extractLinks("<!-- a\n-->\n[a](b)\n\n[c](d)")).toEqual([
            { target: "b", line: 3 },
            { target: "d", line: 5 },
        ]);
    });
});

describe("resolveLink", () => {
    it.each<[string, string, string | undefined]>([
        ["./b.md", "brain/b.md", undefined],
        ["../b.md#x", "b.md", "x"],
        ["../../src/a.ts#L4", "../src/a.ts", "L4"],
        ["/src/a.ts", "../../../src/a.ts", undefined],
        ["/packages/web/docs/b.md#x", "b.md", "x"],
        ["/packages/web/docs/", ".", undefined],
        ["#caf%C3%A9", "brain/a.md", "café"],
        ["my%20file.md?plain=1", "brain/my file.md", undefined],
        ["100%.md", "brain/100%.md", undefined],
    ])("resolves %s", (target, path, anchor) => {
        expect(
            resolveLink({
                target,
                docPath: "brain/a.md",
                docsPath: "packages/web/docs",
            }),
        ).toEqual({ path, anchor });
    });
});

describe("listLinkedFiles", () => {
    it("lists each other file once", () => {
        expect(
            listLinkedFiles({
                maskedText:
                    "[a](./a.md) [a](/docs/p/a.md#x) [self](#y) [b](../b.md)",
                docPath: "p/x.md",
                docsPath: "docs",
            }),
        ).toEqual(["p/a.md", "b.md"]);
    });
});
