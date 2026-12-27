import { describe, expect, it } from "vitest";
import { parseAcceptHeader } from "./parse-accept-header.js";

describe("parseAcceptHeader", () => {
    it("orders what a browser sends", () => {
        const header =
            "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,*/*;q=0.8,text/plain;q=0";

        expect(
            parseAcceptHeader(header).map((entry) => entry.mediaType),
        ).toEqual([
            "text/html",
            "application/xhtml+xml",
            "image/avif",
            "application/xml",
            "*/*",
        ]);
    });

    it("puts a fuller range first at one quality", () => {
        expect(
            parseAcceptHeader("*/*, text/*, text/plain").map(
                (entry) => entry.mediaType,
            ),
        ).toEqual(["text/plain", "text/*", "*/*"]);
    });

    it("gives [] for empty text", () => {
        expect(parseAcceptHeader("")).toEqual([]);
    });
});
