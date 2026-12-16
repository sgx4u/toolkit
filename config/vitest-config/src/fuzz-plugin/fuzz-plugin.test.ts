import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { definePackageVitestConfig } from "../index.js";
import {
    createFuzzPlugin,
    readFuzzSettings,
    type FuzzSettingsType,
} from "./fuzz-plugin.js";

/** Stands in for fast-check and returns what `assert` receives. */
const stubSource = `
export const marker = "original";
export const readConfigureGlobal = () => globalThis.fuzzStubGlobal;
export const assert = (property, parameters) => ({ property, parameters });
export default { marker, assert, readConfigureGlobal };
`;

type StubModuleType = {
    marker: string;
    assert: (property: string, parameters?: object) => unknown;
    default: StubModuleType;
};

/** Loads the replacement module the plugin makes for the stub. */
async function loadWrapped(
    settings: FuzzSettingsType,
): Promise<StubModuleType> {
    const directory = await mkdtemp(path.join(tmpdir(), "fuzz-plugin-"));
    try {
        const stubFile = path.join(directory, "stub.mjs");
        await writeFile(stubFile, stubSource);

        const { load } = createFuzzPlugin(settings);
        const code = (load as (id: string) => string)(
            `\0fuzz:${pathToFileURL(stubFile).href}`,
        );
        const wrappedFile = path.join(directory, "wrapped.mjs");
        await writeFile(wrappedFile, code);
        return (await import(
            pathToFileURL(wrappedFile).href
        )) as StubModuleType;
    } finally {
        await rm(directory, { recursive: true });
    }
}

afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
});

describe("readFuzzSettings", () => {
    it("returns nothing when neither variable has a value", () => {
        expect(readFuzzSettings({})).toBeUndefined();
        expect(
            readFuzzSettings({ FUZZ_RUNS: "", FUZZ_SEED: "" }),
        ).toBeUndefined();
    });

    it("reads each variable on its own", () => {
        expect(readFuzzSettings({ FUZZ_RUNS: "100" })).toEqual({
            runs: 100,
            seed: undefined,
        });
        expect(readFuzzSettings({ FUZZ_SEED: "-5" })).toEqual({
            runs: 1,
            seed: -5,
        });
    });

    it.each(["0", "-1", "1.5", "many", "Infinity"])(
        "rejects FUZZ_RUNS=%s",
        (value) => {
            expect(() => readFuzzSettings({ FUZZ_RUNS: value })).toThrow(
                `FUZZ_RUNS must be a positive integer, but received "${value}".`,
            );
        },
    );

    it.each(["1.5", "seed", "2147483648"])("rejects FUZZ_SEED=%s", (value) => {
        expect(() => readFuzzSettings({ FUZZ_SEED: value })).toThrow(
            `FUZZ_SEED must be a 32-bit integer, but received "${value}".`,
        );
    });
});

describe("createFuzzPlugin", () => {
    it("multiplies the runs and keeps the committed seed", async () => {
        const { assert } = await loadWrapped({ runs: 100, seed: undefined });
        expect(assert("p", { numRuns: 25, seed: 1 })).toEqual({
            property: "p",
            parameters: { numRuns: 2500, seed: 1 },
        });
    });

    it("replaces the committed seed, and keeps a seed of 0", async () => {
        const { assert } = await loadWrapped({ runs: 2, seed: 0 });
        expect(assert("p", { numRuns: 25, seed: 1 })).toEqual({
            property: "p",
            parameters: { numRuns: 50, seed: 0 },
        });
    });

    it("starts from fast-check's 100 runs when a test sets none", async () => {
        const { assert } = await loadWrapped({ runs: 3, seed: undefined });
        expect(assert("p")).toEqual({
            property: "p",
            parameters: { numRuns: 300 },
        });
    });

    it("uses the settings of fc.configureGlobal", async () => {
        vi.stubGlobal("fuzzStubGlobal", { numRuns: 10, seed: 7 });
        const { assert } = await loadWrapped({ runs: 3, seed: undefined });
        expect(assert("p")).toEqual({
            property: "p",
            parameters: { numRuns: 30, seed: 7 },
        });
    });

    it("wraps the default export and keeps the other exports", async () => {
        const wrapped = await loadWrapped({ runs: 3, seed: 1 });
        expect(wrapped.marker).toBe("original");
        expect(wrapped.default.marker).toBe("original");
        expect(wrapped.default.assert).toBe(wrapped.assert);
    });
});

describe("definePackageVitestConfig with the fuzz variables", () => {
    it("adds nothing without them", () => {
        vi.stubEnv("FUZZ_RUNS", undefined);
        vi.stubEnv("FUZZ_SEED", undefined);
        const config = definePackageVitestConfig({
            test: { testTimeout: 30_000 },
        });
        expect(config).not.toHaveProperty("plugins");
        expect(config.test?.testTimeout).toBe(30_000);
    });

    it("adds the plugin after the caller's and turns the timeout off", () => {
        vi.stubEnv("FUZZ_RUNS", "100");
        const callerPlugin = { name: "caller" };
        const config = definePackageVitestConfig({
            plugins: [callerPlugin],
            test: { testTimeout: 30_000 },
        });
        expect(config.plugins?.flat()).toEqual([
            callerPlugin,
            expect.objectContaining({ name: "sgx4u-fuzz" }),
        ]);
        expect(config.test?.testTimeout).toBe(0);
    });
});
