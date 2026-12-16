import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { format, getSupportInfo } from "prettier";
import prettierConfig from "./index.js";

test("pins the repository format, including the four-space indent", () => {
    assert.deepEqual(prettierConfig, {
        semi: true,
        singleQuote: false,
        trailingComma: "all",
        printWidth: 80,
        arrowParens: "always",
        tabWidth: 4,
    });
});

test("every option except tabWidth equals the Prettier default", async () => {
    // The README says the other options are written out only so that a later
    // Prettier default cannot change the format. This keeps that claim true.
    const { options } = await getSupportInfo();
    const defaults = Object.fromEntries(
        options.map((option) => [option.name, option.default]),
    );

    for (const [name, value] of Object.entries(prettierConfig)) {
        if (name === "tabWidth") continue;
        assert.deepEqual(value, defaults[name], name);
    }
});

test("tabWidth is the indent size in .editorconfig", () => {
    const editorconfig = readFileSync(
        new URL("../../.editorconfig", import.meta.url),
        "utf8",
    );
    const globalSection = editorconfig.split(/^\[\*\.md\]/m)[0] ?? "";
    const indentSize = /^indent_size\s*=\s*(\d+)$/m.exec(globalSection)?.[1];

    assert.equal(prettierConfig.tabWidth, Number(indentSize));
});

test("Prettier accepts the options and indents with four spaces", async () => {
    const formatted = await format("function f(){return 1}", {
        ...prettierConfig,
        parser: "babel",
    });

    assert.equal(formatted, "function f() {\n    return 1;\n}\n");
});
