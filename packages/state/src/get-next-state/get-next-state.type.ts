import type {
    MachineEventType,
    StateNodeType,
} from "../types/state-machine.type.js";

/** A definition, where the machine is, and what happened. */
export type GetNextStateArgumentsType<
    State extends string,
    Context,
    Event extends MachineEventType,
> = {
    /** The state the machine is in. */
    state: NoInfer<State>;
    /** The data the machine has. */
    context: Context;
    /** The states and transitions, such as the definition of a machine. */
    definition: {
        /** Every state, by name. */
        states: Record<State, StateNodeType<NoInfer<State>, Context, Event>>;
        /** Not read here, so that a machine and this call can share it. */
        initialState?: NoInfer<State>;
        /** Not read here. */
        initialContext?: Context;
    };
    /** What happened. */
    event: NoInfer<Event>;
};
