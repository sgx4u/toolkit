import type { IsBuiltInType } from "./built-in.type.js";

/** Every key of every member of a union. */
export type KeysOfUnionType<Union> = Union extends unknown
    ? keyof Union
    : never;

/**
 * Whether a key names no single property: it is `string`, `number`, `symbol` or
 * a template such as `x_${string}`.
 */
export type IsOpenKeyType<Key extends PropertyKey> =
    Record<never, never> extends Record<Key, 1> ? true : false;

/** The keys a type names, without its index signatures. */
export type KnownKeysType<Shape> = keyof {
    [Key in keyof Shape as IsOpenKeyType<Key> extends true ? never : Key]: 0;
};

/**
 * Whether an array type has keys an array does not, such as the tag of a
 * `Brand` or the `index` of a `RegExpMatchArray`. A mapped type reads it as an
 * object.
 */
export type HasExtraKeysType<List extends readonly unknown[]> = [
    Exclude<keyof List, keyof unknown[] | `${number}`>,
] extends [never]
    ? false
    : true;

/** The object without the keys. Modifiers and index signatures stay. */
export type ExceptType<Shape, Keys extends PropertyKey> = {
    [Key in keyof Shape as Key extends Keys ? never : Key]: Shape[Key];
};

/** The named keys an object may be created without. */
export type OptionalKeyType<Shape> = {
    [Key in KnownKeysType<Shape>]-?: Record<never, never> extends Pick<
        Shape,
        Key
    >
        ? Key
        : never;
}[KnownKeysType<Shape>];

/**
 * The keys of one member of a union that a rule about several keys works on:
 * the named keys the member has, or without names its optional keys, or every
 * declared key when none is optional. Without names, primitives, arrays and
 * built-ins have no such keys.
 */
export type RuleKeysType<Member, Keys extends PropertyKey> = [Keys] extends [
    never,
]
    ? IsBuiltInType<Member> extends true
        ? never
        : Member extends readonly unknown[]
          ? never
          : [OptionalKeyType<Member>] extends [never]
            ? KnownKeysType<Member>
            : OptionalKeyType<Member>
    : Extract<Keys, keyof Member>;
