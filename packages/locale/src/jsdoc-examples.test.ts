// eslint-disable-next-line no-restricted-imports -- the test reads the sources
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as localePackage from "./index.js";

const source = new URL(".", import.meta.url);
const examples = readdirSync(source, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"))
    .flatMap((file) =>
        readExamples(
            readFileSync(new URL(file.replaceAll("\\", "/"), source), "utf8"),
        ),
    );

describe("JSDoc examples", () => {
    it("finds the one-line examples", () => {
        expect(examples.length).toBeGreaterThanOrEqual(
            Object.keys(localePackage).length,
        );
    });

    it.each(examples)("%s // %s", (call, shown) => {
        expect(evaluate(call)).toEqual(evaluate(shown));
    });
});

/** The `call // value` lines that follow an `@example` in a source file. */
function readExamples(text: string): [string, string][] {
    return [...text.matchAll(/@example\r?\n((?: \* [^@\r\n].*\r?\n)+)/g)]
        .flatMap(([, block]) => [
            ...block!.matchAll(/^ \* (.+?) \/\/ (.+?)\r?$/gmu),
        ])
        .map(([, call, shown]) => [call!, shown!]);
}

/** The value of an expression that uses the exports of the package. */
function evaluate(expression: string): unknown {
    const run = new Function(
        ...Object.keys(localePackage),
        `return (${expression});`,
    );

    return run(...Object.values(localePackage));
}
