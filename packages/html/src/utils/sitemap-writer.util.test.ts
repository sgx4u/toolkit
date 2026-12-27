import { describe, expect, it } from "vitest";
import {
    writeSitemapHeader,
    writeSitemapIndexEntry,
    writeSitemapUrlEntry,
} from "./sitemap-writer.util.js";

const source = { functionName: "f", argument: "urls[0]" };

describe("writeSitemapUrlEntry", () => {
    it("measures the entry and its line break in bytes", () => {
        const url = "https://a.com/";

        expect(
            writeSitemapUrlEntry(
                { url, alternates: [{ language: "é", url }] },
                source,
            ),
        ).toMatchObject({
            byteLength: 102,
            hasAlternates: true,
            hasImages: false,
        });
    });
});

describe("writeSitemapIndexEntry", () => {
    it("writes a sitemap element", () => {
        expect(
            writeSitemapIndexEntry({ url: "https://a.com/" }, source).xml,
        ).toBe("<sitemap><loc>https://a.com/</loc></sitemap>");
    });
});

describe("writeSitemapHeader", () => {
    it("declares only the protocol by default", () => {
        expect(writeSitemapHeader("urlset")).not.toContain("xmlns:");
    });
});
