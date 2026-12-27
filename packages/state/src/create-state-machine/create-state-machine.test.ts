import { describe, expect, it, vi } from "vitest";
import type { StateMachineDefinitionType } from "../types/state-machine.type.js";
import { getNextState } from "../get-next-state/get-next-state.js";
import { createStateMachine } from "./create-state-machine.js";

/** The events of the test machine. */
type Event = { type: "start" } | { type: "done"; size: number };

/** A machine that loads and counts. */
function createLoader(onError?: (error: unknown) => void) {
    return createStateMachine<"idle" | "loading", { total: number }, Event>({
        initialState: "idle",
        initialContext: { total: 0 },
        states: {
            idle: { on: { start: "loading" } },
            loading: {
                on: {
                    done: {
                        target: "idle",
                        guard: ({ event }) => event.size > 0,
                        action: ({ context, event }) => ({
                            total: context.total + event.size,
                        }),
                    },
                },
            },
        },
        ...(onError && { onError }),
    });
}

describe("createStateMachine", () => {
    it("keeps the context for undefined and empties it with null", () => {
        const session = createStateMachine<"in" | "out", string | null>({
            initialState: "in",
            initialContext: "ada",
            states: {
                in: {
                    on: {
                        leave: { target: "out", action: () => undefined },
                        logout: { target: "out", action: () => null },
                    },
                },
                out: { on: { back: "in" } },
            },
        });

        session.send({ type: "leave" });
        expect(session.getContext()).toBe("ada");
        session.send({ type: "back" });
        session.send({ type: "logout" });
        expect(session.getContext()).toBeNull();
    });

    it("moves along the declared transitions and ignores other events", () => {
        const { send, getState, getContext, can, matches, subscribe } =
            createLoader();
        const listener = vi.fn();
        subscribe(listener);
        const context = getContext();

        send({ type: "done", size: 3 });
        expect(getState()).toBe("idle");
        expect(can({ type: "start" })).toBe(true);
        expect(can({ type: "done", size: 3 })).toBe(false);
        send({ type: "start" });
        expect(matches("loading")).toBe(true);
        expect(matches("idle")).toBe(false);
        expect(matches("idle", "loading")).toBe(true);
        expect(getContext()).toBe(context);
        expect(can({ type: "done", size: 0 })).toBe(false);
        send({ type: "done", size: 3 });

        expect(getContext()).toEqual({ total: 3 });
        expect(listener.mock.calls).toEqual([
            [
                { state: "loading", context },
                { state: "idle", context },
            ],
            [
                { state: "idle", context: { total: 3 } },
                { state: "loading", context },
            ],
        ]);
    });

    it("lets a listener send the next event", () => {
        const machine = createLoader();
        const states: string[] = [];
        machine.subscribe(({ state }) => {
            states.push(state);
            if (state === "loading") machine.send({ type: "done", size: 1 });
        });
        machine.subscribe(({ state }) => states.push(`second ${state}`));

        machine.send({ type: "start" });

        expect(states).toEqual([
            "loading",
            "second loading",
            "idle",
            "second idle",
        ]);
    });

    it("stays where it was when an action throws or sends", () => {
        const machine = createStateMachine({
            initialState: "a",
            states: {
                a: {
                    on: {
                        go: {
                            target: "b",
                            action: () => {
                                machine.send({ type: "go" });
                            },
                        },
                    },
                },
                b: {},
            },
        });

        expect(() => machine.send({ type: "go" })).toThrow(
            "cannot be called from a guard or an action",
        );
        expect(machine.getState()).toBe("a");
        expect(machine.getContext()).toBeUndefined();
        expect(() => machine.send({ type: "go" })).toThrow("cannot be called");
    });

    it("waits for a state", async () => {
        const machine = createLoader();
        const loading = machine.waitFor(({ state }) => state === "loading");

        machine.send({ type: "start" });

        await expect(loading).resolves.toMatchObject({ state: "loading" });
    });

    it("gives what a listener throws to onError", () => {
        const onError = vi.fn();
        const machine = createLoader(onError);
        machine.subscribe(() => {
            throw new Error("bad");
        });

        machine.send({ type: "start" });

        expect(onError).toHaveBeenCalledTimes(1);
    });

    it("refuses send inside a guard that can runs", () => {
        const machine = createStateMachine({
            initialState: "idle",
            states: {
                idle: {
                    on: {
                        start: {
                            target: "busy",
                            guard: () => {
                                machine.send({ type: "skip" });

                                return true;
                            },
                        },
                        skip: "busy",
                    },
                },
                busy: {},
            },
        });

        expect(() => machine.can({ type: "start" })).toThrow("send cannot");
        expect(machine.getState()).toBe("idle");
        machine.send({ type: "skip" });
        expect(machine.getState()).toBe("busy");
    });

    it("still refuses send in a guard that called can", () => {
        const machine = createStateMachine({
            initialState: "idle",
            states: {
                idle: {
                    on: {
                        start: {
                            target: "busy",
                            guard: () => {
                                if (machine.can({ type: "skip" })) {
                                    machine.send({ type: "skip" });
                                }

                                return true;
                            },
                        },
                        skip: "busy",
                    },
                },
                busy: {},
            },
        });

        expect(() => machine.send({ type: "start" })).toThrow("send cannot");
        expect(machine.getState()).toBe("idle");
    });

    it("asks for initialContext when the context type needs one", () => {
        const states = { idle: {} };

        // @ts-expect-error -- initialContext is required with this context
        createStateMachine<"idle", { count: number }>({
            initialState: "idle",
            states,
        });
        createStateMachine<"idle", { count: number } | undefined>({
            initialState: "idle",
            states,
        });
        const machine = createStateMachine({ initialState: "idle", states });

        expect(machine.getContext()).toBeUndefined();
    });

    it("takes a typed definition that getNextState takes too", () => {
        const definition: StateMachineDefinitionType<
            "idle",
            { count: number },
            { type: "add" }
        > = {
            initialState: "idle",
            initialContext: { count: 0 },
            states: {
                idle: {
                    on: {
                        add: {
                            action: ({ context }) => ({
                                count: context.count + 1,
                            }),
                        },
                    },
                },
            },
        };
        const machine = createStateMachine(definition);
        machine.send({ type: "add" });
        expect(machine.getContext()).toEqual(
            getNextState({
                definition,
                state: "idle",
                context: { count: 0 },
                event: { type: "add" },
            }).context,
        );
    });
});
