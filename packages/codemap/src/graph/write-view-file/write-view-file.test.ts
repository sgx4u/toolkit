import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { readViewFile, writeViewFile } from "./write-view-file.js";

describe("writeViewFile", () => {
    it("creates the folder, then writes only when the text changed", async () => {
        const viewDirectory = path.join(
            await createTemporaryDirectory(),
            "docs",
            "view",
        );
        const file = { viewDirectory, name: "graph.json" };

        expect(await readViewFile(file)).toBeUndefined();
        expect(await writeViewFile({ ...file, text: "one\n" })).toBe("written");
        expect(await writeViewFile({ ...file, text: "one\n" })).toBe("kept");
        expect(await writeViewFile({ ...file, text: "two\n" })).toBe("written");
        expect(await readViewFile(file)).toBe("two\n");

        await writeFile(path.join(viewDirectory, file.name), "two\r\n");
        expect(await writeViewFile({ ...file, text: "two\n" })).toBe("kept");
    });

    it("throws when the file cannot be read for another reason than being absent", async () => {
        const viewDirectory = await createTemporaryDirectory();
        await mkdir(path.join(viewDirectory, "graph.json"));
        await expect(
            readViewFile({ viewDirectory, name: "graph.json" }),
        ).rejects.toThrow();
    });
});
