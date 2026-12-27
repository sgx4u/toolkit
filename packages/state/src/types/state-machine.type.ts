/**
 * An event of a state machine. To send other fields with it, declare them in a
 * union of your events and give that as the `Event` type argument.
 */
export type MachineEventType = {
    /** Names the event. */
    type: string;
};

/** The events of a union whose `type` can be `Type`. */
export type MachineEventOfType<
    Event extends MachineEventType,
    Type extends string,
> = Event extends MachineEventType
    ? Type extends Event["type"]
        ? Event
        : never
    : never;

/** What a guard or an action is given. */
export type TransitionContextType<Context, Event> = {
    /**
     * The context so far: a guard gets the one the machine has, and `onExit`,
     * the `action` and `onEnter` each get what the one before returned. It must
     * not be changed.
     */
    context: Context;
    /** The event that was sent. */
    event: Event;
};

/** Returns the next context, or nothing to keep the current one. */
export type MachineActionType<Context, Event> = (
    transition: TransitionContextType<Context, Event>,
) => Context | undefined | void;

/** One way out of a state for one event. */
export type TransitionType<State extends string, Context, Event> = {
    /**
     * The state to move to. Without it the machine stays, and `onExit` and
     * `onEnter` do not run.
     */
    target?: State;
    /** Allows the transition only when it returns `true`. */
    guard?: (transition: TransitionContextType<Context, Event>) => boolean;
    /** Runs between `onExit` of the old state and `onEnter` of the new one. */
    action?: MachineActionType<Context, Event>;
};

/** One state of a machine. */
export type StateNodeType<
    State extends string,
    Context,
    Event extends MachineEventType,
> = {
    /**
     * For each event type: the next state, a transition, or a list of
     * transitions of which the first whose guard passes is taken.
     */
    on?: {
        [Type in Event["type"]]?:
            | State
            | TransitionType<State, Context, MachineEventOfType<Event, Type>>
            | readonly TransitionType<
                  State,
                  Context,
                  MachineEventOfType<Event, Type>
              >[];
    };
    /** Runs when a transition with a `target` enters this state. */
    onEnter?: MachineActionType<Context, Event>;
    /** Runs when a transition with a `target` leaves this state. */
    onExit?: MachineActionType<Context, Event>;
};

/** The states and transitions of a machine. */
export type StateMachineDefinitionType<
    State extends string,
    Context,
    Event extends MachineEventType,
> = {
    /** The state a machine starts in. Its `onEnter` does not run at the start. */
    initialState: NoInfer<State>;
    /** Every state, by name. */
    states: Record<State, StateNodeType<NoInfer<State>, Context, Event>>;
} & (undefined extends Context
    ? {
          /** The data a machine starts with. */
          initialContext?: Context;
      }
    : {
          /** The data a machine starts with. */
          initialContext: Context;
      });

/** Where a machine is: its state and its data. */
export type MachineSnapshotType<State extends string, Context> = {
    state: State;
    context: Context;
};
