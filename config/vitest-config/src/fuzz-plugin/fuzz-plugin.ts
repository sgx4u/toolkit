import type { Plugin } from "vitest/config";

const virtualPrefix = "\0fuzz:";

/** How far the property tests of a run go beyond the committed settings. */
export type FuzzSettingsType = {
    /** Every property runs this many times its usual number of runs. */
    runs: number;
    /**
     * Replaces the seed of every property. `undefined` keeps the committed
     * seeds.
     */
    seed: number | undefined;
};

/**
 * Reads `FUZZ_RUNS` and `FUZZ_SEED`.
 *
 * @returns `undefined` when neither is set, so an ordinary run stays as it is.
 * @throws {@link RangeError} When `FUZZ_RUNS` is not a positive integer or
 * `FUZZ_SEED` is not a 32-bit integer. A typing error must not look like a
 * passed fuzz run.
 * @example
 * readFuzzSettings({ FUZZ_RUNS: "100" }) // { runs: 100, seed: undefined }
 */
export function readFuzzSettings(
    environment: Readonly<Record<string, string | undefined>>,
): FuzzSettingsType | undefined {
    const { FUZZ_RUNS: runsText = "", FUZZ_SEED: seedText = "" } = environment;
    if (runsText === "" && seedText === "") return undefined;

    const runs = runsText === "" ? 1 : Number(runsText);
    if (!Number.isSafeInteger(runs) || runs < 1) {
        throw new RangeError(
            `FUZZ_RUNS must be a positive integer, but received "${runsText}".`,
        );
    }

    const seed = seedText === "" ? undefined : Number(seedText);
    // fast-check truncates a seed to 32 bits.
    if (seed !== undefined && seed !== (seed | 0)) {
        throw new RangeError(
            `FUZZ_SEED must be a 32-bit integer, but received "${seedText}".`,
        );
    }
    return { runs, seed };
}

/**
 * Replaces `fc.assert` in the tests, so that no test has to read the settings.
 *
 * Every import of `fast-check` gets a module with the same exports, whose
 * `assert` changes `numRuns` and `seed` and then calls the original.
 */
export function createFuzzPlugin({ runs, seed }: FuzzSettingsType): Plugin {
    return {
        name: "sgx4u-fuzz",
        enforce: "pre",
        async resolveId(source, importer) {
            if (source !== "fast-check") return null;

            const resolved = await this.resolve(source, importer, {
                skipSelf: true,
            });
            return resolved && `${virtualPrefix}${resolved.id}`;
        },
        load(id) {
            if (!id.startsWith(virtualPrefix)) return null;

            const path = JSON.stringify(id.slice(virtualPrefix.length));
            return `
import * as original from ${path};
export * from ${path};
export function assert(property, parameters) {
    const merged = { ...original.readConfigureGlobal(), ...parameters };
    const seed = ${String(seed)} ?? merged.seed;
    return original.assert(property, {
        ...merged,
        numRuns: (merged.numRuns ?? 100) * ${String(runs)},
        ...(seed === undefined ? {} : { seed }),
    });
}
export default { ...original.default, assert };
`;
        },
    };
}
