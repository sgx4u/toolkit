import type { JsonValue } from "../json-value/json-value.type.js";
import type { Simplify } from "../simplify/simplify.type.js";
import type {
    BinaryViewType,
    ClosedType,
    IsErrorType,
    IsOpaqueClassType,
} from "../types/built-in.type.js";
import type { HasExtraKeysType, IsOpenKeyType } from "../types/keys.type.js";

/**
 * The type a value has after `JSON.parse(JSON.stringify(value))`.
 *
 * A value with `toJSON`, such as a `Date`, gives what that method returns; the
 * method is applied once to each value, and an `undefined` it may return is not
 * seen. An array with keys of its own becomes a plain array. Functions,
 * symbols, `undefined` and `void` are left out of objects and become `null` in
 * arrays. A function there with a `toJSON` of its own is read the same way,
 * although `JSON.stringify` calls it. A property that may be one of them, or
 * that is `unknown`, is optional; an index signature only loses them from its
 * values. A `bigint` gives `never`, since `JSON.stringify` throws for it. `NaN`
 * and the infinities become `null`, which the type cannot see.
 *
 * Maps, sets, regular expressions, buffers, promises, the other built-ins of
 * the package README and a value typed exactly `Error` become empty objects. A
 * browser `Event` keeps only `isTrusted`. A typed array becomes an object of
 * numbers, although `JSON.stringify` throws for a filled `BigInt64Array` or
 * `BigUint64Array`.
 *
 * A getter of a class is typed as a property. A plain object with `name` and
 * `message` is data, and so is an error class with members of its own: its
 * `name` and `message` are typed although `JSON.stringify` leaves them out. It
 * goes down 20 levels; a deeper value is a `JsonValue`.
 *
 * @example
 * type Reply = Jsonify<{ at: Date; save(): void; note?: string }>;
 * // { at: string; note?: string }
 *
 * @see {@link JsonValue}
 */
export type Jsonify<Value> = Value extends unknown
    ? // Its own conditional, so that a declaration file keeps its name.
      JsonifyLevelType<Value, []>
    : never;

/** One level of `Jsonify`. `toJSON` is applied once, as `stringify` does. */
type JsonifyLevelType<Value, Depth extends 0[]> = 0 extends 1 & Value
    ? Value
    : Value extends { toJSON(...args: never[]): infer Result }
      ? JsonifyPlainType<Result, Depth>
      : JsonifyPlainType<Value, Depth>;

/** A value whose own `toJSON` is not applied. */
type JsonifyPlainType<Value, Depth extends 0[]> = 0 extends 1 & Value
    ? Value
    : Value extends string | number | boolean | null
      ? Value
      : Value extends DroppedType | bigint
        ? never
        : Depth["length"] extends 20
          ? JsonValue
          : IsErrorType<Value> extends true
            ? Record<string, never>
            : Value extends BinaryViewType & { length: number }
              ? { [key: string]: number }
              : Value extends ClosedType
                ? Record<string, never>
                : IsOpaqueClassType<Value> extends true
                  ? JsonifyClassType<Value>
                  : Value extends readonly unknown[]
                    ? HasExtraKeysType<Value> extends true
                        ? JsonifyItemType<Value[number], [...Depth, 0]>[]
                        : {
                              -readonly [Index in keyof Value]: JsonifyItemType<
                                  Value[Index],
                                  [...Depth, 0]
                              >;
                          }
                    : unknown extends Value
                      ? Value
                      : JsonifyObjectType<Value, Depth>;

/**
 * A built-in object keeps its data outside its own properties. A browser event
 * has one own property.
 */
type JsonifyClassType<Value> = "isTrusted" extends keyof Value
    ? { isTrusted?: boolean }
    : Record<string, never>;

/** An item of an array. What is left out of an object is `null` here. */
type JsonifyItemType<Value, Depth extends 0[]> = Value extends DroppedType
    ? null
    : JsonifyLevelType<Value, Depth>;

/** The properties of an object. One that may be left out becomes optional. */
type JsonifyObjectType<Value, Depth extends 0[]> = Simplify<
    {
        -readonly [
            Key in keyof Value as Key extends symbol
                ? never
                : IsKeptType<Key, Value[Key]> extends true
                  ? Key
                  : never
        ]: JsonifyLevelType<Exclude<Value[Key], DroppedType>, [...Depth, 0]>;
    } & {
        -readonly [
            Key in keyof Value as Key extends symbol
                ? never
                : IsKeptType<Key, Value[Key]> extends true
                  ? never
                  : [Exclude<Value[Key], DroppedType>] extends [never]
                    ? never
                    : Key
        ]?: JsonifyLevelType<Exclude<Value[Key], DroppedType>, [...Depth, 0]>;
    }
>;

/**
 * Whether the key stays as it is written: its value is never left out, or it is
 * an index signature, whose values JSON holds only when they are not left out.
 */
type IsKeptType<Key extends PropertyKey, Value> =
    IsOpenKeyType<Key> extends true
        ? true
        : unknown extends Value
          ? false
          : [Extract<Value, DroppedType>] extends [never]
            ? true
            : false;

/** What `JSON.stringify` leaves out. */
type DroppedType =
    | undefined
    | void // a `void` value is `undefined` when the code runs
    | symbol
    // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type -- a property typed `Function` is one too
    | Function;
