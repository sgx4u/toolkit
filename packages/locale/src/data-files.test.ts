// eslint-disable-next-line no-restricted-imports -- the test reads files
import { createHash } from "node:crypto";
// eslint-disable-next-line no-restricted-imports -- the test reads files
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import hashes from "../scripts/data-hashes.json" with { type: "json" };

const folder = new URL("./data/", import.meta.url);

describe("data files", () => {
    it("are the ones scripts/write-data.mjs wrote", () => {
        const actual = Object.fromEntries(
            Object.keys(hashes).map((name) => [
                name,
                createHash("sha256")
                    .update(
                        readFileSync(new URL(name, folder), "utf8").replaceAll(
                            "\r\n",
                            "\n",
                        ),
                    )
                    .digest("hex"),
            ]),
        );
        expect(actual).toEqual(hashes);
    });
});
