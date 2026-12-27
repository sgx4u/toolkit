import { describe, expect, it } from "vitest";
import * as htmlTopic from "./topics/html.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;
/** For a whole test, which makes many calls and each has `timeLimitMs`. */
const testTimeoutMs = 60_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    `${"a.".repeat(12_500)}${" ".repeat(12_500)}${"<".repeat(12_500)}${"@".repeat(12_500)}${"(".repeat(12_500)}${")".repeat(12_500)}`,
    "[".repeat(hostileLength),
    "{".repeat(hostileLength),
    "![ ".repeat(Math.floor(hostileLength / 3)),
    "[a](".repeat(25_000),
    "[](".repeat(Math.floor(hostileLength / 3)),
    "<".repeat(hostileLength),
    "<div>".repeat(hostileLength / 5),
    "<b></i>".repeat(Math.floor(hostileLength / 7)),
    "<a ".repeat(Math.floor(hostileLength / 3)),
    `<a ${"x ".repeat(hostileLength / 2)}>`,
    `<a x="${"<".repeat(hostileLength)}`,
    "<!--".repeat(hostileLength / 4),
    "<!-->".repeat(hostileLength / 5),
    "</".repeat(hostileLength / 2),
    "<textarea></textarea>".repeat(5000),
    "&a".repeat(hostileLength / 2),
    `${"<ul><li>".repeat(300)}${"<li>a".repeat(15_000)}`,
    `${"<p> <br> ".repeat(10_000)}`,
    "a@".repeat(hostileLength / 2),
    `${"a".repeat(hostileLength)}@a.co`,
    `http://a.com/${")".repeat(hostileLength)}`,
    "http://,".repeat(hostileLength / 8),
    "a@a.co,".repeat(hostileLength / 7),
    "<pre><div>".repeat(hostileLength / 10),
    `<pre>${" \n".repeat(hostileLength / 2)}x`,
    "<svg>" + "<a/>".repeat(hostileLength / 4),
    "<meta property=og:image content=x>".repeat(3000),
    `<!${"-".repeat(hostileLength)}`,
    `http://a.com/${"）".repeat(hostileLength)}`,
    "</br>".repeat(hostileLength / 5),
    "<h1>a</h1>".repeat(hostileLength / 10),
    `${"<h1>".repeat(500)}${"a ".repeat(hostileLength / 2)}`,
    "<td colspan=999 rowspan=0>".repeat(3000),
    `<table>${"<tr><td colspan=999 rowspan=0>".repeat(3000)}`,
    `<table><tr>${"<td>".repeat(10_000)}${"<tr><td>".repeat(7000)}`,
    "<table><tr><td>a".repeat(hostileLength / 16),
    `<img srcset="${", ".repeat(hostileLength / 2)}">`,
    `<img srcset="a${",".repeat(hostileLength)}b">`,
    `<img srcset="a ${"(".repeat(hostileLength)}">`,
    `<a ping="${"a ".repeat(hostileLength / 2)}" href="${" ".repeat(hostileLength)}x">`,
    "<a href=x>\r\n".repeat(hostileLength / 12),
    `<script type="application/ld+json">${"[".repeat(hostileLength / 2)}${"]".repeat(hostileLength / 2)}</script>`,
    `<script type="application/ld+json">[${'{"@type":"Article","author":{"name":"a"}},'.repeat(2500)}{}]</script>`,
    "<link rel=alternate type=application/rss+xml href=a>".repeat(2000),
    "a<b></b>".repeat(hostileLength / 8),
    "<p>a@a.co</p>".repeat(hostileLength / 13),
    "&amp; ".repeat(hostileLength / 6),
    `${"<a href=x><table><td>".repeat(200)}${"a ".repeat(hostileLength / 2)}`,
    `<base href="http://a.com/${"a".repeat(1900)}/">${"<a href=b></a>".repeat(6000)}`,
    `<pre>${"<a href=x><table><td>".repeat(160)}${" \n".repeat(hostileLength / 2)}`,
    `${"<a href=x><table><td>".repeat(160)}${"1".repeat(hostileLength)}`,
];

/** The argument for the exports that do not take a text. */
const toArgument: Record<string, (text: string) => unknown> = {
    findHtmlElements: (text) => ({
        nodes: htmlTopic.parseHtml(text),
        selector: "div div > a[href], .b p",
    }),
    stringifyHtml: (text) => htmlTopic.parseHtml(text),
    // With the links, which is all the bare call does and more.
    stripHtml: (text) => ({
        html: text,
        includeLinks: true,
        baseUrl: "https://a.com/",
    }),
    highlightHtml: (text) => ({ html: text, query: ["a", "<", " ", "a.a"] }),
    replaceHtmlUrls: (text) => ({
        html: text,
        replace: ({ url }: { url: string }) => `${url}x`,
    }),
    truncateHtml: (text) => ({ html: text, maximumLength: hostileLength }),
};

const functionNames = Object.entries(htmlTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it("reads a long selector in time", { timeout: testTimeoutMs }, () => {
        for (const selector of [
            "a ".repeat(hostileLength / 2),
            `[a="${"x".repeat(hostileLength)}`,
            `a${" ".repeat(hostileLength)}!`,
            "[".repeat(hostileLength),
        ]) {
            const started = performance.now();
            htmlTopic.findHtmlElements({ nodes: [], selector });
            expect(performance.now() - started).toBeLessThan(timeLimitMs);
        }
    });

    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        { timeout: testTimeoutMs },
        (name) => {
            const call = (
                htmlTopic as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const text of hostileTexts) {
                const argument = toArgument[name]?.(text) ?? text;
                const started = performance.now();
                expect(() => call(argument)).not.toThrow();
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );
});
