import { describe, expect, it } from "vitest";
import { extractHeadings } from "../extract-headings/extract-headings.js";
import { splitMarkdownSections } from "./split-markdown-sections.js";

const changelog =
    "---\nt: x\n---\n# Changelog\r\n\r\n## 2.0\r\n\r\n### Fixed\r\n- a\r\n\r\n## 1.0\r\n```\r\n# code\r\n```\r\n";

describe("splitMarkdownSections", () => {
    it("cuts at every heading and keeps the whole document", () => {
        const sections = splitMarkdownSections(changelog);

        expect(sections.map((section) => section.content).join("")).toBe(
            changelog,
        );
        expect(sections.map((section) => section.level)).toEqual([
            0, 1, 2, 3, 2,
        ]);
        expect(sections.slice(1).map((section) => section.anchor)).toEqual(
            extractHeadings(changelog).map((heading) => heading.anchor),
        );
        expect(sections[3]?.path).toEqual(["Changelog", "2.0", "Fixed"]);
        expect(sections[4]?.path).toEqual(["Changelog", "1.0"]);
    });

    it("keeps deeper headings in their section", () => {
        const sections = splitMarkdownSections({
            markdown: changelog,
            maximumLevel: 2,
        });

        expect(sections[2]?.content).toBe(
            "## 2.0\r\n\r\n### Fixed\r\n- a\r\n\r\n",
        );
    });

    it("starts a setext section at the first line of its text", () => {
        const sections = splitMarkdownSections("a\n\nTwo\nlines\n---\nb");

        expect(sections[1]).toMatchObject({
            text: "Two lines",
            content: "Two\nlines\n---\nb",
        });
    });

    it("finds headings in quotes and lists", () => {
        const sections = splitMarkdownSections("a\n> # B\n- ## C");

        expect(sections.map((section) => section.content)).toEqual([
            "a\n",
            "> # B\n",
            "- ## C",
        ]);
    });

    it("has no section of level 0 before a heading on the first line", () => {
        expect(splitMarkdownSections("# A")).toHaveLength(1);
        expect(splitMarkdownSections("")).toEqual([]);
    });
});

describe("splitMarkdownSections front matter", () => {
    it("does not cut inside TOML front matter", () => {
        const markdown = "+++\n# Site settings\n+++\n# Real\n";
        expect(
            splitMarkdownSections(markdown).map(({ content }) => content),
        ).toEqual(["+++\n# Site settings\n+++\n", "# Real\n"]);
    });
});

describe("splitMarkdownSections limits", () => {
    it("drops the outer headings from a path once they are too long", () => {
        const title = "t".repeat(60_000);
        const sections = splitMarkdownSections(`# ${title}\n## a\n## b\n`);

        expect(sections.map(({ path }) => path)).toEqual([
            [title],
            [title, "a"],
            ["b"],
        ]);
    });
});

describe("splitMarkdownSections maximumLevel past its range", () => {
    it.each([
        [0, ["# A\n###### B\n"]],
        [1, ["# A\n###### B\n"]],
        [6, ["# A\n", "###### B\n"]],
        [7, ["# A\n", "###### B\n"]],
    ])("cuts at level %i", (maximumLevel, contents) => {
        const markdown = "# A\n###### B\n";
        const sections = splitMarkdownSections({ markdown, maximumLevel });

        expect(sections.map(({ content }) => content)).toEqual(contents);
    });
});
