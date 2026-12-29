import { getNextState } from "../get-next-state/get-next-state.js";
import { createCell } from "../utils/cell.util.js";
import { registerSource } from "../utils/channel.util.js";
import { findTransition } from "../utils/transition.util.js";
import type {
    MachineEventType,
    MachineSnapshotType,
    StateMachineDefinitionType,
} from "../types/state-machine.type.js";
import type {
    CreateStateMachineArgumentsType,
    StateMachineType,
} from "./create-state-machine.type.js";

/**
 * Creates a flat state machine that moves only along declared transitions.
 *
 * `send` follows the order of `getNextState`: the first transition whose guard
 * passes, then `onExit`, `action` and `onEnter`. An event the current state
 * does not handle is ignored. When a guard or an action throws, the machine
 * stays where it was. Guards and actions only work out the next context; do
 * other work, such as a request, in a listener, which may call `send`. No
 * method needs a `this`. A machine can be a source of `createComputedValue`,
 * which reads its state name; a change of the context alone is not seen there.
 * An action that returns `undefined` keeps the context, so use `null` for a
 * context that can be emptied.
 *
 * @throws What a guard or an action threw, from `send` or `can`.
 * @throws An `Error` from `send` inside a guard, an action, `onEnter` or
 * `onExit`, also when `can` runs the guard.
 * @throws What a listener threw, from `send`, when there is no `onError`;
 * several errors come as one `AggregateError`.
 * @throws An `Error` when listeners change the machine 10,000 times in a row.
 * @example
 * const request = createStateMachine({
 *     initialState: "idle",
 *     initialContext: { attempts: 0 },
 *     states: {
 *         idle: {
 *             on: {
 *                 start: {
 *                     target: "loading",
 *                     action: ({ context }) => ({ attempts: context.attempts + 1 }),
 *                 },
 *             },
 *         },
 *         loading: { on: { done: "idle" } },
 *     },
 * });
 * request.send({ type: "start" });
 * request.getState(); // "loading"
 * request.getContext(); // { attempts: 1 }
 * request.can({ type: "start" }); // false
 * @see {@link getNextState} The same step as a pure function.
 */
export function createStateMachine<
    State extends string,
    Context = undefined,
    Event extends MachineEventType = MachineEventType,
>({
    onError,
    ...rest
}: CreateStateMachineArgumentsType<State, Context, Event>): StateMachineType<
    State,
    Context,
    Event
> {
    // The type of `rest` keeps the condition on `initialContext`.
    const definition = rest as StateMachineDefinitionType<
        State,
        Context,
        Event
    >;
    const cell = createCell<MachineSnapshotType<State, Context>>({
        initialValue: {
            state: definition.initialState,
            context: definition.initialContext as Context,
        },
        isEqual: (snapshot, next) =>
            snapshot.state === next.state &&
            Object.is(snapshot.context, next.context),
        onError,
    });
    let isStepping = false;

    const machine: StateMachineType<State, Context, Event> = {
        send: (event) => {
            if (isStepping) {
                throw new Error(
                    "createStateMachine: send cannot be called from a guard or an action",
                );
            }

            cell.write(
                runStep(() =>
                    getNextState({ definition, ...cell.get(), event }),
                ),
            );
        },
        getState: () => cell.get().state,
        getContext: () => cell.get().context,
        can: (event) =>
            runStep(() =>
                findTransition({ definition, ...cell.get(), event }),
            ) !== undefined,
        matches: (...states) => states.includes(cell.get().state),
        subscribe: cell.subscribe,
        waitFor: cell.waitFor,
    };
    registerSource(machine, cell.channel);

    return machine;

    /** Runs guards and actions, which must not call `send`. */
    function runStep<Result>(run: () => Result): Result {
        // A guard may call `can`, so the outer step goes on afterwards.
        const wasStepping = isStepping;
        isStepping = true;
        try {
            return run();
        } finally {
            isStepping = wasStepping;
        }
    }
}
