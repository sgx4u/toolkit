import { describe, expect, it, vi } from "vitest";
import { batchUpdates } from "../batch-updates/batch-updates.js";
import { createComputedValue } from "../create-computed-value/create-computed-value.js";
import { createHistory } from "../create-history/create-history.js";
import { createObservableValue } from "../create-observable-value/create-observable-value.js";
import { createStateMachine } from "../create-state-machine/create-state-machine.js";
import { createStore } from "../create-store/create-store.js";
import {
    getSourceChannel,
    registerSource,
    createChannel,
} from "./channel.util.js";

/** One value holder of the package, holding a small number. */
type HolderType = {
    read: () => unknown;
    subscribe: (
        listener: (value: unknown, previousValue: unknown) => void,
    ) => () => void;
    waitForNumber: (expected: number) => Promise<unknown>;
    change: (next: number) => void;
    numberOf: (value: unknown) => number;
};

/** Makes each kind of value holder, starting at 1. */
const holders: Record<string, () => HolderType> = {
    createObservableValue: () => {
        const value = createObservableValue({ initialValue: 1 });

        return {
            read: value.get,
            subscribe: value.subscribe as HolderType["subscribe"],
            waitForNumber: (expected) =>
                value.waitFor((current) => current === expected),
            change: value.set,
            numberOf: (current) => current as number,
        };
    },
    createStore: () => {
        const store = createStore({ initialState: { count: 1 } });

        return {
            read: store.getState,
            subscribe: store.subscribe as HolderType["subscribe"],
            waitForNumber: (expected) =>
                store.waitFor(({ count }) => count === expected),
            change: (count) => store.setState({ count }),
            numberOf: (state) => (state as { count: number }).count,
        };
    },
    createHistory: () => {
        const history = createHistory({ initialValue: 1 });

        return {
            read: history.get,
            subscribe: history.subscribe as HolderType["subscribe"],
            waitForNumber: (expected) =>
                history.waitFor((current) => current === expected),
            change: (next) => {
                if (next === 0) history.undo();
                else if (next === 4) history.redo();
                else history.set(next);
            },
            numberOf: (current) => current as number,
        };
    },
    createComputedValue: () => {
        const source = createObservableValue({ initialValue: 1 });
        const computed = createComputedValue({
            sources: [source],
            compute: (current) => current,
        });

        return {
            read: computed.get,
            subscribe: computed.subscribe as HolderType["subscribe"],
            waitForNumber: (expected) =>
                computed.waitFor((current) => current === expected),
            change: source.set,
            numberOf: (current) => current as number,
        };
    },
    createStateMachine: () => {
        const machine = createStateMachine<
            "on",
            number,
            { type: "set"; next: number }
        >({
            initialState: "on",
            initialContext: 1,
            states: {
                on: { on: { set: { action: ({ event }) => event.next } } },
            },
        });

        return {
            read: machine.getContext,
            subscribe: (listener) =>
                machine.subscribe((snapshot, previous) =>
                    listener(snapshot.context, previous.context),
                ),
            waitForNumber: (expected) =>
                machine.waitFor(({ context }) => context === expected),
            change: (next) => machine.send({ type: "set", next }),
            numberOf: (context) => context as number,
        };
    },
};

describe("channel", () => {
    it("knows only the objects that were registered", () => {
        const source = {};
        const channel = createChannel({
            read: () => 1,
            isEqual: Object.is,
            onError: undefined,
        });
        registerSource(source, channel);

        expect(getSourceChannel(source)).toBe(channel);
        expect(() => getSourceChannel({})).toThrow(TypeError);
    });

    it.each(Object.keys(holders))(
        "%s tells a listener added during a pending change the final value",
        async (name) => {
            const holder = holders[name]!();
            holder.subscribe(() => undefined);
            const listener = vi.fn();
            let waited: Promise<unknown> | undefined;

            batchUpdates(() => {
                holder.change(2);
                holder.subscribe((value, previousValue) =>
                    listener(
                        holder.numberOf(value),
                        holder.numberOf(previousValue),
                    ),
                );
                waited = holder.waitForNumber(1);
                holder.change(1);
            });

            expect(listener.mock.calls).toEqual([[1, 2]]);
            await expect(waited).resolves.toBeDefined();
        },
    );

    it.each(Object.keys(holders))(
        "%s leaves every listener with the current value in any order of calls",
        (name) => {
            for (let seed = 1; seed <= 200; seed += 1) {
                runRandomCalls(holders[name]!(), createRandom(seed));
            }
        },
    );
});

/**
 * Sets, subscribes, unsubscribes and batches at random, also from inside
 * listeners, and checks what every listener last heard once all has settled.
 */
function runRandomCalls(
    holder: HolderType,
    random: (below: number) => number,
): void {
    const listening: { heard: unknown; stop: () => void }[] = [];
    let callsFromListeners = 20;

    for (let step = 0; step < 30; step += 1) {
        act(0);
        for (const { heard } of listening) expect(heard).toBe(holder.read());
    }

    /** Makes one random call. */
    function act(depth: number): void {
        const choice = random(depth < 2 ? 5 : 4);
        if (choice < 2) holder.change(random(5));
        else if (choice === 2) listen();
        else if (choice === 3) {
            listening.splice(random(listening.length), 1)[0]?.stop();
        } else {
            batchUpdates(() => {
                for (let call = random(5); call > 0; call -= 1) act(depth + 1);
            });
        }
    }

    /** Adds a listener that notes what it heard. */
    function listen(): void {
        const entry = { heard: holder.read(), stop: (): void => undefined };
        entry.stop = holder.subscribe((value, previousValue) => {
            expect(previousValue).toBe(entry.heard);
            expect(value).not.toBe(previousValue);
            entry.heard = value;
            if (callsFromListeners > 0 && random(4) === 0) {
                callsFromListeners -= 1;
                act(1);
            }
        });
        listening.push(entry);
    }
}

/** A repeatable random number below `below`, from a seed. */
function createRandom(seed: number): (below: number) => number {
    let state = seed;

    return (below) => {
        state = (state * 48_271) % 2_147_483_647;

        return state % Math.max(below, 1);
    };
}
