import { definePackageVitestConfig } from "@sgx4u/vitest-config";
import type { ViteUserConfig } from "vitest/config";

/**
 * Vitest config for this package.
 *
 * The binding is annotated so `isolatedDeclarations` can type the default
 * export. Coverage runs with the tests and fails below the package thresholds.
 * A test gets 30 seconds instead of Vitest's 5, for the property tests.
 */
const vitestConfig: ViteUserConfig = definePackageVitestConfig({
    test: {
        testTimeout: 30_000,
        coverage: {
            provider: "v8",
            reporter: ["text"],
            include: ["src/**/*.ts"],
            exclude: ["src/**/*.test.ts", "src/**/*.type.ts"],
            thresholds: {
                lines: 100,
                branches: 100,
                functions: 100,
                statements: 100,
            },
        },
    },
});

export default vitestConfig;
