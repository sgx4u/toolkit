import { describe, expect, it } from "vitest";
import { formatMessageParts } from "../index.js";

describe("formatMessageParts", () => {
    it("keeps what a tag handler returns", () => {
        expect(
            formatMessageParts({
                message: "Read the <link>terms</link>.",
                locale: "en",
                tags: {
                    link: (children) => ({ href: "/terms", children }),
                },
            }),
        ).toEqual(["Read the ", { href: "/terms", children: ["terms"] }, "."]);
    });

    it("joins text and drops empty text", () => {
        expect(
            formatMessageParts({
                message: "Hi {name}{empty}!",
                locale: "en",
                values: { name: "Ada", empty: "" },
            }),
        ).toEqual(["Hi Ada!"]);
        expect(formatMessageParts({ message: "", locale: "en" })).toEqual([]);
    });

    it("passes an object of a plain argument through", () => {
        const element = { type: "img" };
        const parts = formatMessageParts<typeof element>({
            message: "a {element} <b>{element}</b>",
            locale: "en",
            values: { element },
            tags: { b: (children) => children[0] as typeof element },
        });

        expect(parts[1]).toBe(element);
        expect(parts).toEqual(["a ", element, " ", element]);
    });

    it("gives a handler the # of the plural around it", () => {
        expect(
            formatMessageParts({
                message: "{n, plural, other {<b>#</b> new}}",
                locale: "en",
                values: { n: 1000 },
                tags: { b: (children) => ({ children }) },
            }),
        ).toEqual([{ children: ["1,000"] }, " new"]);
    });

    it("names itself in an error", () => {
        expect(() =>
            formatMessageParts({ message: "{a}", locale: "en" }),
        ).toThrow(/^formatMessageParts: values\.a/);
    });
});
