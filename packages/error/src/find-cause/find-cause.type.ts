import type { ErrorConstructorType } from "../types/error-class.type.js";

/** A test of each cause. A type guard also gives the type of what is found. */
export type FindCauseMatchType<Match> =
    ((cause: unknown) => cause is Match) | ((cause: unknown) => boolean);

/** The arguments of `findCause`. */
export type FindCauseArgumentsType<
    Matcher = ErrorConstructorType | FindCauseMatchType<unknown>,
> = {
    /** The error whose chain is searched, itself included. */
    error: unknown;
    /**
     * An error class, which a cause matches with `instanceof`, or a function
     * that answers `true` for the cause to return.
     */
    match: Matcher;
};
