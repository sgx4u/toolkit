import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { formatFactsFile, writeFactsFile } from "./write-facts-file.js";

const facts: FileFactsType = {
    file: "src/a.ts",
    fileHash: "0123456789ab",
    nodes: [
        { id: "src/a.ts", kind: "file", line: 1 },
        {
            id: "src/a.ts#add",
            kind: "function",
            line: 2,
            exported: true,
            params: [{ type: "number", name: "value" }],
            returns: "number",
            factsHash: "aaaaaaaaaaaa",
            bodyHash: "bbbbbbbbbbbb",
        },
    ],
    edges: [],
};

describe("formatFactsFile", () => {
    it("writes edges and unresolvedCalls when there are some", () => {
        const text = formatFactsFile({
            ...facts,
            edges: [
                {
                    from: "src/a.ts#add",
                    to: "src/b.ts#round",
                    rel: "calls",
                    confidence: "static",
                },
            ],
            unresolvedCalls: 2,
        });

        expect(text).toContain(
            '\t"edges": [\n\t\t{\n\t\t\t"confidence": "static",\n\t\t\t"from": "src/a.ts#add",\n\t\t\t"rel": "calls",\n\t\t\t"to": "src/b.ts#round"\n\t\t}\n\t],',
        );
        expect(text).toContain('\t"unresolvedCalls": 2\n}\n');
    });

    it("sorts keys at every depth, indents with tabs and ends with one newline", () => {
        expect(formatFactsFile(facts)).toBe(
            [
                "{",
                '\t"edges": [],',
                '\t"file": "src/a.ts",',
                '\t"fileHash": "0123456789ab",',
                '\t"generatedBy": "@sgx4u/codemap",',
                '\t"nodes": [',
                "\t\t{",
                '\t\t\t"id": "src/a.ts",',
                '\t\t\t"kind": "file",',
                '\t\t\t"line": 1',
                "\t\t},",
                "\t\t{",
                '\t\t\t"bodyHash": "bbbbbbbbbbbb",',
                '\t\t\t"exported": true,',
                '\t\t\t"factsHash": "aaaaaaaaaaaa",',
                '\t\t\t"id": "src/a.ts#add",',
                '\t\t\t"kind": "function",',
                '\t\t\t"line": 2,',
                '\t\t\t"params": [',
                "\t\t\t\t{",
                '\t\t\t\t\t"name": "value",',
                '\t\t\t\t\t"type": "number"',
                "\t\t\t\t}",
                "\t\t\t],",
                '\t\t\t"returns": "number"',
                "\t\t}",
                "\t],",
                '\t"schema": 1',
                "}",
                "",
            ].join("\n"),
        );
    });
});

describe("writeFactsFile", () => {
    it("writes under the facts folder mirroring the source path, then keeps identical bytes", async () => {
        const factsDirectory = await createTemporaryDirectory();
        const filePath = path.join(factsDirectory, "src", "a.ts.json");

        expect(await writeFactsFile({ factsDirectory, facts })).toBe("written");
        expect(await readFile(filePath, "utf8")).toBe(formatFactsFile(facts));

        const firstWrite = (await stat(filePath)).mtimeMs;

        expect(await writeFactsFile({ factsDirectory, facts })).toBe("kept");
        expect((await stat(filePath)).mtimeMs).toBe(firstWrite);

        const changed = { ...facts, fileHash: "ffffffffffff" };
        expect(await writeFactsFile({ factsDirectory, facts: changed })).toBe(
            "written",
        );
        expect(await readFile(filePath, "utf8")).toContain("ffffffffffff");
    });

    it("keeps a facts file that only has CRLF line endings, and writes new ones with LF", async () => {
        const factsDirectory = await createTemporaryDirectory();
        const filePath = path.join(factsDirectory, "src", "a.ts.json");
        await mkdir(path.dirname(filePath), { recursive: true });
        const crlf = formatFactsFile(facts).replaceAll("\n", "\r\n");
        await writeFile(filePath, crlf, "utf8");

        expect(await writeFactsFile({ factsDirectory, facts })).toBe("kept");
        expect(await readFile(filePath, "utf8")).toBe(crlf);

        const fresh = { ...facts, file: "src/b.ts" };
        await writeFactsFile({ factsDirectory, facts: fresh });
        expect(
            await readFile(
                path.join(factsDirectory, "src", "b.ts.json"),
                "utf8",
            ),
        ).not.toContain("\r");
    });

    it("refuses a source path that would land outside the facts folder", async () => {
        const factsDirectory = await createTemporaryDirectory();
        await expect(
            writeFactsFile({
                factsDirectory,
                facts: { ...facts, file: "../escape.ts" },
            }),
        ).rejects.toThrow("it is not a repository-relative path");
    });

    it("reports a read error other than a missing file", async () => {
        const factsDirectory = await createTemporaryDirectory();
        await mkdir(path.join(factsDirectory, "src", "a.ts.json"), {
            recursive: true,
        });
        await expect(writeFactsFile({ factsDirectory, facts })).rejects.toThrow(
            /EISDIR/,
        );
    });
});
