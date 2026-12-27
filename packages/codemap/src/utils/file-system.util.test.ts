import { writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createTemporaryDirectory } from "../../test/temporary-directory.js";
import { isDirectory, isFile, readTextIfExists } from "./file-system.util.js";

describe("readTextIfExists", () => {
    it("reads a file, and gives nothing for one that is not there", async () => {
        const directory = await createTemporaryDirectory();
        const filePath = path.join(directory, "a.txt");
        await writeFile(filePath, "é\r\n");

        expect(await readTextIfExists(filePath)).toBe("é\r\n");
        expect(
            await readTextIfExists(path.join(directory, "b", "c.txt")),
        ).toBeUndefined();
    });

    it("does not hide any other failure", async () => {
        await expect(
            readTextIfExists(await createTemporaryDirectory()),
        ).rejects.toThrow("EISDIR");
    });
});

describe("isFile and isDirectory", () => {
    it("tell a file, a folder and nothing apart", async () => {
        const directory = await createTemporaryDirectory();
        const filePath = path.join(directory, "a.txt");
        await writeFile(filePath, "");
        const missing = path.join(directory, "missing");

        expect(
            await Promise.all([filePath, directory, missing].map(isFile)),
        ).toEqual([true, false, false]);
        expect(
            await Promise.all([filePath, directory, missing].map(isDirectory)),
        ).toEqual([false, true, false]);
    });
});
