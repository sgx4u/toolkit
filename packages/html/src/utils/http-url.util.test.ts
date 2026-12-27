import { describe, expect, it } from "vitest";
import { isFullHttpUrl, parseHttpUrl } from "./http-url.util.js";

describe("parseHttpUrl", () => {
    it("parses only absolute http and https URLs", () => {
        expect(parseHttpUrl("HTTP://A.com")?.href).toBe("http://a.com/");
        for (const text of ["", "/a", "a.com", "ftp://a.com", "data:,a"]) {
            expect(parseHttpUrl(text)).toBeUndefined();
        }
    });
});

describe("isFullHttpUrl", () => {
    it("accepts only addresses that need no repair", () => {
        expect(isFullHttpUrl("HTTPS://A.com/x")).toBe(true);
        for (const text of ["", "/a", "ftp://a.com", "http://", "http:a.com"]) {
            expect(isFullHttpUrl(text)).toBe(false);
        }
        expect(isFullHttpUrl(" http://a.com")).toBe(false);
        expect(parseHttpUrl(" http:a.com")?.href).toBe("http://a.com/");
    });
});
