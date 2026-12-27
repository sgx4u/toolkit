import { describe, expectTypeOf, it } from "vitest";
import type * as T from "./index.js";

/**
 * Every exported type, given a type parameter. A generic helper that fails to
 * compile fails the type check; each one is also used once.
 */

type ObjectHelpers<Shape extends { id: string }> = [
    T.Simplify<Shape>,
    T.Merge<Shape, Shape>,
    T.Writable<Shape>,
    T.PickByValue<Shape, string>,
    T.OmitByValue<Shape, number>,
    T.KeysOfType<Shape, string>,
    T.ValueOf<Shape>,
    T.Entries<Shape>,
    T.DeepPartial<Shape>,
    T.DeepReadonly<Shape>,
    T.ExclusiveUnion<Shape>,
    T.PathOf<Shape>,
    T.PathValue<Shape, "id">,
    T.Jsonify<Shape>,
    T.CamelCaseKeys<Shape>,
    T.SnakeCaseKeys<Shape>,
];

/** A key the constraint declares. */
type NamedKeyHelpers<Shape extends { id: string }> = [
    T.PartialBy<Shape, "id">,
    T.RequiredBy<Shape, "id">,
    T.NonNullableBy<Shape, "id">,
    T.StrictOmit<Shape, "id">,
    T.DistributiveOmit<Shape, "id">,
    T.DistributivePick<Shape, "id">,
    T.RequireAtLeastOne<Shape, "id">,
    T.RequireExactlyOne<Shape, "id">,
    T.RequireAllOrNone<Shape, "id">,
    T.RequireAtLeastOne<Shape>,
    T.RequireExactlyOne<Shape>,
];

/** A key that is a type parameter too. */
type KeyParameterHelpers<Shape, Keys extends keyof Shape> = [
    T.PartialBy<Shape, Keys>,
    T.RequiredBy<Shape, Keys>,
    T.NonNullableBy<Shape, Keys>,
    T.StrictOmit<Shape, Keys>,
    T.DistributiveOmit<Shape, Keys>,
    T.DistributivePick<Shape, Keys>,
    T.RequireAtLeastOne<Shape, Keys>,
    T.RequireExactlyOne<Shape, Keys>,
    T.RequireAllOrNone<Shape, Keys>,
];

type PathHelper<Shape, Path extends T.PathOf<Shape>> = T.PathValue<Shape, Path>;

type TextHelpers<Text extends string> = [
    T.CamelCase<Text>,
    T.PascalCase<Text>,
    T.SnakeCase<Text>,
    T.KebabCase<Text>,
    T.PascalCase<T.CamelCase<Text>>,
    T.Brand<string, Text>,
    T.LiteralUnion<Text>,
];

type ValueHelpers<Value, Length extends number> = [
    T.Awaitable<Value>,
    T.Brand<Value, "Tag">,
    T.Constructor<Value>,
    T.IsAny<Value>,
    T.IsEqual<Value, 1>,
    T.IsNever<Value>,
    T.UnionToIntersection<Value>,
    T.NonEmptyArray<Value>,
    T.TupleOf<Value, Length>,
    T.Last<T.TupleOf<Value, Length>>,
    T.Jsonify<Value>,
];

type JsonHelpers<Value extends T.JsonValue, Body extends T.JsonObject> = [
    T.Jsonify<Value>,
    T.Jsonify<Body>,
];

describe("a type parameter", () => {
    type Row = { id: string; name?: string };

    it("goes into the object types", () => {
        expectTypeOf<ObjectHelpers<Row>[0]>().toEqualTypeOf<Row>();
        expectTypeOf<NamedKeyHelpers<Row>[0]>().toEqualTypeOf<{
            id?: string;
            name?: string;
        }>();
        expectTypeOf<KeyParameterHelpers<Row, "name">[1]>().toEqualTypeOf<{
            id: string;
            name: string;
        }>();
        expectTypeOf<PathHelper<Row, "id">>().toEqualTypeOf<string>();
    });

    it("goes into the other types", () => {
        expectTypeOf<TextHelpers<"user_id">[0]>().toEqualTypeOf<"userId">();
        expectTypeOf<ValueHelpers<1, 2>[9]>().toEqualTypeOf<1>();
        expectTypeOf<JsonHelpers<1, { a: 1 }>[1]>().toEqualTypeOf<{ a: 1 }>();
    });

    it("still rejects a key the type does not have", () => {
        // @ts-expect-error "nam" is not a key
        expectTypeOf<T.PartialBy<Row, "nam">>().toBeObject();
        // @ts-expect-error "nam" is not a key
        expectTypeOf<T.RequiredBy<Row, "nam">>().toBeObject();
        // @ts-expect-error "nam" is not a key
        expectTypeOf<T.NonNullableBy<Row, "nam">>().toBeObject();
        // @ts-expect-error "nam" is not a key
        expectTypeOf<T.StrictOmit<Row, "nam">>().toBeObject();
        // @ts-expect-error "nam" is not a key
        expectTypeOf<T.DistributivePick<Row, "nam">>().toBeObject();
        // @ts-expect-error "nam" is not a key
        expectTypeOf<T.RequireAtLeastOne<Row, "nam">>().toBeObject();
        // @ts-expect-error "nam" is not a key
        expectTypeOf<T.RequireExactlyOne<Row, "nam">>().toBeObject();
        // @ts-expect-error "nam" is not a key
        expectTypeOf<T.RequireAllOrNone<Row, "nam">>().toBeObject();
    });
});
