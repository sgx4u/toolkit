import { describe, expect, it } from "vitest";
import * as markdownPackage from "./index.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may only return. Any
 * throw fails, and every argument is frozen so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    splitMarkdownBlocks: "# A\n\ntext",
    closePartialMarkdown: "Hello",
    convertMarkdownForChat: { markdown: "Hello", format: "slack" },
    markdownToHtml: {
        markdown: "# Hello [a](b)",
        allowHtml: true,
        includeHeadingIds: true,
        keepLineBreaks: true,
    },
    normalizeMarkdownMath: "Hello",
    escapeMarkdown: "Hello",
    extractCodeBlocks: { markdown: "```js\n1\n```", language: "js" },
    extractHeadings: "Hello",
    extractMarkdownLinks: "Hello",
    extractMarkdownTables: "Hello",
    extractMarkdownTasks: "- [ ] Hello",
    formatCodeBlock: { code: "Hello", language: "js" },
    formatMarkdownTable: {
        rows: [["Hello"]],
        header: ["Title"],
        align: ["left"],
    },
    htmlToMarkdown: {
        html: '<a href="/a">Hello</a>',
        baseUrl: "https://example.com",
        includeImages: true,
        ignoreTags: ["nav"],
    },
    replaceMarkdownLinks: { markdown: "[a](b)", replace: () => "c" },
    splitFrontMatter: "Hello",
    splitMarkdownSections: { markdown: "# Hello", maximumLevel: 2 },
    stripMarkdown: "Hello",
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
];
const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];

const bareStringFunctions = new Set([
    "extractCodeBlocks",
    "formatCodeBlock",
    "markdownToHtml",
    "htmlToMarkdown",
    "splitMarkdownSections",
]);

const functionNames = Object.entries(markdownPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns for ordinary and awkward input",
        (name) => {
            const call = (
                markdownPackage as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const argument of listArguments(
                name,
                ordinaryArguments[name],
            )) {
                call(argument);
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(name: string, ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary];
    if (typeof ordinary === "object" && ordinary !== null) {
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
    }
    if (typeof ordinary === "string" || bareStringFunctions.has(name)) {
        variants.push(...awkwardTexts);
    }

    return variants.map((variant) => freezeDeep(variant));
}

/** Awkward forms of one value, chosen from its kind. */
function listAwkwardValues(value: unknown): unknown[] {
    if (typeof value === "string") return awkwardTexts;
    if (typeof value === "number") return awkwardNumbers;
    if (Array.isArray(value)) return [[], [""], ["\uD800"]];

    return [];
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
