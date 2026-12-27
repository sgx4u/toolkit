// eslint-disable-next-line no-restricted-imports -- the test reads the sources
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as dateTimePackage from "./index.js";

const examples = readdirSync(new URL(".", import.meta.url), {
    withFileTypes: true,
})
    .filter((entry) => entry.isDirectory())
    .flatMap(({ name }) => readExamples(new URL(`./${name}/`, import.meta.url)))
    // `a Date at …` and `Date 2026-…` describe the value and are not code.
    .filter(([, shown]) => !/\ba Date |^Date \d/.test(shown));

describe("JSDoc examples", () => {
    it("finds more examples than there are functions", () => {
        expect(examples.length).toBeGreaterThan(
            Object.keys(dateTimePackage).length,
        );
    });

    it.each(examples)("%s // %s", (call, shown) => {
        expect(evaluate(call)).toEqual(evaluate(shown));
    });
});

/**
 * The `call // value` examples in the sources of a folder. A call may take
 * several lines, and one without a value on its last line is left out.
 */
function readExamples(folder: URL): [string, string][] {
    return readdirSync(folder)
        .filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"))
        .flatMap((file) => [
            ...readFileSync(new URL(file, folder), "utf8")
                .replaceAll("\r\n", "\n")
                .matchAll(/\* @example\n(.*?)(?=\n \* @|\n \*\/)/gsu),
        ])
        .flatMap(([, block]) => readBlock(block!));
}

/** The examples of one `@example` block. */
function readBlock(block: string): [string, string][] {
    const found: [string, string][] = [];
    let call = "";
    for (const line of block.split("\n")) {
        const [code, shown] = line.replace(/^ \* ?/u, "").split(/;? \/\/ /u);
        call += `${code}\n`;
        if (shown === undefined) continue;

        found.push([call.trim(), shown]);
        call = "";
    }

    return found;
}

/** The value of an expression that uses the exports of the package. */
function evaluate(expression: string): unknown {
    const run = new Function(
        ...Object.keys(dateTimePackage),
        `return (${expression});`,
    );
    return run(...Object.values(dateTimePackage));
}
