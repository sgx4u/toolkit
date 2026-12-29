import { describe, expect, it } from "vitest";
import { parseMessage, pseudolocalize } from "../index.js";
import type { MessageNodeType } from "../index.js";

/** A message without its literal text: what a pseudo-translation keeps. */
function shape(nodes: readonly MessageNodeType[]): unknown[] {
    return nodes
        .filter((node) => node.type !== "text")
        .map((node) => {
            if (node.type === "tag") {
                return [node.name, shape(node.children)];
            }
            if (node.type === "select" || node.type === "plural") {
                return {
                    ...node,
                    branches: node.branches.map((branch) => [
                        branch.key,
                        shape(branch.nodes),
                    ]),
                };
            }
            return node;
        });
}

/** The shape of a message that must be valid. */
function shapeOf(message: string): unknown[] {
    const result = parseMessage(message);
    if (!result.success) throw new Error(result.reason);
    return shape(result.nodes);
}

describe("pseudolocalize", () => {
    it.each([
        ["Hi {name}", "[Ĥîî {name}]"],
        ["<b>Go</b>", "[<b>Ĝöö</b>]"],
        ["", "[]"],
        ["AbZ 12 é!", "[ÅÅƀŽ 12 é!]"],
        ["l'{x}' it''s", "[ļ'{ẋ}' îîţ''š]"],
        [
            "{n, plural, one {# cat} other {# cats}}",
            "[{n, plural, one {# çååţ} other {# çååţš}}]",
        ],
        ["{d, date, ::yMd} at <br/>", "[{d, date, ::yMd} ååţ <br/>]"],
    ])("changes only the text of %j", (message, expected) => {
        expect(pseudolocalize(message)).toBe(expected);
    });

    it.each([
        "a < b",
        "a <",
        "ends with '",
        "'{ never closed",
        "'<'b",
        "{n, plural, other {'#' is # <b>#</b>}}",
        "{g, select, male {<a>he</a> said {x, number}} other {they}}",
        "{n, selectordinal, offset:1 one {#st} other {#th}}",
    ])("keeps the arguments, tags and branches of %j", (message) => {
        expect(shapeOf(pseudolocalize(message))).toEqual(shapeOf(message));
    });

    it("throws for an invalid message", () => {
        expect(() => pseudolocalize("{")).toThrow(RangeError);
        expect(() => pseudolocalize("{")).toThrow(
            /^pseudolocalize: message must be a valid message.*index 0/,
        );
    });
});
