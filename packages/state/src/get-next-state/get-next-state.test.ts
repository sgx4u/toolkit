import { describe, expect, it } from "vitest";
import { getNextState } from "./get-next-state.js";
import type { GetNextStateArgumentsType } from "./get-next-state.type.js";

/** The states, data and events of the test machine. */
type State = "idle" | "loading" | "failed";
type Context = { log: string[]; attempts: number };
type Event = { type: "start" } | { type: "fail"; reason: string };

/** Returns an action that writes `name` to the log. */
function note(name: string) {
    return ({ context }: { context: Context }): Context => ({
        ...context,
        log: [...context.log, name],
    });
}

const definition: GetNextStateArgumentsType<
    State,
    Context,
    Event
>["definition"] = {
    initialState: "idle",
    states: {
        idle: { onExit: note("exit idle"), on: { start: "loading" } },
        loading: {
            onEnter: note("enter loading"),
            onExit: note("exit loading"),
            on: {
                start: { action: note("still loading") },
                fail: [
                    {
                        target: "loading",
                        guard: ({ context }) => context.attempts < 1,
                        action: ({ context }) => ({
                            ...context,
                            attempts: context.attempts + 1,
                        }),
                    },
                    {
                        target: "failed",
                        guard: ({ event }) => event.reason !== "",
                        action: note("gave up"),
                    },
                ],
            },
        },
        failed: {},
    },
};

const context: Context = { log: [], attempts: 0 };

describe("getNextState", () => {
    it("runs exit, action and entry in that order", () => {
        const next = getNextState({
            definition,
            state: "idle",
            context,
            event: { type: "start" },
        });

        expect(next).toEqual({
            state: "loading",
            context: { log: ["exit idle", "enter loading"], attempts: 0 },
        });
        expect(context.log).toEqual([]);
    });

    it("takes the first transition whose guard passes", () => {
        const retried = getNextState({
            definition,
            state: "loading",
            context,
            event: { type: "fail", reason: "x" },
        });
        expect(retried.state).toBe("loading");
        expect(retried.context).toEqual({
            log: ["exit loading", "enter loading"],
            attempts: 1,
        });

        const failed = getNextState({
            definition,
            ...retried,
            event: { type: "fail", reason: "x" },
        });
        expect(failed.state).toBe("failed");
        expect(failed.context.log.slice(-2)).toEqual([
            "exit loading",
            "gave up",
        ]);
    });

    it("runs only the action of a transition without a target", () => {
        const next = getNextState({
            definition,
            state: "loading",
            context,
            event: { type: "start" },
        });

        expect(next.context.log).toEqual(["still loading"]);
        expect(next.state).toBe("loading");
    });

    it.each([
        ["failed", { type: "start" }],
        ["idle", { type: "fail", reason: "x" }],
        ["idle", { type: "toString" }],
        ["idle", { type: "__proto__" }],
    ] as const)("ignores an event %s does not handle", (state, event) => {
        const next = getNextState({
            definition,
            state,
            context,
            event: event as Event,
        });

        expect(next.state).toBe(state);
        expect(next.context).toBe(context);
    });

    it("refuses a guard that finds no answer", () => {
        // What a lookup gives without `noUncheckedIndexedAccess`.
        const allowed = { admin: true } as Record<string, boolean>;
        const open = (role: string) =>
            getNextState<
                "closed" | "open",
                undefined,
                { type: "open"; role: string }
            >({
                definition: {
                    states: {
                        closed: {
                            on: {
                                open: {
                                    target: "open",
                                    guard: ({ event }) => allowed[event.role]!,
                                },
                            },
                        },
                        open: {},
                    },
                },
                state: "closed",
                context: undefined,
                event: { type: "open", role },
            }).state;

        expect(open("guest")).toBe("closed");
        expect(open("admin")).toBe("open");
    });

    it("ignores an event every guard refuses", () => {
        const exhausted = { log: [], attempts: 1 };
        const next = getNextState({
            definition,
            state: "loading",
            context: exhausted,
            event: { type: "fail", reason: "" },
        });

        expect(next).toEqual({ state: "loading", context: exhausted });
    });
});
