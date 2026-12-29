import { describe, expectTypeOf, it } from "vitest";
import type * as T from "./index.js";

/**
 * Every exported type, used on a value inside a generic function: a property
 * is read and the value is assigned. A conditional type stays unresolved there,
 * so TypeScript sees only its constraint.
 */

type Row = { id?: string; name?: string | null; size: number };

function objects<V extends Row>(
    value: V,
    simplified: T.Simplify<V>,
    merged: T.Merge<V, { extra: boolean }>,
    writable: T.Writable<V>,
    picked: T.PickByValue<V, number>,
    omitted: T.OmitByValue<V, number>,
    keys: T.KeysOfType<V, number>,
    item: T.ValueOf<V>,
    entries: T.Entries<V>,
    partial: T.DeepPartial<V>,
    readonly: T.DeepReadonly<V>,
    exclusive: T.ExclusiveUnion<V>,
    path: T.PathOf<V>,
    read: T.PathValue<V, "size">,
): unknown {
    return [
        value,
        simplified,
        merged,
        writable,
        picked,
        omitted,
        keys,
        item,
        entries,
        partial,
        readonly,
        exclusive,
        path,
        read,
    ];
}

function reads<V extends Row>(
    simplified: T.Simplify<V>,
    merged: T.Merge<V, { extra: boolean }>,
    writable: T.Writable<V>,
    partial: T.DeepPartial<V>,
    readonly: T.DeepReadonly<V>,
    exclusive: T.ExclusiveUnion<V>,
): void {
    const simplifiedSize: number = simplified.size;
    const mergedSize: number = merged.size;
    const mergedExtra: boolean = merged.extra;
    const writableSize: number = writable.size;
    const partialSize: number | undefined = partial.size;
    const readonlySize: number = readonly.size;
    const exclusiveSize: number = exclusive.size;
    void [simplifiedSize, mergedSize, mergedExtra, writableSize];
    void [partialSize, readonlySize, exclusiveSize];
}

function namedKeys<V extends Row>(
    partial: T.PartialBy<V, "size">,
    required: T.RequiredBy<V, "id">,
    present: T.NonNullableBy<V, "name">,
    strict: T.StrictOmit<V, "id">,
    omitted: T.DistributiveOmit<V, "id">,
    picked: T.DistributivePick<V, "size">,
    atLeast: T.RequireAtLeastOne<V, "id">,
    exactly: T.RequireExactlyOne<V, "id">,
    allOrNone: T.RequireAllOrNone<V, "id">,
): void {
    const partialSize: number | undefined = partial.size;
    const id: string = required.id;
    const name: string = present.name;
    const strictSize: number = strict.size;
    const omittedSize: number = omitted.size;
    const pickedSize: number = picked.size;
    const atLeastId: string = atLeast.id;
    const exactlyId: string = exactly.id;
    const allId: string | undefined = allOrNone.id;
    void [partialSize, id, name, strictSize, omittedSize, pickedSize];
    void [atLeastId, exactlyId, allId];
}

function keyRules<V extends Row>(
    atLeast: T.RequireAtLeastOne<V>,
    exactly: T.RequireExactlyOne<V>,
    both: T.RequireAtLeastOne<V, "id" | "name">,
    one: T.RequireExactlyOne<V, "id" | "name">,
    group: T.RequireAllOrNone<V, "id" | "name">,
): number[] {
    const sizes: number[] = [
        atLeast.size,
        exactly.size,
        both.size,
        one.size,
        group.size,
    ];

    return sizes;
}

function otherValues<V extends string>(
    brand: T.Brand<V, "Tag">,
    literal: T.LiteralUnion<"a", string>,
    camel: T.CamelCase<V>,
    pascal: T.PascalCase<V>,
    snake: T.SnakeCase<V>,
    kebab: T.KebabCase<V>,
): string[] {
    const texts: string[] = [brand, literal, camel, pascal, snake, kebab];

    return texts;
}

function containers<V extends { a: number }>(
    both: T.UnionToIntersection<V>,
    json: T.JsonValue,
    body: T.JsonObject,
    plain: T.Jsonify<V>,
    list: T.NonEmptyArray<V>,
    pair: T.TupleOf<V, 2>,
    last: T.Last<[V]>,
    later: T.Awaitable<V>,
    build: T.Constructor<V>,
    camel: T.CamelCaseKeys<V>,
    snake: T.SnakeCaseKeys<V>,
    equal: T.IsEqual<V, 1>,
    any: T.IsAny<V>,
    never: T.IsNever<V>,
): void {
    const first: number = list[0].a;
    // @ts-expect-error TypeScript cannot read an intersection of a type parameter
    const intersected: number = both.a;
    const second: number = pair[1].a;
    const final: number = last.a;
    const built: number = new build().a;
    const flags: boolean[] = [equal, any, never];
    const items: T.JsonValue[] = [json, body];
    void Promise.resolve(later).then((done) => done.a satisfies number);
    void [plain, camel, snake, first, second, final, built, intersected];
    void [flags, items];
}

function mapped<V extends { id: string; size: number }>(
    picked: T.PickByValue<V, number>,
    omitted: T.OmitByValue<V, string>,
    keys: T.KeysOfType<V, number>,
    item: T.ValueOf<V>,
    entries: T.Entries<V>,
    plain: T.Jsonify<V>,
    camel: T.CamelCaseKeys<V>,
    snake: T.SnakeCaseKeys<V>,
    path: T.PathOf<V>,
    read: T.PathValue<V, "size">,
): void {
    const pickedSize: number = picked.size;
    const omittedSize: number = omitted.size;
    const key: PropertyKey = keys;
    const first: unknown = entries[0]?.[1];
    const plainSize: number = plain.size;
    const camelSize: number = camel.size;
    const snakeSize: number = snake.size;
    const text: string = path;
    const size: number = read;
    const itemValue: unknown = item;
    void [pickedSize, omittedSize, key, itemValue, first, plainSize];
    void [camelSize, snakeSize, text, size];
}

/** The keys `KeysOfType` finds read the object they come from. */
function readsByKey<Shape, Key extends T.KeysOfType<Shape, string>>(
    value: Shape,
    keys: T.KeysOfType<Shape, string>,
    key: Key,
): [unknown, Shape[Key]] {
    return [value[keys], value[key]];
}

describe("a value inside a generic function", () => {
    it("is read and assigned for every type", () => {
        expectTypeOf(objects).toBeFunction();
        expectTypeOf(reads).toBeFunction();
        expectTypeOf(namedKeys).toBeFunction();
        expectTypeOf(keyRules).toBeFunction();
        expectTypeOf(otherValues).toBeFunction();
        expectTypeOf(containers).toBeFunction();
        expectTypeOf(mapped).toBeFunction();
        expectTypeOf(readsByKey).toBeFunction();
    });
});
