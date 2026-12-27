import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { findDocFiles } from "./find-doc-files.js";

const docs = fileURLToPath(
    new URL("../../../test/fixtures/docs-ok/", import.meta.url),
);

describe("findDocFiles", () => {
    it("finds the pages, modules, sub-modules and tasks, and skips _template", async () => {
        const { files, findings } = await findDocFiles(docs);
        expect(findings).toEqual([]);
        expect(
            files.map(({ kind, modulePath, taskNumber }) =>
                [kind, modulePath, taskNumber ?? ""].join(" ").trim(),
            ),
        ).toEqual([
            "brain",
            "module api",
            "task api 001",
            "module api/auth",
            "task api/auth 001",
            "module bookmarks",
            "task bookmarks 001",
            "task bookmarks 002",
            "product",
        ]);
    });
});
