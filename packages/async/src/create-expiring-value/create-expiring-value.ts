import {
    assertWait,
    assertNumber,
    assertPositive,
} from "../utils/assert.util.js";
import { createInFlight } from "../utils/in-flight.util.js";
import { report } from "../utils/report.util.js";
import type {
    CreateExpiringValueArgumentsType,
    ExpiringValueType,
} from "./create-expiring-value.type.js";

/** The loaded value and the time it stops lasting. */
type HeldType<Value> = { value: Value; expiresAt: number };

/**
 * Keeps one loaded value, such as an access token, and loads it again shortly
 * before it expires.
 *
 * Nothing loads until the first `get`, and there is no timer. Calls that need a
 * load share one. From `renewBefore` milliseconds before the end, callers wait
 * for the fresh value; if that load fails and the old value still lasts, they
 * get the old one and `onError` is told. Once the old value has expired, `get`
 * rejects with the error of the load, and the next call tries again.
 *
 * @throws {@link RangeError} When `timeToLive` is not above 0, or `renewBefore` is negative or not below a `timeToLive` given as a number. `get` rejects with one when the `timeToLive` function returns `NaN`, or returns the old value when that was a renewal and it still lasts.
 * @throws As a rejection of `get`, the error of `load` when no value lasts.
 * @example
 * const token = createExpiringValue({
 *     load: async () => ({ accessToken: "abc", expiresIn: 3600 }),
 *     timeToLive: ({ expiresIn }) => expiresIn * 1000,
 *     renewBefore: 60_000,
 * });
 * (await token.get()).accessToken // "abc"
 * @see {@link memoizeAsync} Keeps a result for each input.
 */
export function createExpiringValue<Value>({
    load,
    timeToLive,
    renewBefore = 0,
    onError,
    now = Date.now,
}: CreateExpiringValueArgumentsType<Value>): ExpiringValueType<Value> {
    const functionName = "createExpiringValue";
    assertWait({
        functionName,
        name: "renewBefore",
        value: renewBefore,
    });
    if (typeof timeToLive === "number") {
        assertPositive({ functionName, name: "timeToLive", value: timeToLive });
        if (renewBefore >= timeToLive) {
            throw new RangeError(
                `${functionName}: renewBefore must be below timeToLive, received ${renewBefore}`,
            );
        }
    }

    const calls = createInFlight<HeldType<Value>>();
    let held: HeldType<Value> | undefined;

    /** Loads the value and works out when it stops lasting. */
    async function loadValue(): Promise<HeldType<Value>> {
        const startedAt = now();
        const old = held;
        try {
            const value = await load();
            const lifetime =
                typeof timeToLive === "function"
                    ? timeToLive(value)
                    : timeToLive;
            assertNumber({
                functionName,
                name: "timeToLive",
                value: lifetime,
            });
            return { value, expiresAt: startedAt + lifetime };
        } catch (error) {
            // After `clear` the callers get this error, so it is not reported.
            if (old && old === held && now() < old.expiresAt) {
                report(onError, { error });
            }

            throw error;
        }
    }

    return {
        async get() {
            const current = held;
            if (current && now() < current.expiresAt - renewBefore) {
                return current.value;
            }

            try {
                const loaded = await calls.run({
                    key: undefined,
                    load: loadValue,
                    keep: (result) => {
                        held = result;
                    },
                });
                return loaded.value;
            } catch (error) {
                const canUseOld =
                    current !== undefined &&
                    current === held &&
                    now() < current.expiresAt;
                if (!canUseOld) throw error;

                return current.value;
            }
        },
        clear() {
            held = undefined;
            calls.clear();
        },
    };
}
