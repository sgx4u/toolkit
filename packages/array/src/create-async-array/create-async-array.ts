import type { ArrayConfigType } from "../types/config.type.js";
import type { AsyncArrayToolkitType } from "./create-async-array.type.js";
import { resolveArrayConfig } from "../utils/config.util.js";
import { everyAsync } from "../every-async/every-async.js";
import { filterAsync } from "../filter-async/filter-async.js";
import { findAsync } from "../find-async/find-async.js";
import { flatMapAsync } from "../flat-map-async/flat-map-async.js";
import { forEachAsync } from "../for-each-async/for-each-async.js";
import { mapAsync } from "../map-async/map-async.js";
import { mapAsyncSettled } from "../map-async-settled/map-async-settled.js";
import { reduceAsync } from "../reduce-async/reduce-async.js";
import { someAsync } from "../some-async/some-async.js";

/**
 * Returns a frozen set of async helpers with `config` bound in.
 *
 * Only `concurrency` changes call behavior. Other config fields are
 * validated and ignored. A per-call `concurrency` replaces the bound one.
 *
 * @throws {@link TypeError} When `config` is not an object, or a field has the wrong type.
 * @throws {@link RangeError} When `concurrency` is not a positive integer or `Infinity`.
 */
export function createAsyncArray(
    config?: ArrayConfigType,
): AsyncArrayToolkitType {
    const resolved = resolveArrayConfig(config, "createAsyncArray");
    const toolkit: AsyncArrayToolkitType = {
        everyAsync: bindConcurrency({
            implementation: everyAsync,
            concurrency: resolved.concurrency,
        }),
        filterAsync: bindConcurrency({
            implementation: filterAsync,
            concurrency: resolved.concurrency,
        }),
        findAsync: bindConcurrency({
            implementation: findAsync,
            concurrency: resolved.concurrency,
        }),
        flatMapAsync: bindConcurrency({
            implementation: flatMapAsync,
            concurrency: resolved.concurrency,
        }),
        forEachAsync: bindConcurrency({
            implementation: forEachAsync,
            concurrency: resolved.concurrency,
        }),
        mapAsync: bindConcurrency({
            implementation: mapAsync,
            concurrency: resolved.concurrency,
        }),
        mapAsyncSettled: bindConcurrency({
            implementation: mapAsyncSettled,
            concurrency: resolved.concurrency,
        }),
        reduceAsync,
        someAsync: bindConcurrency({
            implementation: someAsync,
            concurrency: resolved.concurrency,
        }),
    };

    return Object.freeze(toolkit);
}

/** Fills `concurrency` when the call omitted it. */
function bindConcurrency<FunctionType extends (input: never) => unknown>({
    implementation,
    concurrency,
}: {
    implementation: FunctionType;
    concurrency: number | undefined;
}): FunctionType {
    if (concurrency === undefined) return implementation;

    const call = implementation as unknown as (value: unknown) => unknown;
    return ((input: unknown) => {
        if (
            input !== null &&
            typeof input === "object" &&
            !Array.isArray(input)
        ) {
            // A child of the input, not a spread copy, so fields the input
            // inherits (a getter on a class, for example) are still read.
            const callArguments = Object.create(input) as Record<
                string,
                unknown
            >;
            if (callArguments.concurrency === undefined) {
                callArguments.concurrency = concurrency;
            }

            return call(callArguments);
        }

        return call(input);
    }) as unknown as FunctionType;
}
