import { describe, expectTypeOf, it } from "vitest";
import type * as T from "./index.js";

/**
 * Every type that takes an object, given an index signature beside named keys.
 * The other exported types take no object.
 */

type Row = { [key: string]: unknown; id: number; name?: string };

describe("an index signature beside named keys", () => {
    it("stays in the object types", () => {
        expectTypeOf<T.Simplify<Row>>().toEqualTypeOf<Row>();
        expectTypeOf<T.Writable<Row>>().toEqualTypeOf<Row>();
        expectTypeOf<T.PartialBy<Row, "id">>().toEqualTypeOf<{
            [key: string]: unknown;
            id?: number;
            name?: string;
        }>();
        expectTypeOf<T.RequiredBy<Row, "name">>().toEqualTypeOf<{
            [key: string]: unknown;
            id: number;
            name: string;
        }>();
        expectTypeOf<T.NonNullableBy<Row, "name">>().toEqualTypeOf<{
            [key: string]: unknown;
            id: number;
            name: string;
        }>();
        type WithoutId = { [key: string]: unknown; name?: string };
        expectTypeOf<T.StrictOmit<Row, "id">>().toEqualTypeOf<WithoutId>();
        expectTypeOf<
            T.DistributiveOmit<Row, "id">
        >().toEqualTypeOf<WithoutId>();
        expectTypeOf<T.DistributivePick<Row, "id" | "name">>().toEqualTypeOf<{
            id: number;
            name?: string;
        }>();
        expectTypeOf<T.DeepPartial<Row>>().toEqualTypeOf<{
            [key: string]: unknown;
            id?: number;
            name?: string;
        }>();
        expectTypeOf<T.DeepReadonly<Row>>().toEqualTypeOf<Readonly<Row>>();
    });

    it("covers a key that is named and not declared", () => {
        type Env = { [key: string]: string | undefined };
        type Url = { [key: string]: string | undefined; URL: string };
        // An `undefined` the signature declares stays, as `null` does.
        expectTypeOf<T.RequiredBy<Env, "URL">>().toEqualTypeOf<{
            [key: string]: string | undefined;
            URL: string | undefined;
        }>();
        expectTypeOf<
            T.RequiredBy<Record<string, string>, "URL">
        >().toEqualTypeOf<{ [key: string]: string; URL: string }>();
        expectTypeOf<T.NonNullableBy<Env, "URL">>().toEqualTypeOf<Url>();
        expectTypeOf<
            T.RequireAtLeastOne<Record<string, string>, "URL">
        >().toEqualTypeOf<{ [key: string]: string; URL: string }>();
    });

    it("does not hide the declared keys from keyof", () => {
        type Loose = { [key: string]: unknown; readonly a?: 1 | null };
        expectTypeOf<T.RequiredBy<Loose, keyof Loose>>().toEqualTypeOf<{
            [key: string]: unknown;
            [key: number]: unknown;
            readonly a: 1 | null;
        }>();
        expectTypeOf<
            T.NonNullableBy<Loose, keyof Loose>["a"]
        >().toEqualTypeOf<1>();
    });

    it("is read by the value types", () => {
        type Counts = { [key: string]: number; id: number };
        expectTypeOf<T.PickByValue<Row, number>>().toEqualTypeOf<{
            id: number;
        }>();
        expectTypeOf<T.PickByValue<Counts, number>>().toEqualTypeOf<Counts>();
        expectTypeOf<T.OmitByValue<Row, number>>().toEqualTypeOf<{
            [key: string]: unknown;
            name?: string;
        }>();
        expectTypeOf<T.KeysOfType<Row, number>>().toEqualTypeOf<"id">();
        expectTypeOf<T.ValueOf<Row>>().toBeUnknown();
        expectTypeOf<T.Entries<Row>>().toEqualTypeOf<[string, unknown][]>();
    });

    it("lets the second type of Merge win where it is sure to", () => {
        type Loose = { [key: string]: unknown; a: number };
        expectTypeOf<T.Merge<{ a: string }, Loose>>().toEqualTypeOf<Loose>();
        expectTypeOf<T.Merge<Row, { id: string }>>().toEqualTypeOf<{
            [key: string]: unknown;
            name?: string;
            id: string;
        }>();
        // The index signature may or may not hold `a`, or `id`.
        type Named = T.Merge<{ a: string }, { [key: string]: number }>;
        expectTypeOf<Named["a"]>().toEqualTypeOf<string | number>();
        type Indexed = T.Merge<{ [key: string]: number }, { id?: string }>;
        expectTypeOf<Indexed["id"]>().toEqualTypeOf<
            number | string | undefined
        >();
        expectTypeOf<
            T.Merge<{ [key: string]: number }, { [key: string]: string }>
        >().toEqualTypeOf<{ [key: string]: number | string }>();
    });

    it("is not counted by the key rules", () => {
        type Contact = {
            [key: string]: unknown;
            email?: string;
            phone?: string;
        };
        type AtLeast = T.RequireAtLeastOne<Contact>;
        type Exactly = T.RequireExactlyOne<Contact>;
        expectTypeOf<Record<never, never>>().not.toExtend<AtLeast>();
        expectTypeOf<Record<never, never>>().not.toExtend<Exactly>();
        expectTypeOf<{ email: "a" }>().toExtend<AtLeast>();
        expectTypeOf<{ email: "a" }>().toExtend<Exactly>();
        expectTypeOf<{ email: "a"; phone: "1" }>().not.toExtend<Exactly>();

        // With no optional key, every declared key counts.
        type Full = T.RequireAtLeastOne<{
            [key: string]: unknown;
            a: 1;
            b: 2;
        }>;
        expectTypeOf<Record<never, never>>().not.toExtend<Full>();
        // With no declared key there is no rule.
        expectTypeOf<
            T.RequireAtLeastOne<Record<string, number>>
        >().toEqualTypeOf<Record<string, number>>();
        expectTypeOf<
            T.RequireExactlyOne<Record<string, number>>
        >().toEqualTypeOf<Record<string, number>>();
        expectTypeOf<
            T.RequireAllOrNone<Contact, "email" | "phone">
        >().toExtend<Contact>();
    });

    it("does not stop ExclusiveUnion forbidding the other keys", () => {
        type Action = T.ExclusiveUnion<
            { [key: string]: unknown; href: string } | { run: true }
        >;
        expectTypeOf<{ href: "/" }>().toExtend<Action>();
        expectTypeOf<{ href: "/"; run: true }>().not.toExtend<Action>();
    });

    it("is read by the path, JSON and case types", () => {
        expectTypeOf<T.PathOf<Row>>().toEqualTypeOf<string>();
        expectTypeOf<T.PathValue<Row, "id">>().toEqualTypeOf<number>();
        expectTypeOf<T.PathValue<Row, "name">>().toEqualTypeOf<
            string | undefined
        >();
        expectTypeOf<T.PathValue<Row, "other">>().toBeUnknown();
        expectTypeOf<T.Jsonify<Row>>().toEqualTypeOf<Row>();
        expectTypeOf<
            T.CamelCaseKeys<{ [key: string]: unknown; user_id: number }>
        >().toEqualTypeOf<{ [key: string]: unknown; userId: number }>();
        expectTypeOf<
            T.SnakeCaseKeys<{ [key: string]: unknown; userId?: number }>
        >().toEqualTypeOf<{ [key: string]: unknown; user_id?: number }>();
    });
});
