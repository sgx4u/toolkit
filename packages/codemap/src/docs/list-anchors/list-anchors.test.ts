import { describe, expect, it } from "vitest";
import { listAnchors } from "./list-anchors.js";

describe("listAnchors", () => {
    it("lists HTML ids and the anchors of headings, with a number for a repeated one", () => {
        const page = [
            '<h2 id="goal">Goal</h2> <a name="old"></a>',
            "",
            "# Hello, World! ##",
            "## `codemap check` and [notes](./x.md)",
            "## Goal",
            "## Goal",
            "## Café_bar 🎯 — end",
            "```md",
            "# Quoted",
            '<h2 id="quoted">',
            "```",
            "#NotAHeading",
        ].join("\n");

        expect(listAnchors(page)).toEqual(
            new Set([
                "goal",
                "old",
                "hello-world",
                "codemap-check-and-notes",
                "goal-1",
                "goal-2",
                "café_bar---end",
            ]),
        );
    });

    it("skips a heading or an id inside an HTML comment", () => {
        expect(
            listAnchors('<!--\n# Hidden\n<a id="gone"></a>\n-->\n# Shown'),
        ).toEqual(new Set(["shown"]));
    });

    it("leaves HTML tags out of the anchor", () => {
        expect(listAnchors("# A <b>bold</b> &lt;i&gt; word")).toEqual(
            new Set(["a-bold-i-word"]),
        );
    });

    it("decodes HTML entities before it makes the anchor", () => {
        expect(
            listAnchors(
                "# A &amp; B &lt;c&gt; &quot;d&quot; it&#39;s &amp;lt;",
            ),
        ).toEqual(new Set(["a--b-c-d-its-lt"]));
    });

    it("keeps what a code span holds, as GitHub does", () => {
        expect(
            listAnchors(
                [
                    "## The `Array<T>` type",
                    "## The `<Card>` <sub>part</sub>",
                    "## A [`Map<K, V>`](./map.md) of `&lt;` and ``a ` <b>``",
                ].join("\n"),
            ),
        ).toEqual(
            new Set([
                "the-arrayt-type",
                "the-card-part",
                "a-mapk-v-of-lt-and-a--b",
            ]),
        );
    });

    it.each([
        ["Setup\n-----", ["setup"]],
        ["Big Title\n===", ["big-title"]],
        ["Two\nlines\n---", ["twolines"]],
        ["`codemap`\n---", ["codemap"]],
        [
            "> ## Quoted\n> Under\n> ---\n> > # Deep",
            ["quoted", "under", "deep"],
        ],
        ["- ## Item\n1. ## Numbered", ["item", "numbered"]],
        ["- text\n\n  ## Inside\n  Also\n  ---", ["inside", "also"]],
        ["- a\n  - ## Nested", ["nested"]],
        ["## _Goal_\n## __bold__ and ___both___", ["goal", "bold-and-both"]],
        ["## a_b, snake_case_ and _x_y", ["a_b-snake_case_-and-_x_y"]],
        ["## `__init__` _and `a_b`_", ["__init__-and-a_b"]],
        ["# Levn [![Build](./badge.svg)](https://a.dev)", ["levn-"]],
        ["# R&ndash;D &copy; 2026", ["rd--2026"]],
        [
            "## Add(pattern: string[])\n\n## [Map][map]\n\n[map]: ./m.md",
            ["addpattern-string", "map"],
        ],
    ])("reads the headings of %j", (page, anchors) => {
        expect(listAnchors(page)).toEqual(new Set(anchors));
    });

    it.each([
        "Text\n\n---",
        "- item\n---",
        "> quote\n---",
        "1. Install it:\n   - `npm install`",
        "<br />\n---",
        "```\nx\n```\n---",
        "    code\n---",
        "***\n---",
        "---\nid: x\n---",
    ])("sees no heading in %j", (page) => {
        expect(listAnchors(page)).toEqual(new Set());
    });

    it("counts HTML headings, with an id or without, together with Markdown ones", () => {
        const page = [
            '<h2 id="x">Install Steps</h2>',
            "",
            "## Install Steps",
            "",
            "<h2>Install Steps</h2>",
            '<h3 align="center">',
            '  <img src="a.png" alt="Logo" /> Big <code>a_b</code> &amp; Title',
            "</h3>",
            "<div><h4>Run `codemap` _now_</h4></div>",
            "<h2>Never closed",
            "```html",
            "<h2>Quoted</h2>",
            "```",
            "<!-- <h2>Hidden</h2> -->",
        ].join("\n");

        expect(listAnchors(page)).toEqual(
            new Set([
                "x",
                "install-steps",
                "install-steps-1",
                "install-steps-2",
                "---big-a_b--title",
                "run-codemap-_now_",
            ]),
        );
    });
});
