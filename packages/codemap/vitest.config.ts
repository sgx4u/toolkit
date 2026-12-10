import { definePackageVitestConfig } from "@sgx4u/vitest-config";
import type { ViteUserConfig } from "vitest/config";

/**
 * Vitest config for this package.
 *
 * The binding is annotated so `isolatedDeclarations` can type the default
 * export. Tests run on Node. The run fails when line coverage drops below
 * 90 percent or branch coverage drops below 84 percent.
 *
 * The extractor tests build ts-morph projects and run the TypeScript type
 * checker, which takes up to a second locally and many times that on a CI
 * runner shared with every other package's tests, so tests and hooks get 30
 * seconds instead of Vitest's 5 and 10.
 */
const vitestConfig: ViteUserConfig = definePackageVitestConfig({
    test: {
        testTimeout: 30_000,
        hookTimeout: 30_000,
        coverage: {
            provider: "v8",
            include: ["src/**/*.ts"],
            exclude: ["src/**/*.test.ts", "src/**/*.type.ts"],
            thresholds: {
                lines: 90,
                branches: 84,
            },
        },
    },
});

export default vitestConfig;
