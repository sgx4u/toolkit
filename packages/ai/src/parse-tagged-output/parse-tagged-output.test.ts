import { describe, expect, it } from "vitest";
import { parseTaggedOutput } from "./parse-tagged-output.js";

describe("parseTaggedOutput", () => {
    it("reads each named block in order", () => {
        expect(
            parseTaggedOutput({
                text: 'a<plan>\n1 < 2 <b>x</b>\n</plan>b<answer type="n">42</answer><answer></answer>',
                tags: ["answer", "plan"],
            }),
        ).toEqual([
            { tag: "plan", text: "1 < 2 <b>x</b>", isClosed: true },
            { tag: "answer", text: "42", isClosed: true },
            { tag: "answer", text: "", isClosed: true },
        ]);
    });

    it("keeps an unclosed last block", () => {
        expect(
            parseTaggedOutput({
                text: "<answer>abc</ans",
                tags: ["answer"],
            }),
        ).toEqual([{ tag: "answer", text: "abc</ans", isClosed: false }]);
    });

    it("skips other tags, longer names and self-closing forms", () => {
        expect(
            parseTaggedOutput({
                text: "<answers>1</answers><answer />2<Answer>3</Answer>",
                tags: ["answer"],
            }),
        ).toEqual([]);
        expect(parseTaggedOutput({ text: "<a>1</a>", tags: [] })).toEqual([]);
    });

    it.each(["<a href=http://x/>1</a>", "<a href = /docs/>1</a>"])(
        "reads the / that ends an unquoted value in %j as part of it",
        (text) => {
            expect(parseTaggedOutput({ text, tags: ["a"] })).toEqual([
                { tag: "a", text: "1", isClosed: true },
            ]);
        },
    );

    it.each(['<a n="1"/>', "<a t='a=b'/>", "<a n=1 />", "<a open/>"])(
        "skips the self-closing %j",
        (text) => {
            expect(parseTaggedOutput({ text, tags: ["a"] })).toEqual([]);
        },
    );

    it("finishes a hostile reply quickly", () => {
        const started = Date.now();
        parseTaggedOutput({ text: "<a ".repeat(100_000), tags: ["a"] });
        parseTaggedOutput({ text: "<".repeat(100_000), tags: ["a"] });
        expect(Date.now() - started).toBeLessThan(5000);
    });

    it("throws for a bad tag name", () => {
        expect(() => parseTaggedOutput({ text: "", tags: [""] })).toThrow(
            RangeError,
        );
    });
});

describe("parseTaggedOutput with > in a quoted attribute", () => {
    it.each([
        '<a why="x > y">42</a>',
        "<a why='x > y' n=1>42</a>",
        '<a why = "<b>">42</a>',
        "<a it's>42</a>",
    ])("reads %j", (text) => {
        expect(parseTaggedOutput({ text, tags: ["a"] })).toEqual([
            { tag: "a", text: "42", isClosed: true },
        ]);
    });
});
