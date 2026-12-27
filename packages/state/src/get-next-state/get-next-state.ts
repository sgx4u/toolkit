import { findTransition } from "../utils/transition.util.js";
import type {
    MachineActionType,
    MachineEventType,
    MachineSnapshotType,
} from "../types/state-machine.type.js";
import type { GetNextStateArgumentsType } from "./get-next-state.type.js";

/**
 * Returns the state and context after an event, without running a machine.
 *
 * The first transition of the state for the event whose guard passes is taken.
 * Then `onExit` of the old state, the `action` of the transition and `onEnter`
 * of the new state run in that order, each with the context the one before
 * returned. A `target` equal to the current state leaves and enters it again.
 * A transition without a `target` runs only its `action`. An event that the
 * state does not handle, or that every guard refuses, gives the same state and
 * context. Nothing is changed in place, so a `useReducer` or a server can use
 * it.
 *
 * @throws What a guard, an action, `onExit` or `onEnter` throws.
 * @example
 * const definition = {
 *     initialState: "off",
 *     initialContext: 0,
 *     states: {
 *         off: { on: { flip: "on" } },
 *         on: { on: { flip: "off" } },
 *     },
 * } as const;
 * getNextState({ definition, state: "off", context: 0, event: { type: "flip" } });
 * // { state: "on", context: 0 }
 * @see {@link createStateMachine} A machine that holds its state.
 */
export function getNextState<
    State extends string,
    Context,
    Event extends MachineEventType,
>({
    definition,
    state,
    context,
    event,
}: GetNextStateArgumentsType<State, Context, Event>): MachineSnapshotType<
    State,
    Context
> {
    const transition = findTransition({ definition, state, context, event });
    if (transition === undefined) return { state, context };

    const { target, action } = transition;
    const actions: (MachineActionType<Context, Event> | undefined)[] =
        target === undefined
            ? [action]
            : [
                  definition.states[state].onExit,
                  action,
                  definition.states[target].onEnter,
              ];
    let nextContext = context;
    for (const run of actions) {
        const result = run?.({ context: nextContext, event });
        if (result !== undefined) nextContext = result as Context;
    }

    return { state: target ?? state, context: nextContext };
}
