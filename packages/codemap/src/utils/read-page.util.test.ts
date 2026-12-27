import { writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createTemporaryDirectory } from "../../test/temporary-directory.js";
import { readPage } from "./read-page.util.js";

describe("readPage", () => {
    it("drops a leading byte order mark and turns CRLF into LF", async () => {
        const directory = await createTemporaryDirectory();
        const file = path.join(directory, "a.md");
        await writeFile(file, "\uFEFF# A\r\n\r\nb\uFEFFc\r\n");
        expect(await readPage(file)).toBe("# A\n\nb\uFEFFc\n");
    });
});
