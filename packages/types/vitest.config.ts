import { definePackageVitestConfig } from "@sgx4u/vitest-config";
import type { ViteUserConfig } from "vitest/config";

/**
 * Vitest config for this package.
 *
 * The binding is annotated so `isolatedDeclarations` can type the default
 * export. The package has no runtime code, so there is no coverage. Type
 * tests are the `*.test-d.ts` files, which the run type-checks.
 */
const vitestConfig: ViteUserConfig = definePackageVitestConfig({
    test: {
        typecheck: {
            enabled: true,
            include: ["src/**/*.test-d.ts"],
        },
    },
});

export default vitestConfig;
