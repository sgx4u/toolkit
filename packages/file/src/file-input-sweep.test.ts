import { describe, expect, it } from "vitest";
import * as filePackage from "./index.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may only return. Any
 * throw fails, and every argument must come back unchanged.
 *
 * `resizeImage` needs a browser, so only its own test calls it.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    fitDimensions: { width: 4000, height: 3000, boxWidth: 800, boxHeight: 600 },
    detectFileType: new TextEncoder().encode("%PDF-1.7"),
    getImageDimensions: new TextEncoder().encode('<svg viewBox="0 0 1 1"/>'),
    matchesFileAccept: {
        name: "a.png",
        mimeType: "image/png",
        accept: "image/*",
    },
    splitFileName: "a.png",
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "__proto__",
    "constructor",
    "a.constructor",
    ".".repeat(10_000),
    "👨‍👩‍👧‍👦.e\u0301",
    "\r\n",
];
const awkwardBytes = [
    new Uint8Array(0),
    new Uint8Array(1),
    new Uint8Array(100_000),
    new Uint8Array(100_000).fill(0xff),
    ...[
        "\x89PNG\r\n\x1a\n",
        "\xff\xd8",
        "GIF89a",
        "RIFF\0\0\0\0WEBP",
        "\0\0\0\x18ftypheic",
        "BM",
        "\0\0\x01\0",
        "II*\0",
        "PK\x03\x04",
        "ID3",
        "OggS",
        "\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1",
        "<svg",
    ].map((start) => Uint8Array.from(start, (c) => c.charCodeAt(0))),
];

/** The awkward forms of the argument of one export. */
function awkwardArguments(name: string): unknown[] {
    if (name === "splitFileName") return awkwardTexts;
    if (name === "fitDimensions") {
        const sizes = [Number.MIN_VALUE, 0.5, 1, Number.MAX_VALUE];
        return sizes.flatMap((width) =>
            sizes.map((boxHeight) =>
                Object.freeze({ width, height: 1.5, boxHeight }),
            ),
        );
    }
    if (name !== "matchesFileAccept") return awkwardBytes;

    return awkwardTexts.map((text) =>
        Object.freeze({ name: text, mimeType: text, accept: text }),
    );
}

const functionNames = Object.entries(filePackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .filter((name) => name !== "resizeImage")
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s only returns", (name) => {
        const call = filePackage[name as keyof typeof filePackage] as (
            argument: unknown,
        ) => unknown;
        for (const argument of [
            ordinaryArguments[name],
            ...awkwardArguments(name),
        ]) {
            const copy = structuredClone(argument);

            expect(() => call(argument)).not.toThrow();
            expect(argument).toEqual(copy);
        }
    });
});
