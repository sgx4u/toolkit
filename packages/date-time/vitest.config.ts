import { definePackageVitestConfig } from "@sgx4u/vitest-config";
import type { ViteUserConfig } from "vitest/config";

/**
 * The binding is annotated so `isolatedDeclarations` can type the default
 * export. A test gets 30 seconds instead of Vitest's 5, because the property
 * tests compare many dates with Temporal and a CI runner is slow.
 */
const vitestConfig: ViteUserConfig = definePackageVitestConfig({
    test: {
        include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
        testTimeout: 30_000,
        coverage: {
            provider: "v8",
            include: ["src/**/*.ts"],
            exclude: ["src/**/*.test.ts", "src/**/*.type.ts", "src/**/*.md"],
            reporter: ["text", "json-summary"],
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
