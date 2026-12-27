import { describe, expect, it } from "vitest";
import { getUrlScheme } from "./get-url-scheme.js";

describe("getUrlScheme", () => {
    it("reads the scheme as a browser does", () => {
        expect(getUrlScheme("HTTPS://a.com")).toBe("https");
        expect(getUrlScheme("\u0001 java\nscript:x")).toBe("javascript");
        expect(getUrlScheme("//a.com/x:y")).toBeUndefined();
        expect(getUrlScheme("page?q=a:b")).toBeUndefined();
        expect(getUrlScheme("")).toBeUndefined();
    });
});
