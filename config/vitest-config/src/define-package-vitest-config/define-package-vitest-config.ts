import { defineConfig, type ViteUserConfig } from "vitest/config";
import {
    createFuzzPlugin,
    readFuzzSettings,
} from "../fuzz-plugin/fuzz-plugin.js";

/**
 * Returns a Vitest config for package tests run on Node.
 *
 * Call this from a package `vitest.config.ts`. Universal, edge, and Node
 * packages share this runner: the test process is Node, and
 * `@sgx4u/eslint-config` decides which imports `src` may use. Sets
 * `test.environment` to `"node"` and includes every file under `src` whose
 * name ends in `.test.ts`. A `test` object on `options` replaces those
 * fields one at a time, so `environment` stays `"node"` unless the caller
 * sets it. A field set to `undefined` also replaces the preset, because
 * the objects are spread. Other top-level fields are copied onto the
 * result. `options` is left unchanged.
 *
 * The environment variables `FUZZ_RUNS` and `FUZZ_SEED` change the property
 * tests of one run. `FUZZ_RUNS=100` runs each `fc.assert` 100 times its usual
 * number of runs, `FUZZ_SEED` replaces every seed, and the test timeout is
 * then off. Without them the config is the same as before.
 *
 * @throws {@link TypeError} When `options` is `null`, an array, a function, a
 * promise, or a primitive such as a string. Those values would skip the
 * defaults if they were returned unchanged.
 * @throws {@link RangeError} When `FUZZ_RUNS` or `FUZZ_SEED` is set to
 * something else than an integer in range.
 * @example
 * definePackageVitestConfig({ test: { include: ["other.test.ts"] } })
 */
export function definePackageVitestConfig(
    options: ViteUserConfig = {},
): ViteUserConfig {
    if (
        options === null ||
        typeof options !== "object" ||
        Array.isArray(options) ||
        options instanceof Promise
    ) {
        throw new TypeError(
            `options must be a Vitest config object. Received ${Object.prototype.toString.call(options)}. A function or a promise would skip the Node environment and the src/**/*.test.ts include.`,
        );
    }

    const { test: callerTestOptions, ...optionsWithoutTest } = options;
    const fuzzSettings = readFuzzSettings(process.env);

    return defineConfig({
        ...optionsWithoutTest,
        ...(fuzzSettings && {
            plugins: [options.plugins, createFuzzPlugin(fuzzSettings)],
        }),
        test: {
            environment: "node",
            include: ["src/**/*.test.ts"],
            ...callerTestOptions,
            ...(fuzzSettings && { testTimeout: 0 }),
        },
    });
}
