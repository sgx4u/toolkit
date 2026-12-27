import { describe, expect, it } from "vitest";
import { createShareLink } from "./create-share-link.js";

const url = "https://example.com/a?b=1&c=2";
const encoded = "https%3A%2F%2Fexample.com%2Fa%3Fb%3D1%26c%3D2";

describe("createShareLink", () => {
    it.each([
        ["x", `https://x.com/intent/tweet?text=A%20%26%20B&url=${encoded}`],
        ["facebook", `https://www.facebook.com/sharer/sharer.php?u=${encoded}`],
        [
            "linkedin",
            `https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`,
        ],
        ["whatsapp", `https://wa.me/?text=A%20%26%20B%20${encoded}`],
        ["telegram", `https://t.me/share/url?url=${encoded}&text=A%20%26%20B`],
        [
            "reddit",
            `https://www.reddit.com/submit?url=${encoded}&title=A%20%26%20B`,
        ],
        [
            "bluesky",
            `https://bsky.app/intent/compose?text=A%20%26%20B%20${encoded}`,
        ],
        [
            "threads",
            `https://www.threads.com/intent/post?text=A%20%26%20B&url=${encoded}`,
        ],
    ] as const)("writes a %s link", (provider, link) => {
        expect(createShareLink({ provider, url, text: "A & B" })).toBe(link);
    });

    it.each([
        ["x", `https://x.com/intent/tweet?url=${encoded}`],
        ["whatsapp", `https://wa.me/?text=${encoded}`],
        ["telegram", `https://t.me/share/url?url=${encoded}`],
        ["reddit", `https://www.reddit.com/submit?url=${encoded}`],
        ["bluesky", `https://bsky.app/intent/compose?text=${encoded}`],
        ["threads", `https://www.threads.com/intent/post?url=${encoded}`],
    ] as const)("leaves out an empty text for %s", (provider, link) => {
        expect(createShareLink({ provider, url })).toBe(link);
        expect(createShareLink({ provider, url, text: " \n " })).toBe(link);
    });

    it("keeps the words of any language, plus signs and line breaks", () => {
        const link = createShareLink({
            provider: "whatsapp",
            url: "https://example.com/",
            text: " नमस्ते 1+1\n#tag 👋 ",
        });

        expect(new URL(link).searchParams.get("text")).toBe(
            "नमस्ते 1+1\n#tag 👋 https://example.com/",
        );
        expect(link).not.toContain("+");
    });

    it("writes the address as a browser reads it", () => {
        const link = createShareLink({
            provider: "bluesky",
            url: " HTTPS://Example.com/a b/é#top ",
        });

        expect(new URL(link).searchParams.get("text")).toBe(
            "https://example.com/a%20b/%C3%A9#top",
        );
    });

    it("writes half of a surrogate pair as a replacement character", () => {
        expect(
            createShareLink({ provider: "x", url, text: "\uD800" }),
        ).toContain("text=%EF%BF%BD&");
    });

    it.each([
        "",
        "/a",
        "//example.com/a",
        "example.com",
        "localhost:3000",
        "mailto:a@example.com",
        "javascript:alert(1)",
        "http://[",
    ])("refuses the url %j", (bad) => {
        expect(() => createShareLink({ provider: "x", url: bad })).toThrow(
            new RangeError(
                `createShareLink: url must be an absolute http or https URL, received ${bad}`,
            ),
        );
    });

    it("refuses an unknown provider", () => {
        expect(() =>
            createShareLink({ provider: "toString" as "x", url }),
        ).toThrow(RangeError);
        expect(() =>
            createShareLink({ provider: "mastodon" as "x", url }),
        ).toThrow("createShareLink: provider must be");
    });

    it("takes a page without TLS", () => {
        expect(
            createShareLink({ provider: "linkedin", url: "http://a.com/" }),
        ).toContain("http%3A%2F%2Fa.com%2F");
    });
});
