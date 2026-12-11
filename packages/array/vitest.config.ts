import { definePackageVitestConfig } from "@sgx4u/vitest-config";
import type { ViteUserConfig } from "vitest/config";

/**
 * The binding is annotated so `isolatedDeclarations` can type the default
 * export. The preset runs tests on Node and includes every test file under `src`.
 */
const vitestConfig: ViteUserConfig = definePackageVitestConfig({
    test: {
        // The D-005 limit tests build up to 10,000,000 items. They take under a
        // second here, but CI runs every package's coverage at once on a small
        // runner, where they have taken up to 9 seconds.
        testTimeout: 30_000,
        coverage: {
            provider: "v8",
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
