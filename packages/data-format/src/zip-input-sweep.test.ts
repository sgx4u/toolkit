import { describe, expect, it } from "vitest";
import * as zipPackage from "./topics/zip.topic.js";
import type { CreateZipArgumentsType } from "./index.js";

/**
 * The input sweep: every export is called with an ordinary argument and with
 * the awkward values its types allow. A call may give a result or reject with
 * a `RangeError` that names the argument.
 *
 * A new export needs one entry in `argumentsByName`; the first test fails until
 * it has one.
 */

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "__proto__",
    "a".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "../a",
];
const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];
const limits = { maximumSize: 100, maximumFiles: 10 };
const awkwardPathLists = [
    ["a", "a/b"],
    ["a/b/c", "a/b"],
    ["a\uD800.txt", "a\uDC00.txt"],
    ["a", "A"],
    ["a/b", "a/c", "a.b"],
    ["é", "e\u0301"],
];

/** The arguments each export is called with. */
const argumentsByName: Record<string, object[]> = {
    getCrc32: [new Uint8Array(), new Uint8Array(1000)],
    createZip: [
        { files: [{ path: "a", content: "Hello" }] },
        { files: [] },
        ...awkwardTexts.map((path) => ({ files: [{ path, content: path }] })),
        ...awkwardNumbers.map((value) => ({
            files: [{ path: "a", content: "", modifiedAt: new Date(value) }],
        })),
        ...awkwardPathLists.map((paths) => ({
            files: paths.map((path) => ({ path, content: path })),
        })),
    ],
    readZip: [
        { bytes: new Uint8Array(), ...limits },
        { bytes: new Uint8Array(22), ...limits },
        ...awkwardTexts.map((text) => ({
            bytes: new TextEncoder().encode(text),
            ...limits,
        })),
        ...awkwardNumbers.map((value) => ({
            bytes: new Uint8Array(),
            maximumSize: value,
            maximumFiles: value,
        })),
    ],
};

const functionNames = Object.entries(zipPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has arguments for every export", () => {
        expect(Object.keys(argumentsByName).sort()).toEqual(functionNames);
    });

    it("reads back every archive createZip gives", async () => {
        for (const argument of argumentsByName.createZip!) {
            const { files } = argument as CreateZipArgumentsType;
            const bytes = await zipPackage.createZip({ files }).catch(() => {});
            if (bytes === undefined) continue;

            const result = await zipPackage.readZip({
                bytes,
                maximumSize: Number.POSITIVE_INFINITY,
                maximumFiles: Number.POSITIVE_INFINITY,
            });
            expect(
                result.isValid && result.files.map((file) => file.path),
            ).toEqual(files.map((file) => file.path));
        }
    });

    it.each(functionNames)(
        "%s answers ordinary and awkward input",
        async (name) => {
            const call = (
                zipPackage as unknown as Record<
                    string,
                    (argument: object) => Promise<unknown>
                >
            )[name]!;

            for (const argument of argumentsByName[name]!) {
                try {
                    // Bytes cannot be frozen.
                    await call(
                        ArrayBuffer.isView(argument)
                            ? argument
                            : Object.freeze(argument),
                    );
                } catch (error) {
                    expect(error).toBeInstanceOf(RangeError);
                    expect((error as Error).message).toMatch(/^\w+: \w+ must /);
                }
            }
        },
    );
});
