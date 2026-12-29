import { defineConfig } from "vitest/config";
import type { ViteUserConfig } from "vitest/config";

/**
 * Returns a Vitest config for package tests run on Node.
 *
 * Call this from a package `vitest.config.ts`. Universal and Node
 * packages share this runner: the test process is Node, and
 * `@sgx4u/eslint-config` decides which imports `src` may use. Sets
 * `test.environment` to `"node"` and includes every file under `src` whose
 * name ends in `.test.ts`. A test may take 30 seconds, because every package
 * tests at the same time on a shared machine and some tests read long inputs
 * with coverage on. A `test` object on `options` replaces those fields one at
 * a time. Other top-level fields are copied onto the result.
 *
 * @example
 * definePackageVitestConfig({ test: { include: ["other.test.ts"] } })
 */
export function definePackageVitestConfig(
    options: ViteUserConfig = {},
): ViteUserConfig {
    const { test: callerTestOptions, ...optionsWithoutTest } = options;

    return defineConfig({
        ...optionsWithoutTest,
        test: {
            environment: "node",
            include: ["src/**/*.test.ts"],
            testTimeout: 30_000,
            ...callerTestOptions,
        },
    });
}
