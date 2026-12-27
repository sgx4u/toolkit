import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import prettierConfig from "./index.js";

test("tabWidth is the indent size in .editorconfig", () => {
    const editorconfig = readFileSync(
        new URL("../../.editorconfig", import.meta.url),
        "utf8",
    );
    const globalSection = editorconfig.split(/^\[\*\.md\]/m)[0] ?? "";
    const indentSize = /^indent_size\s*=\s*(\d+)$/m.exec(globalSection)?.[1];

    assert.equal(prettierConfig.tabWidth, Number(indentSize));
});
