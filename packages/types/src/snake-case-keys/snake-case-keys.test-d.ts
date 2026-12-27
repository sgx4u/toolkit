/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { Brand, SnakeCaseKeys } from "../index.js";

describe("SnakeCaseKeys", () => {
    it("converts keys at every level and inside arrays", () => {
        expectTypeOf<
            SnakeCaseKeys<{
                userId: number;
                readonly createdAt?: Date;
                tagList: readonly { tagName: string }[];
            }>
        >().toEqualTypeOf<{
            user_id: number;
            readonly created_at?: Date;
            tag_list: readonly { tag_name: string }[];
        }>();
    });

    it("handles unions, index signatures, any and never", () => {
        expectTypeOf<SnakeCaseKeys<{ aB: 1 } | { cD: 2 }>>().toEqualTypeOf<
            { a_b: 1 } | { c_d: 2 }
        >();
        expectTypeOf<
            SnakeCaseKeys<{ [key: string]: { aB: 1 } }>
        >().toEqualTypeOf<{ [key: string]: { a_b: 1 } }>();
        expectTypeOf<SnakeCaseKeys<any>>().toBeAny();
        expectTypeOf<SnakeCaseKeys<never>>().toBeNever();
    });
});

describe("SnakeCaseKeys of a branded object", () => {
    it("keeps the brand and converts the other keys", () => {
        type Row = SnakeCaseKeys<{
            row: Brand<{ userId: 1 }, "RowTag">;
        }>["row"];
        expectTypeOf<Row>().toExtend<Brand<{ user_id: 1 }, "RowTag">>();
        expectTypeOf<keyof Row>().toEqualTypeOf<"user_id" | "__brand">();
    });
});

describe("SnakeCaseKeys depth", () => {
    it("goes down 20 levels and leaves deeper values", () => {
        type Tree = { aB: 1; next: Tree };
        type Down<Value, Depth extends 0[]> = Value extends {
            next?: infer Next;
        }
            ? Depth extends [0, ...infer Rest extends 0[]]
                ? Down<NonNullable<Next>, Rest>
                : Value
            : Value;
        type Levels = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        const inside = {} as Down<SnakeCaseKeys<Tree>, Levels>;
        expectTypeOf(inside).not.toEqualTypeOf<Tree>();
        const last = {} as NonNullable<typeof inside.next>;
        expectTypeOf(last).toEqualTypeOf<Tree>();
    });
});
