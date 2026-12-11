import type { ApplyArrayPatchArgumentsType } from "./apply-array-patch.type.js";
import type { EqualsType } from "../types/equals.type.js";
import { typeError } from "../utils/errors.util.js";
import { resolveEquals } from "../utils/equality.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Applies a sequence patch and returns the next array.
 *
 * `insert` appends the run's items and consumes nothing. `keep` requires
 * the next source items to match the run under `equals`, SameValueZero by
 * default, and copies those source items. `equals` receives the source item
 * as `left`, so a patch from `diffArraySequence` with a custom `equals`
 * applies with the same one. `remove` skips the next source items when
 * each is the run item itself (`Object.is`) or matches it under
 * `equals`. A diff holds the removed source items themselves, so an
 * `equals` that compares two different shapes still applies. A keep or remove that does not match returns `undefined`.
 * Source items left over after the patch also return `undefined`.
 *
 * The patch must be an array of runs whose `type` is `"keep"`, `"insert"`,
 * or `"remove"` and whose `items` is an array. A value that is not an arguments
 * object, or whose `array` is not an array, returns `undefined`. An invalid
 * `patch` or `equals` throws before the array is checked. Neither input is
 * mutated. Success returns a new array.
 *
 * @throws {@link TypeError} When `patch` is not an array, a run's `type` is not `"keep"`, `"insert"`, or `"remove"`, a run's `items` is not an array, or `equals` is present and is not a function.
 */
export function applyArrayPatch<Item>(
    applyArrayPatchArguments: ApplyArrayPatchArgumentsType<Item>,
): Item[] | undefined;
export function applyArrayPatch(input: unknown): unknown[] | undefined;
export function applyArrayPatch(input: unknown): unknown[] | undefined {
    const applyArrayPatchArguments =
        readArgumentRecord<ApplyArrayPatchArgumentsType<unknown>>(input);
    if (applyArrayPatchArguments === undefined) return undefined;

    const runs = readPatch(applyArrayPatchArguments.patch);
    const equals = resolveEquals(
        applyArrayPatchArguments.equals,
        "applyArrayPatch",
    );
    const array = readArray(applyArrayPatchArguments.array);
    if (array === undefined) return undefined;

    return applyRuns({ array, runs, equals });
}

type PatchRunType = {
    type: "keep" | "insert" | "remove";
    items: readonly unknown[];
};

/**
 * @throws {@link TypeError} When the patch or a run is malformed.
 */
function readPatch(patch: unknown): PatchRunType[] {
    if (!Array.isArray(patch)) {
        throw typeError({
            functionName: "applyArrayPatch",
            name: "patch",
            requirement: "an array",
            received: patch,
        });
    }

    const runs: PatchRunType[] = [];
    for (let index = 0; index < patch.length; index += 1) {
        const run = patch[index];
        if (run === null || typeof run !== "object") {
            throw typeError({
                functionName: "applyArrayPatch",
                name: "patch",
                requirement:
                    'an array of runs whose type is "keep", "insert", or "remove"',
                received: run,
            });
        }

        const type = (run as { type?: unknown }).type;
        const items = (run as { items?: unknown }).items;
        if (type !== "keep" && type !== "insert" && type !== "remove") {
            throw typeError({
                functionName: "applyArrayPatch",
                name: "patch",
                requirement:
                    'a run whose type is "keep", "insert", or "remove"',
                received: type,
            });
        }

        if (!Array.isArray(items)) {
            throw typeError({
                functionName: "applyArrayPatch",
                name: "patch",
                requirement: "a run whose items are an array",
                received: items,
            });
        }

        runs.push({ type, items });
    }

    return runs;
}

/**
 * @param runs - Validated patch runs.
 * @param equals - Called with the source item as `left`. A remove run
 * first checks `Object.is`, because a diff stores the source items there.
 * @returns The next array, or `undefined` when a run does not match.
 */
function applyRuns({
    array,
    runs,
    equals,
}: {
    array: readonly unknown[];
    runs: readonly PatchRunType[];
    equals: EqualsType<unknown>;
}): unknown[] | undefined {
    const result: unknown[] = [];
    let cursor = 0;
    for (const run of runs) {
        if (run.type === "insert") {
            for (let index = 0; index < run.items.length; index += 1) {
                result.push(run.items[index] as unknown);
            }
            continue;
        }

        for (let index = 0; index < run.items.length; index += 1) {
            if (cursor >= array.length) return undefined;

            const sourceItem = array[cursor] as unknown;
            const pair = { left: sourceItem, right: run.items[index] };
            const isMatch =
                (run.type === "remove" && Object.is(sourceItem, pair.right)) ||
                equals(pair);
            if (!isMatch) return undefined;

            if (run.type === "keep") {
                result.push(sourceItem);
            }
            cursor += 1;
        }
    }

    if (cursor !== array.length) return undefined;

    return result;
}
