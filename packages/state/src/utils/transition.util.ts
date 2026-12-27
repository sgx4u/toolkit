import type {
    MachineEventType,
    StateNodeType,
    TransitionType,
} from "../types/state-machine.type.js";

/**
 * Returns the first transition of `state` for the event whose guard passes.
 */
export function findTransition<
    State extends string,
    Context,
    Event extends MachineEventType,
>({
    definition,
    state,
    context,
    event,
}: {
    definition: {
        states: Record<State, StateNodeType<NoInfer<State>, Context, Event>>;
    };
    state: State;
    context: Context;
    event: Event;
}): TransitionType<State, Context, Event> | undefined {
    const transitions = getOwn(
        getOwn(definition.states, state)?.on,
        event.type,
    ) as
        | State
        | TransitionType<State, Context, Event>
        | TransitionType<State, Context, Event>[]
        | undefined;
    if (transitions === undefined) return undefined;
    if (typeof transitions === "string") return { target: transitions };

    return [transitions]
        .flat()
        .find(
            (transition) =>
                !transition.guard || transition.guard({ context, event }),
        );
}

/** Reads a property the object has itself, so that `"toString"` is no event. */
export function getOwn<Value extends object, Key extends keyof Value>(
    value: Value | undefined,
    key: Key,
): Value[Key] | undefined {
    return value && Object.hasOwn(value, key) ? value[key] : undefined;
}
