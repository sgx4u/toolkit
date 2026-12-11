import { definePackageVitestConfig } from "@sgx4u/vitest-config";
import type { ViteUserConfig } from "vitest/config";

/**
 * The binding is annotated so `isolatedDeclarations` can type the default
 * export. Coverage runs with the tests and fails below the package thresholds.
 */
const vitestConfig: ViteUserConfig = definePackageVitestConfig({
    test: {
        coverage: {
            provider: "v8",
            reporter: ["text"],
            include: ["src/**/*.ts"],
            exclude: ["src/**/*.test.ts", "src/**/*.type.ts"],
            thresholds: {
                lines: 100,
                branches: 98,
                functions: 100,
                statements: 99,
            },
        },
    },
});

export default vitestConfig;
