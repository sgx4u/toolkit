import assert from "node:assert/strict";
import { test } from "node:test";
// Node loads this test by its `.ts` path and does not map a `.js` specifier
// back to `.ts`, so the import names the implementation file.
import { defineLibraryConfig } from "./define-library-config.ts";

test("applies the preset fields", () => {
    const config = defineLibraryConfig();
    assert.deepEqual(config.entry, ["src/index.ts"]);
    assert.deepEqual(config.format, ["esm", "cjs"]);
    assert.equal(config.platform, "neutral");
    assert.equal(config.fixedExtension, false);
    assert.equal(config.sourcemap, false);
    assert.equal(config.clean, true);
    assert.deepEqual(config.dts, { sourcemap: false });
});

test("a caller option overrides a preset field", () => {
    const config = defineLibraryConfig({ platform: "node" });
    assert.equal(config.platform, "node");
    assert.deepEqual(config.format, ["esm", "cjs"]);
});
