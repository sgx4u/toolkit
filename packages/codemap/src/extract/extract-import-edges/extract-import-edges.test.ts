import { describe, expect, it } from "vitest";
import { createInMemorySourceFiles } from "../../../test/in-memory-source-files.js";
import type { EdgeFactType } from "../extract-file-facts/extract-file-facts.type.js";
import { extractImportEdges } from "./extract-import-edges.js";

const library = {
    "/repo/src/lib.ts":
        "export const value = 1;\nexport type Shape = { id: string };\nexport default function run() {}\n",
    "/repo/src/other.ts": "export const other = 2;\n",
    "/repo/src/globals.d.ts": "export type Global = string;\n",
    "/repo/src/generated/client.ts": "export const client = 3;\n",
    "/repo/node_modules/dep/index.ts": "export const dep = 4;\n",
};

function importEdges(
    text: string,
    sourcePaths?: ReadonlySet<string>,
): EdgeFactType[] {
    const files = createInMemorySourceFiles({
        ...library,
        "/repo/src/subject.ts": text,
    });
    const sourceFile = files.at(-1);
    if (sourceFile === undefined) {
        throw new Error("The subject was created.");
    }
    return extractImportEdges({
        root: "/repo",
        sourceFile,
        filePath: "src/subject.ts",
        sourcePaths,
    });
}

describe("extractImportEdges", () => {
    it("gives an imports edge per import, typeOnly only when it imports types only", () => {
        expect(
            importEdges(
                [
                    'import { value } from "./lib";',
                    'import type { Shape } from "./lib";',
                    'import { type Shape as Inline } from "./lib";',
                    'import run, { type Shape as Mixed } from "./lib";',
                    'import * as everything from "./lib";',
                    'import "./other";',
                ].join("\n"),
            ),
        ).toEqual([
            { from: "src/subject.ts", to: "src/lib.ts", rel: "imports" },
            {
                from: "src/subject.ts",
                to: "src/lib.ts",
                rel: "imports",
                typeOnly: true,
            },
            {
                from: "src/subject.ts",
                to: "src/lib.ts",
                rel: "imports",
                typeOnly: true,
            },
            { from: "src/subject.ts", to: "src/lib.ts", rel: "imports" },
            { from: "src/subject.ts", to: "src/lib.ts", rel: "imports" },
            { from: "src/subject.ts", to: "src/other.ts", rel: "imports" },
        ]);
    });

    it("gives a reexports edge per export from, typeOnly for types only", () => {
        expect(
            importEdges(
                [
                    'export { value } from "./lib";',
                    'export type { Shape } from "./lib";',
                    'export { type Shape as Inline } from "./lib";',
                    'export * from "./other";',
                    'export * as lib from "./lib";',
                    "const local = 1;",
                    "export { local };",
                ].join("\n"),
            ),
        ).toEqual([
            { from: "src/subject.ts", to: "src/lib.ts", rel: "reexports" },
            {
                from: "src/subject.ts",
                to: "src/lib.ts",
                rel: "reexports",
                typeOnly: true,
            },
            {
                from: "src/subject.ts",
                to: "src/lib.ts",
                rel: "reexports",
                typeOnly: true,
            },
            { from: "src/subject.ts", to: "src/other.ts", rel: "reexports" },
            { from: "src/subject.ts", to: "src/lib.ts", rel: "reexports" },
        ]);
    });

    it("gives no edge to a package, a .d.ts file, a missing module or the file itself", () => {
        expect(
            importEdges(
                [
                    'import { dep } from "../node_modules/dep/index";',
                    'import type { Global } from "./globals";',
                    'import { missing } from "not-installed";',
                    'import { value } from "./subject";',
                    'export { dep } from "../node_modules/dep/index";',
                ].join("\n"),
            ),
        ).toEqual([]);
    });

    it("gives no edge to a file the listed source paths leave out", () => {
        const sourcePaths = new Set(["src/subject.ts", "src/lib.ts"]);
        expect(
            importEdges(
                'import { client } from "./generated/client";\nimport { value } from "./lib";',
                sourcePaths,
            ),
        ).toEqual([
            { from: "src/subject.ts", to: "src/lib.ts", rel: "imports" },
        ]);
    });
});
