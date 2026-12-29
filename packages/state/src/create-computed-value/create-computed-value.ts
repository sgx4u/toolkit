import {
    createChannel,
    getSourceChannel,
    getVersion,
    registerSource,
} from "../utils/channel.util.js";
import type { ReadableValueType } from "../types/observable.type.js";
import type {
    ComputedSourceType,
    CreateComputedValueArgumentsType,
} from "./create-computed-value.type.js";

/**
 * Creates a read-only value worked out from values, stores and state machines.
 *
 * `compute` runs when the value is first needed, and again only when a source
 * holds another value. A change of several sources in one `batchUpdates` is
 * computed and reported once, and a listener never sees a mix of old and new
 * sources. The sources are only listened to while something listens to this
 * value, so a value that nobody subscribes to needs no clean-up. A state
 * machine gives its state name. A change of its context alone is not seen, so
 * do not read the context in `compute`.
 *
 * @throws A `TypeError` when a source was not made by this package.
 * @throws From `get` and `subscribe`, what `compute` throws.
 * @throws From the call that changed a source, what a listener or `compute`
 * threw, when there is no `onError`; several errors come as one
 * `AggregateError`.
 * @throws An `Error` from the call that changed a source, when listeners
 * change a value 10,000 times in a row.
 * @example
 * const price = createObservableValue({ initialValue: 100 });
 * const cart = createStore({ initialState: { quantity: 2 } });
 * const total = createComputedValue({
 *     sources: [price, cart],
 *     compute: (amount, { quantity }) => amount * quantity,
 * });
 * total.get(); // 200
 * price.set(150);
 * total.get(); // 300
 * @see {@link createObservableValue} A value you set yourself.
 * @see {@link createSelector} A memoized function of one state.
 */
export function createComputedValue<
    const Sources extends readonly ComputedSourceType[],
    Value,
>({
    sources,
    compute,
    isEqual = Object.is,
    onError,
}: CreateComputedValueArgumentsType<Sources, Value>): ReadableValueType<Value> {
    const sourceChannels = sources.map((source) => getSourceChannel(source));
    let inputs: unknown[] | undefined;
    let result: Value;
    let checkedVersion = -1;
    const channel = createChannel<Value>({
        read: get,
        isEqual,
        onError,
        connect: () => {
            const stops = sourceChannels.map((source) =>
                source.watch(channel.mark),
            );

            return () => stops.forEach((stop) => stop());
        },
    });
    const computed: ReadableValueType<Value> = {
        get,
        subscribe: channel.subscribe,
        waitFor: channel.waitFor,
    };
    registerSource(computed, channel);

    return computed;

    /** Returns the value, computing it again when a source changed. */
    function get(): Value {
        const version = getVersion();
        if (version === checkedVersion) return result;
        const nextInputs = sources.map((source) => readSource(source));
        const isUnchanged = inputs?.every((input, index) =>
            Object.is(input, nextInputs[index]),
        );
        if (!isUnchanged) {
            const next = (compute as (...values: unknown[]) => Value)(
                ...nextInputs,
            );
            if (inputs === undefined || !isEqual(result, next)) result = next;
            inputs = nextInputs;
        }

        checkedVersion = version;

        return result;
    }
}

/** Reads the value of a source, the state name for a state machine. */
function readSource(source: ComputedSourceType): unknown {
    return "getState" in source ? source.getState() : source.get();
}
