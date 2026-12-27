import { readFileSync } from "node:fs";
import path from "node:path";
import { expect } from "vitest";

/**
 * Every string inside a value, at any depth, object keys left out.
 *
 * @param value - Any JSON value.
 * @returns The strings.
 */
export function collectStrings(value: unknown): string[] {
    if (typeof value === "string") {
        return [value];
    }
    if (typeof value === "object" && value !== null) {
        return Object.values(value).flatMap(collectStrings);
    }
    return [];
}

/**
 * Fails when a value holds source code: a statement that opens a function
 * body in one of the files, or anything that looks like one.
 *
 * @param value - The facts or the graph, as JSON data.
 * @param root - The absolute folder of the project the value was made from.
 * @param files - Its source files, relative to `root`.
 */
export function expectNoSourceCode(
    value: unknown,
    root: string,
    files: readonly string[],
): void {
    const bodies = files.flatMap((file) =>
        [
            ...readFileSync(path.join(root, file), "utf8").matchAll(
                /\{\s*(return\b[^\n;]*;|const\b[^\n;]*;|throw\b[^\n;]*;)/g,
            ),
        ].map((match) => match[1] ?? ""),
    );
    expect(bodies.length).toBeGreaterThan(10);

    for (const text of collectStrings(value)) {
        for (const body of bodies) {
            expect(text).not.toContain(body);
        }
        expect(text).not.toMatch(/\{\s*(return|const|let|throw|if)\b/);
    }
}
