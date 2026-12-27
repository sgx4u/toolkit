import { describe, expect, it } from "vitest";
import { readHeaderBadges } from "./read-header-badges.js";

const badge = (text: string): string =>
    `<img src="https://img.shields.io/badge/${text}-0d9488?style=for-the-badge" alt="" />`;

describe("readHeaderBadges", () => {
    it("reads text and line without the colour, and stops at the first section", () => {
        const page = [
            "<h1>Title</h1>",
            badge("T--001"),
            `${badge("TO--MARKDOWN")} ${badge("STATUS_-_TODO")}`,
            '<h2 id="goal">Goal</h2>',
            badge("LATER"),
        ].join("\n");

        expect(readHeaderBadges(page)).toEqual([
            { text: "T--001", line: 2 },
            { text: "TO--MARKDOWN", line: 3 },
            { text: "STATUS_-_TODO", line: 3 },
        ]);
    });

    it("gives nothing for a page without badges or sections", () => {
        expect(readHeaderBadges("<h1>Title</h1>")).toEqual([]);
    });
});
