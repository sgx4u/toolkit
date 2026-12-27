/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { Brand, CamelCaseKeys } from "../index.js";

describe("CamelCaseKeys", () => {
    it("converts keys at every level and inside arrays", () => {
        expectTypeOf<
            CamelCaseKeys<{
                user_id: number;
                tags_list: { tag_name: string }[];
                pair_of: [{ a_b: 1 }, 2];
                "2fa_code": string;
            }>
        >().toEqualTypeOf<{
            userId: number;
            tagsList: { tagName: string }[];
            pairOf: [{ aB: 1 }, 2];
            "2faCode": string;
        }>();
    });

    it("keeps readonly and optional", () => {
        expectTypeOf<
            CamelCaseKeys<{ readonly user_id?: number }>
        >().toEqualTypeOf<{ readonly userId?: number }>();
    });

    it("leaves dates, maps, sets and functions", () => {
        type Value = {
            a_at: Date;
            a_map: Map<string, { b_c: 1 }>;
            a_set: Set<{ b_c: 1 }>;
            a_run: (b_c: 1) => void;
        };
        expectTypeOf<CamelCaseKeys<Value>>().toEqualTypeOf<{
            aAt: Date;
            aMap: Map<string, { b_c: 1 }>;
            aSet: Set<{ b_c: 1 }>;
            aRun: (b_c: 1) => void;
        }>();
    });

    it("keeps index signatures, drops symbols and joins equal names", () => {
        const mark = Symbol("mark");
        expectTypeOf<
            CamelCaseKeys<{ [key: string]: { a_b: 1 } }>
        >().toEqualTypeOf<{ [key: string]: { aB: 1 } }>();
        expectTypeOf<CamelCaseKeys<{ [mark]: 1; 2: 3 }>>().toEqualTypeOf<{
            2: 3;
        }>();
        expectTypeOf<CamelCaseKeys<{ a_b: 1; aB: 2 }>>().toEqualTypeOf<{
            aB: 1 | 2;
        }>();
    });

    it("converts the keys of a pattern index signature too", () => {
        expectTypeOf<
            CamelCaseKeys<{ [key: `x_${string}`]: number }>
        >().toEqualTypeOf<{ [key: string]: number }>();
        expectTypeOf<CamelCaseKeys<Record<number, 1>>>().toEqualTypeOf<
            Record<number, 1>
        >();
    });

    it("keeps a built-in that is a member of a union", () => {
        expectTypeOf<CamelCaseKeys<{ at: Date | { a_b: 1 } }>>().toEqualTypeOf<{
            at: Date | { aB: 1 };
        }>();
    });

    it("gives a plain array for one with keys of its own", () => {
        type Rows = Brand<{ a_b: 1 }[], "Rows">;
        type Fixed = Brand<readonly { a_b: 1 }[], "Rows">;
        expectTypeOf<CamelCaseKeys<Rows>>().toEqualTypeOf<{ aB: 1 }[]>();
        expectTypeOf<CamelCaseKeys<Fixed>>().toEqualTypeOf<
            readonly { aB: 1 }[]
        >();
    });

    it("handles unions, any, never and unknown", () => {
        expectTypeOf<
            CamelCaseKeys<{ a_b: 1 } | { c_d: 2 } | null>
        >().toEqualTypeOf<{ aB: 1 } | { cD: 2 } | null>();
        expectTypeOf<CamelCaseKeys<any>>().toBeAny();
        expectTypeOf<CamelCaseKeys<never>>().toBeNever();
        expectTypeOf<CamelCaseKeys<unknown>>().toBeUnknown();
    });
});

describe("CamelCaseKeys of a branded object", () => {
    it("keeps the brand and converts the other keys", () => {
        type Row = CamelCaseKeys<{
            row: Brand<{ user_id: 1 }, "RowTag">;
        }>["row"];
        expectTypeOf<Row>().toExtend<Brand<{ userId: 1 }, "RowTag">>();
        expectTypeOf<keyof Row>().toEqualTypeOf<"userId" | "__brand">();
    });
});

describe("CamelCaseKeys depth", () => {
    it("goes down 20 levels and leaves deeper values", () => {
        type Tree = { a_b: 1; next: Tree };
        type Down<Value, Depth extends 0[]> = Value extends {
            next?: infer Next;
        }
            ? Depth extends [0, ...infer Rest extends 0[]]
                ? Down<NonNullable<Next>, Rest>
                : Value
            : Value;
        type Levels = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        const inside = {} as Down<CamelCaseKeys<Tree>, Levels>;
        expectTypeOf(inside).not.toEqualTypeOf<Tree>();
        const last = {} as NonNullable<typeof inside.next>;
        expectTypeOf(last).toEqualTypeOf<Tree>();
    });
});
