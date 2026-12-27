import { describe, expect, it } from "vitest";
import { findXmlElements, parseXml } from "../index.js";

const tree = parseXml(
    '<r><g><i n="1"/><i n="2"/></g><i n="0"/><g><i n="3"/><I/><x:i/></g></r>',
)!;

function numbers(path: string): (string | undefined)[] {
    return findXmlElements({ element: tree, path }).map(
        (element) => element.attributes["n"],
    );
}

describe("findXmlElements", () => {
    it("gives every match in the order of the document", () => {
        expect(numbers("g/i")).toEqual(["1", "2", "3"]);
        expect(numbers("i")).toEqual(["0"]);
    });

    it("matches prefix and case as written", () => {
        expect(numbers("g/I")).toHaveLength(1);
        expect(numbers("g/x:i")).toHaveLength(1);
    });

    it("gives an empty list when nothing is there", () => {
        for (const path of ["", "/g", "g/", "g//i", "r/g", "no/i", "*"]) {
            expect(numbers(path), path).toEqual([]);
        }
    });

    it("gives the elements of the tree, not copies", () => {
        expect(findXmlElements({ element: tree, path: "g" })[0]).toBe(
            tree.children[0],
        );
    });
});
