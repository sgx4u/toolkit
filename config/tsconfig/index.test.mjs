import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const presets = ["base.json", "library.json", "node.json"];

test("every preset resolves through the package exports", () => {
    for (const preset of presets) {
        const resolved = import.meta.resolve(`@sgx4u/tsconfig/${preset}`);
        assert.equal(existsSync(new URL(resolved)), true, preset);
    }
});

test("TypeScript accepts every preset", () => {
    for (const preset of presets) {
        const configPath = fileURLToPath(new URL(preset, import.meta.url));
        const { config } = ts.readConfigFile(configPath, ts.sys.readFile);
        const parsed = ts.parseJsonConfigFileContent(
            config,
            ts.sys,
            fileURLToPath(new URL(".", import.meta.url)),
            undefined,
            configPath,
        );
        const program = ts.createProgram({
            rootNames: [],
            options: parsed.options,
        });

        assert.deepEqual(program.getOptionsDiagnostics(), [], preset);
        assert.equal(parsed.options.strict, true, preset);
    }
});
