import { describe, expect, it } from "vitest";
import { parseHtml } from "../parse-html/parse-html.js";
import { findHtmlElements } from "./find-html-elements.js";

const nodes = parseHtml(
    '<div id="main" class="card  big"><p class="price" data-id="1">a<span><b id="x">b</b></span></p></div>' +
        '<ul><li><a href="/1" rel="nofollow">1</a></li><li><a href="">2</a></li></ul>' +
        '<svg viewBox="0 0 1 1"></svg><b>z</b><meta property="og:title" content="T">',
);

function find(selector: string): string[] | undefined {
    return findHtmlElements({ nodes, selector })?.map(
        (element) => element.name,
    );
}

describe("findHtmlElements", () => {
    it.each([
        ["b", ["b", "b"]],
        ["B", ["b", "b"]],
        ["#main", ["div"]],
        ["#Main", []],
        [".price", ["p"]],
        ["div.big.card#main", ["div"]],
        ["div.small", []],
        ["a[href]", ["a", "a"]],
        ['a[href="/1"]', ["a"]],
        ["a[ href = '' ]", ["a"]],
        ["a[rel=nofollow]", ["a"]],
        ["[data-id]", ["p"]],
        ["[viewBox]", ["svg"]],
        ['meta[property="og:title"]', ["meta"]],
        ["div b", ["b"]],
        ["div > b", []],
        ["div > p > span > b", ["b"]],
        ["div>p b", ["b"]],
        ["#main  span b", ["b"]],
        ["ul > a", []],
        ["b, p, b", ["p", "b", "b"]],
        ["span > b , ul li", ["b", "li", "li"]],
        ["ul *", ["li", "a", "li", "a"]],
        ["[__proto__], [constructor]", []],
    ])("finds %j", (selector, expected) => {
        expect(find(selector)).toEqual(expected);
    });

    it("does not let an ancestor stand for a parent", () => {
        const tree = parseHtml("<x><y><x><z><w></w></z></x></y></x>");

        expect(
            findHtmlElements({ nodes: tree, selector: "x > y w" }),
        ).toHaveLength(1);
        expect(findHtmlElements({ nodes: tree, selector: "y > z w" })).toEqual(
            [],
        );
    });

    it.each([
        "",
        " ",
        "a:hover",
        "a + b",
        "a ~ b",
        "a[href^=h]",
        "a[href=]",
        "a[href",
        'a[title="x" i]',
        ".a\\:b",
        "a,",
        ",a",
        "> a",
        "a >",
        "a >> b",
        "#1",
        ".",
        "a]",
        "a*",
    ])("gives undefined for %j", (selector) => {
        expect(find(selector)).toBeUndefined();
    });

    it("returns the nodes of the tree", () => {
        const tree = parseHtml("<a></a>");

        expect(findHtmlElements({ nodes: tree, selector: "a" })?.[0]).toBe(
            tree[0],
        );
    });
});
