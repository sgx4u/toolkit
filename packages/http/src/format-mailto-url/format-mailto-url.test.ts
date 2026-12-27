import { describe, expect, it } from "vitest";
import { formatMailtoUrl } from "./format-mailto-url.js";

describe("formatMailtoUrl", () => {
    it("writes every field", () => {
        expect(
            formatMailtoUrl({
                to: [" a+x@b.com ", ""],
                cc: "c@d.com",
                bcc: ["e@f.com", "g@h.com"],
                subject: "A & B\r\nC",
                body: "x=1\r\ny\rz",
            }),
        ).toBe(
            "mailto:a%2Bx@b.com?cc=c@d.com&bcc=e@f.com,g@h.com&subject=A%20%26%20B%20C&body=x%3D1%0D%0Ay%0D%0Az",
        );
    });

    it("leaves out empty parts", () => {
        expect(formatMailtoUrl({})).toBe("mailto:");
        expect(formatMailtoUrl({ to: [], subject: "", body: "" })).toBe(
            "mailto:",
        );
    });

    it("keeps an address from adding a field", () => {
        expect(formatMailtoUrl({ to: "a@b.com?bcc=x@y.com,z@w.com" })).toBe(
            "mailto:a@b.com%3Fbcc%3Dx@y.com%2Cz@w.com",
        );
    });
});
