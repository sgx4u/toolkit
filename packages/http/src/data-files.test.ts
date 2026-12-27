// eslint-disable-next-line no-restricted-imports -- the test reads files
import { createHash } from "node:crypto";
// eslint-disable-next-line no-restricted-imports -- the test reads files
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import hashes from "../scripts/data-hash.json" with { type: "json" };

describe("data files", () => {
    it("are the ones scripts/write-data.mjs wrote", () => {
        for (const [name, hash] of Object.entries(hashes)) {
            const text = readFileSync(
                new URL(`./data/${name}`, import.meta.url),
                "utf8",
            ).replaceAll("\r\n", "\n");

            expect(createHash("sha256").update(text).digest("hex")).toBe(hash);
        }
    });
});
