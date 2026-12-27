import type { KeptWholeType } from "../types/kept-whole.type.js";

/** The arguments of `defaults` and `defaultsDeep`. */
export type DefaultsArgumentsType<
    Source extends object,
    Defaults extends object,
> = {
    /** The object whose own values win. */
    object: Source;
    /** The values used for keys that are missing or `undefined`. */
    defaults: Defaults;
};

/**
 * What `defaults` returns: the value of the object wins, and the type of the default is added only
 * where that value can be `undefined`.
 */
export type DefaultsResultType<Source, Defaults> = Omit<
    Source,
    keyof Defaults
> &
    Omit<Defaults, keyof Source> & {
        [Key in keyof Source & keyof Defaults]:
            | Exclude<Source[Key], undefined>
            | (undefined extends Source[Key] ? Defaults[Key] : never);
    };

/** What `defaultsDeep` returns: `DefaultsResultType` applied at every level. */
export type DefaultsDeepResultType<Source, Defaults> = Omit<
    Source,
    keyof Defaults
> &
    Omit<Defaults, keyof Source> & {
        [Key in keyof Source & keyof Defaults]: DefaultsDeepValueType<
            Source[Key],
            Defaults[Key]
        >;
    };

/**
 * One value of `DefaultsDeepResultType`: two plain objects are filled, anything else is kept. A value
 * that already has every key of its default keeps its type.
 */
export type DefaultsDeepValueType<
    Value,
    Fallback,
    Whole = Value,
> = Value extends undefined
    ? FilledDefaultType<NonNullable<Whole>, Fallback>
    : Value extends KeptWholeType | Fallback
      ? Value
      : Value extends object
        ? Fallback extends KeptWholeType
            ? Value
            : Fallback extends object
              ? DefaultsDeepResultType<Value, Fallback>
              : Value
        : Value;

/**
 * A default that takes the place of a missing object. The other named keys the object could have had
 * are listed as absent, so they can be read without a check for which of the two it is.
 */
type FilledDefaultType<Value, Fallback> = [Value] extends [KeptWholeType]
    ? Fallback
    : Fallback extends KeptWholeType | null | undefined
      ? Fallback
      : string extends keyof Value
        ? Fallback
        : [keyof Value] extends [keyof Fallback]
          ? Fallback
          : Fallback & {
                [Key in Exclude<keyof Value, keyof Fallback>]?: never;
            };
