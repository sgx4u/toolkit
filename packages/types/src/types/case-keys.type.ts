import type { IsBuiltInType } from "./built-in.type.js";
import type { HasExtraKeysType } from "./keys.type.js";
import type { CaseType, ToCaseType } from "./words.type.js";

/** Converts the keys at every level, down to 20 levels. */
export type CaseKeysType<
    Value,
    Case extends CaseType,
    Depth extends 0[] = [],
> = 0 extends 1 & Value
    ? Value
    : Value extends unknown
      ? CaseKeysMemberType<Value, Case, Depth>
      : never;

/** Converts one member of a union. */
type CaseKeysMemberType<
    Value,
    Case extends CaseType,
    Depth extends 0[],
> = Depth["length"] extends 20
    ? Value
    : IsBuiltInType<Value> extends true
      ? Value
      : Value extends readonly unknown[]
        ? HasExtraKeysType<Value> extends true
            ? CaseKeysListType<Value, Case, [...Depth, 0]>
            : {
                  [Index in keyof Value]: CaseKeysType<
                      Value[Index],
                      Case,
                      [...Depth, 0]
                  >;
              }
        : Value extends object
          ? {
                [
                    Key in keyof Value as Key extends "__brand"
                        ? Key
                        : Key extends string
                          ? ToCaseType<Key, Case>
                          : Key extends number
                            ? Key
                            : never
                ]: Key extends "__brand"
                    ? Value[Key]
                    : CaseKeysType<Value[Key], Case, [...Depth, 0]>;
            }
          : Value;

/** An array with keys of its own, as a plain array. It stays read-only. */
type CaseKeysListType<
    List extends readonly unknown[],
    Case extends CaseType,
    Depth extends 0[],
> = List extends unknown[]
    ? CaseKeysType<List[number], Case, Depth>[]
    : readonly CaseKeysType<List[number], Case, Depth>[];
