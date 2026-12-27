import { describe, expectTypeOf, it } from "vitest";
import type * as T from "./index.js";

/** Every exported type, given a union. */

type Row = { id: number; email?: string };
type Maybe = Row | null | undefined;

describe("a union with null and undefined", () => {
    it("keeps them in the types that reshape an object", () => {
        type Kept<Member> = Member | null | undefined;
        expectTypeOf<T.Simplify<Maybe>>().toEqualTypeOf<Maybe>();
        expectTypeOf<T.Writable<Maybe>>().toEqualTypeOf<Maybe>();
        expectTypeOf<T.PartialBy<Maybe, "id">>().toEqualTypeOf<
            Kept<{ id?: number; email?: string }>
        >();
        expectTypeOf<T.RequiredBy<Maybe, "email">>().toEqualTypeOf<
            Kept<{ id: number; email: string }>
        >();
        expectTypeOf<T.NonNullableBy<Maybe, "email">>().toEqualTypeOf<
            Kept<{ id: number; email: string }>
        >();
        expectTypeOf<T.StrictOmit<Maybe, "id">>().toEqualTypeOf<
            Kept<{ email?: string }>
        >();
        expectTypeOf<T.DistributiveOmit<Maybe, "id">>().toEqualTypeOf<
            Kept<{ email?: string }>
        >();
        expectTypeOf<T.DistributivePick<Maybe, "id">>().toEqualTypeOf<
            Kept<{ id: number }>
        >();
        expectTypeOf<T.PickByValue<Maybe, number>>().toEqualTypeOf<
            Kept<{ id: number }>
        >();
        expectTypeOf<T.OmitByValue<Maybe, number>>().toEqualTypeOf<
            Kept<{ email?: string }>
        >();
        expectTypeOf<T.DeepPartial<Maybe>>().toEqualTypeOf<
            Kept<{ id?: number; email?: string }>
        >();
        expectTypeOf<T.DeepReadonly<Maybe>>().toEqualTypeOf<
            Kept<Readonly<Row>>
        >();
        expectTypeOf<T.ExclusiveUnion<Maybe>>().toEqualTypeOf<Maybe>();
        expectTypeOf<T.CamelCaseKeys<Maybe>>().toEqualTypeOf<Maybe>();
        expectTypeOf<T.SnakeCaseKeys<Maybe>>().toEqualTypeOf<Maybe>();
        expectTypeOf<T.RequireAllOrNone<Maybe, "email">>().toExtend<Maybe>();
        expectTypeOf<null>().toExtend<T.RequireAllOrNone<Maybe, "email">>();
        expectTypeOf<T.RequireAtLeastOne<Maybe>>().toEqualTypeOf<
            Kept<{ id: number; email: string }>
        >();
        expectTypeOf<T.RequireExactlyOne<Maybe>>().toEqualTypeOf<
            Kept<{ id: number; email: string }>
        >();
    });

    it("keeps a primitive member in the key rules", () => {
        type Value = { a?: 1 } | "text";
        expectTypeOf<T.RequireAtLeastOne<Value>>().toEqualTypeOf<
            { a: 1 } | "text"
        >();
        expectTypeOf<T.RequireExactlyOne<Value>>().toEqualTypeOf<
            { a: 1 } | "text"
        >();
        expectTypeOf<T.PartialBy<Value, "a">>().toEqualTypeOf<Value>();
        expectTypeOf<T.DistributivePick<Value, "a">>().toEqualTypeOf<Value>();
    });

    it("adds nothing when Merge spreads them", () => {
        expectTypeOf<T.Merge<{ a: 1 }, null>>().toEqualTypeOf<{ a: 1 }>();
        expectTypeOf<T.Merge<undefined, { a: 1 }>>().toEqualTypeOf<{
            a: 1;
        }>();
        expectTypeOf<T.Merge<{ a: 1 }, { b: 2 } | undefined>>().toEqualTypeOf<
            { a: 1; b: 2 } | { a: 1 }
        >();
        // `{ ...first, ...(condition && second) }`
        expectTypeOf<T.Merge<{ a: 1 }, { b: 2 } | false>>().toEqualTypeOf<
            { a: 1; b: 2 } | { a: 1 }
        >();
        expectTypeOf<T.Merge<false, { a: 1 }>>().toEqualTypeOf<{ a: 1 }>();
    });

    it("is read by the value and path types", () => {
        expectTypeOf<T.ValueOf<Maybe>>().toEqualTypeOf<
            number | string | undefined
        >();
        expectTypeOf<T.KeysOfType<Maybe, number>>().toEqualTypeOf<"id">();
        expectTypeOf<["id", number]>().toExtend<T.Entries<Maybe>[number]>();
        expectTypeOf<T.PathOf<Maybe>>().toEqualTypeOf<"id" | "email">();
        expectTypeOf<T.PathValue<Maybe, "id">>().toEqualTypeOf<
            number | undefined
        >();
        expectTypeOf<T.Jsonify<Maybe>>().toEqualTypeOf<Row | null>();
    });
});

describe("a union in the other types", () => {
    it("is converted member by member", () => {
        expectTypeOf<T.CamelCase<"a_b" | "c_d">>().toEqualTypeOf<"aB" | "cD">();
        expectTypeOf<T.PascalCase<"a_b" | "c_d">>().toEqualTypeOf<
            "AB" | "CD"
        >();
        expectTypeOf<T.SnakeCase<"aB" | "cD">>().toEqualTypeOf<"a_b" | "c_d">();
        expectTypeOf<T.KebabCase<"aB" | "cD">>().toEqualTypeOf<"a-b" | "c-d">();
        expectTypeOf<T.TupleOf<0, 1 | 2>>().toEqualTypeOf<[0] | [0, 0]>();
        expectTypeOf<T.Last<[1, 2] | [3]>>().toEqualTypeOf<2 | 3>();
        expectTypeOf<T.PathValue<{ a: 1; b: 2 }, "a" | "b">>().toEqualTypeOf<
            1 | 2
        >();
    });

    it("is taken as one type by the rest", () => {
        type Pair = 1 | 2;
        expectTypeOf<T.Awaitable<Pair>>().toEqualTypeOf<
            Pair | PromiseLike<Pair>
        >();
        expectTypeOf<T.Brand<string | number, "Id">>().toExtend<
            string | number
        >();
        expectTypeOf<"c">().toExtend<T.LiteralUnion<"a" | "b">>();
        expectTypeOf<
            T.UnionToIntersection<{ a: 1 } | { b: 2 }>
        >().toEqualTypeOf<{ a: 1 } & { b: 2 }>();
        expectTypeOf<T.IsAny<Pair>>().toEqualTypeOf<false>();
        expectTypeOf<T.IsNever<Pair>>().toEqualTypeOf<false>();
        expectTypeOf<T.IsEqual<Pair, 2 | 1>>().toEqualTypeOf<true>();
        expectTypeOf<T.IsEqual<Pair, 1>>().toEqualTypeOf<false>();
        expectTypeOf<T.NonEmptyArray<Pair>>().toEqualTypeOf<
            [Pair, ...Pair[]]
        >();
        expectTypeOf<InstanceType<T.Constructor<Date | URL>>>().toEqualTypeOf<
            Date | URL
        >();
        expectTypeOf<Pair>().toExtend<T.JsonValue>();
        expectTypeOf<{ a: 1 } | { b: 2 }>().toExtend<T.JsonObject>();
    });
});
