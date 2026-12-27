import { describe, expect, it } from "vitest";
import { writeSitemapDocument } from "./sitemap-document.util.js";
import { writeSitemapIndexEntry } from "./sitemap-writer.util.js";

describe("writeSitemapDocument", () => {
    it("puts the entries between the header and the closing tag", () => {
        expect(
            writeSitemapDocument([{ url: "https://a.com/" }], {
                functionName: "f",
                argument: "sitemaps",
                rootName: "sitemapindex",
                advice: "",
                write: writeSitemapIndexEntry,
            }).split("\n"),
        ).toHaveLength(5);
    });
});
