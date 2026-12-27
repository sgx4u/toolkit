/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type * as T from "./index.js";

/** Every exported type that takes an argument, given `any`, `unknown`, `never`. */

/** An object with any property, as TypeScript's `Omit<any, "a">` gives. */
type Open = { [key: string]: any };

describe("any", () => {
    it("stays any where a type walks or passes it on", () => {
        expectTypeOf<T.Simplify<any>>().toBeAny();
        expectTypeOf<T.Writable<any>>().toBeAny();
        expectTypeOf<T.Merge<any, { a: 1 }>>().toBeAny();
        expectTypeOf<T.Merge<{ a: 1 }, any>>().toBeAny();
        expectTypeOf<T.DeepPartial<any>>().toBeAny();
        expectTypeOf<T.DeepReadonly<any>>().toBeAny();
        expectTypeOf<T.ValueOf<any>>().toBeAny();
        expectTypeOf<T.ExclusiveUnion<any>>().toBeAny();
        expectTypeOf<T.PathValue<any, "a">>().toBeAny();
        expectTypeOf<T.Jsonify<any>>().toBeAny();
        expectTypeOf<T.CamelCaseKeys<any>>().toBeAny();
        expectTypeOf<T.SnakeCaseKeys<any>>().toBeAny();
        expectTypeOf<T.Awaitable<any>>().toBeAny();
        expectTypeOf<T.Brand<any, "Id">>().toBeAny();
        expectTypeOf<T.UnionToIntersection<any>>().toBeAny();
        expectTypeOf<T.Last<any>>().toBeAny();
        expectTypeOf<T.LiteralUnion<any>>().toBeAny();
        expectTypeOf<T.RequireAtLeastOne<any>>().toBeAny();
        expectTypeOf<T.RequireExactlyOne<any>>().toBeAny();
    });

    it("gives an open object where a type reshapes one", () => {
        expectTypeOf<T.PartialBy<any, "a">>().toEqualTypeOf<Open>();
        type OpenWithA = { [key: string]: any; a: any };
        expectTypeOf<T.RequiredBy<any, "a">>().toEqualTypeOf<OpenWithA>();
        expectTypeOf<T.NonNullableBy<any, "a">>().toEqualTypeOf<OpenWithA>();
        expectTypeOf<T.StrictOmit<any, "a">>().toEqualTypeOf<Open>();
        expectTypeOf<T.DistributiveOmit<any, "a">>().toEqualTypeOf<Open>();
        expectTypeOf<T.DistributivePick<any, "a">>().toEqualTypeOf<{
            a: any;
        }>();
        expectTypeOf<T.PickByValue<any, string>>().toEqualTypeOf<Open>();
        expectTypeOf<T.OmitByValue<any, string>>().toEqualTypeOf<
            Record<never, never>
        >();
        expectTypeOf<{ a: 1 }>().toExtend<T.RequireAllOrNone<any, "a">>();
        expectTypeOf<T.KeysOfType<any, string>>().toEqualTypeOf<
            string | number
        >();
        expectTypeOf<T.Entries<any>>().toExtend<[string, any][]>();
    });

    it("is recognised or gives the widest answer", () => {
        expectTypeOf<T.IsAny<any>>().toEqualTypeOf<true>();
        expectTypeOf<T.IsNever<any>>().toEqualTypeOf<false>();
        expectTypeOf<T.IsEqual<any, unknown>>().toEqualTypeOf<false>();
        expectTypeOf<T.PathOf<any>>().toEqualTypeOf<string>();
        expectTypeOf<T.PathValue<{ a: 1 }, any>>().toBeUnknown();
        expectTypeOf<T.CamelCase<any>>().toEqualTypeOf<string>();
        expectTypeOf<T.PascalCase<any>>().toEqualTypeOf<string>();
        expectTypeOf<T.SnakeCase<any>>().toEqualTypeOf<string>();
        expectTypeOf<T.KebabCase<any>>().toEqualTypeOf<string>();
        expectTypeOf<T.TupleOf<1, any>>().toEqualTypeOf<1[]>();
        expectTypeOf<T.TupleOf<any, 1>>().toEqualTypeOf<[any]>();
        expectTypeOf<T.NonEmptyArray<any>>().toEqualTypeOf<[any, ...any[]]>();
        expectTypeOf<InstanceType<T.Constructor<any>>>().toBeAny();
    });
});

describe("unknown", () => {
    it("stays unknown where a type walks or passes it on", () => {
        expectTypeOf<T.Simplify<unknown>>().toBeUnknown();
        expectTypeOf<T.Writable<unknown>>().toBeUnknown();
        expectTypeOf<T.PartialBy<unknown, never>>().toBeUnknown();
        expectTypeOf<T.RequiredBy<unknown, never>>().toBeUnknown();
        expectTypeOf<T.NonNullableBy<unknown, never>>().toBeUnknown();
        expectTypeOf<T.StrictOmit<unknown, never>>().toBeUnknown();
        expectTypeOf<T.DistributiveOmit<unknown, "a">>().toBeUnknown();
        expectTypeOf<T.DistributivePick<unknown, never>>().toBeUnknown();
        expectTypeOf<T.DeepPartial<unknown>>().toBeUnknown();
        expectTypeOf<T.DeepReadonly<unknown>>().toBeUnknown();
        expectTypeOf<T.RequireAtLeastOne<unknown>>().toBeUnknown();
        expectTypeOf<T.RequireExactlyOne<unknown>>().toBeUnknown();
        expectTypeOf<T.RequireAllOrNone<unknown, never>>().toBeUnknown();
        expectTypeOf<T.ExclusiveUnion<unknown>>().toBeUnknown();
        expectTypeOf<T.PathValue<unknown, "a">>().toBeUnknown();
        expectTypeOf<T.Jsonify<unknown>>().toBeUnknown();
        expectTypeOf<T.CamelCaseKeys<unknown>>().toBeUnknown();
        expectTypeOf<T.SnakeCaseKeys<unknown>>().toBeUnknown();
        expectTypeOf<T.Awaitable<unknown>>().toBeUnknown();
        expectTypeOf<T.UnionToIntersection<unknown>>().toBeUnknown();
    });

    it("has no known keys", () => {
        expectTypeOf<T.Merge<unknown, { a: 1 }>>().toEqualTypeOf<{ a: 1 }>();
        expectTypeOf<T.PickByValue<unknown, string>>().toEqualTypeOf<
            Record<never, never>
        >();
        expectTypeOf<T.OmitByValue<unknown, string>>().toEqualTypeOf<
            Record<never, never>
        >();
        expectTypeOf<T.KeysOfType<unknown, string>>().toBeNever();
        expectTypeOf<T.ValueOf<unknown>>().toBeNever();
        expectTypeOf<T.Entries<unknown>>().toEqualTypeOf<never[]>();
        expectTypeOf<T.PathOf<unknown>>().toBeNever();
    });

    it("is not any or never", () => {
        expectTypeOf<T.IsAny<unknown>>().toEqualTypeOf<false>();
        expectTypeOf<T.IsNever<unknown>>().toEqualTypeOf<false>();
        expectTypeOf<T.IsEqual<unknown, unknown>>().toEqualTypeOf<true>();
        expectTypeOf<T.Last<unknown[]>>().toBeUnknown();
        expectTypeOf<T.TupleOf<unknown, 1>>().toEqualTypeOf<[unknown]>();
        expectTypeOf<T.NonEmptyArray<unknown>>().toEqualTypeOf<
            [unknown, ...unknown[]]
        >();
        expectTypeOf<InstanceType<T.Constructor<unknown>>>().toBeUnknown();
        expectTypeOf<T.Brand<unknown, "Id">>().not.toBeUnknown();
    });
});

describe("never", () => {
    it("stays never", () => {
        expectTypeOf<T.Simplify<never>>().toBeNever();
        expectTypeOf<T.Merge<never, { a: 1 }>>().toBeNever();
        expectTypeOf<T.Merge<{ a: 1 }, never>>().toBeNever();
        expectTypeOf<T.Writable<never>>().toBeNever();
        expectTypeOf<T.PartialBy<never, never>>().toBeNever();
        expectTypeOf<T.RequiredBy<never, never>>().toBeNever();
        expectTypeOf<T.NonNullableBy<never, never>>().toBeNever();
        expectTypeOf<T.StrictOmit<never, never>>().toBeNever();
        expectTypeOf<T.DistributiveOmit<never, "a">>().toBeNever();
        expectTypeOf<T.DistributivePick<never, never>>().toBeNever();
        expectTypeOf<T.PickByValue<never, string>>().toBeNever();
        expectTypeOf<T.OmitByValue<never, string>>().toBeNever();
        expectTypeOf<T.KeysOfType<never, string>>().toBeNever();
        expectTypeOf<T.ValueOf<never>>().toBeNever();
        expectTypeOf<T.Entries<never>>().toBeNever();
        expectTypeOf<T.DeepPartial<never>>().toBeNever();
        expectTypeOf<T.DeepReadonly<never>>().toBeNever();
        expectTypeOf<T.RequireAtLeastOne<never>>().toBeNever();
        expectTypeOf<T.RequireExactlyOne<never>>().toBeNever();
        expectTypeOf<T.RequireAllOrNone<never, never>>().toBeNever();
        expectTypeOf<T.ExclusiveUnion<never>>().toBeNever();
        expectTypeOf<T.PathOf<never>>().toBeNever();
        expectTypeOf<T.PathValue<never, "a">>().toBeNever();
        expectTypeOf<T.PathValue<{ a: 1 }, never>>().toBeNever();
        expectTypeOf<T.Jsonify<never>>().toBeNever();
        expectTypeOf<T.CamelCaseKeys<never>>().toBeNever();
        expectTypeOf<T.SnakeCaseKeys<never>>().toBeNever();
        expectTypeOf<T.CamelCase<never>>().toBeNever();
        expectTypeOf<T.PascalCase<never>>().toBeNever();
        expectTypeOf<T.SnakeCase<never>>().toBeNever();
        expectTypeOf<T.KebabCase<never>>().toBeNever();
        expectTypeOf<T.Brand<never, "Id">>().toBeNever();
        expectTypeOf<T.Last<never>>().toBeNever();
        expectTypeOf<T.TupleOf<1, never>>().toBeNever();
    });

    it("has its own answer in the rest", () => {
        expectTypeOf<T.IsAny<never>>().toEqualTypeOf<false>();
        expectTypeOf<T.IsNever<never>>().toEqualTypeOf<true>();
        expectTypeOf<T.IsEqual<never, never>>().toEqualTypeOf<true>();
        expectTypeOf<T.UnionToIntersection<never>>().toBeUnknown();
        expectTypeOf<T.LiteralUnion<never>>().not.toBeNever();
        expectTypeOf<T.Awaitable<never>>().toEqualTypeOf<PromiseLike<never>>();
        expectTypeOf<InstanceType<T.Constructor<never>>>().toBeNever();
        expectTypeOf<T.NonEmptyArray<never>>().toEqualTypeOf<
            [never, ...never[]]
        >();
    });
});
