import { defineConfig } from "tsdown";
import type { UserConfig } from "tsdown";

/**
 * Returns a tsdown config for a library that publishes ESM and CommonJS.
 *
 * Call this from a library `tsdown.config.ts`. Sets `entry` to
 * `["src/index.ts"]`, `format` to `["esm", "cjs"]`, `clean` to true,
 * `platform` to `"neutral"`, and `fixedExtension` to false. Declarations are
 * built and no source map is written: both `sourcemap` and `dts.sourcemap`
 * are false. Leaves `deps` unset, so tsdown keeps `dependencies`,
 * `peerDependencies`, and `optionalDependencies` external. The caller writes
 * the package `exports` map.
 *
 * Each field on `options` replaces that preset field as a whole.
 *
 * @example
 * defineLibraryConfig({ platform: "node" })
 */
export function defineLibraryConfig(options: UserConfig = {}): UserConfig {
    return defineConfig({
        entry: ["src/index.ts"],
        format: ["esm", "cjs"],
        dts: { sourcemap: false },
        sourcemap: false,
        clean: true,
        platform: "neutral",
        fixedExtension: false,
        ...options,
    });
}
