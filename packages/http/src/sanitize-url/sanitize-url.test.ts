import { describe, expect, it } from "vitest";
import { sanitizeUrl } from "./sanitize-url.js";

describe("sanitizeUrl", () => {
    it.each([
        ["/about", "/about"],
        ["about?x=1#y", "about?x=1#y"],
        [" https://a.com/a b \n", "https://a.com/a b"],
        ["ht\ttps://a.com", "https://a.com"],
        ["javascript:alert(1)", "about:blank"],
        ["jav\nascript:alert(1)", "about:blank"],
        ["data:text/html,x", "about:blank"],
    ])("turns %j into %j", (url, expected) => {
        expect(sanitizeUrl(url)).toBe(expected);
    });

    it("takes a list of schemes", () => {
        expect(sanitizeUrl({ url: "sms:123", allowedSchemes: ["sms"] })).toBe(
            "sms:123",
        );
    });
});
