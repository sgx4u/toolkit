/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { Brand, JsonValue, Jsonify } from "../index.js";

describe("Jsonify", () => {
    it("turns dates and toJSON values into their output", () => {
        expectTypeOf<Jsonify<{ at: Date; id: 1 }>>().toEqualTypeOf<{
            at: string;
            id: 1;
        }>();
        expectTypeOf<Jsonify<{ toJSON(): { at: Date } }>>().toEqualTypeOf<{
            at: string;
        }>();
    });

    it("drops what stringify drops and writes null in arrays", () => {
        const mark = Symbol("mark");
        const optionalMark = Symbol("optionalMark");
        expectTypeOf<
            Jsonify<{
                save(): void;
                gone: undefined;
                [mark]: 1;
                [optionalMark]?: 1;
                readonly note?: string;
                maybe: number | undefined;
            }>
        >().toEqualTypeOf<{ note?: string; maybe?: number }>();
        expectTypeOf<
            Jsonify<(string | undefined | (() => void))[]>
        >().toEqualTypeOf<(string | null)[]>();
        expectTypeOf<Jsonify<readonly [Date, undefined]>>().toEqualTypeOf<
            [string, null]
        >();
    });

    it("gives a plain array for one with keys of its own", () => {
        expectTypeOf<
            Jsonify<{ tags: Brand<string[], "Tags">; found: RegExpMatchArray }>
        >().toEqualTypeOf<{ tags: string[]; found: string[] }>();
        expectTypeOf<Jsonify<Brand<[Date, 1], "Pair">>>().toEqualTypeOf<
            (string | 1)[]
        >();
        expectTypeOf<Jsonify<[Date, ...(() => void)[]]>>().toEqualTypeOf<
            [string, ...null[]]
        >();
    });

    it("treats void as undefined", () => {
        type Reply<Data = void> = { ok: boolean; data: Data };
        expectTypeOf<Jsonify<Reply>>().toEqualTypeOf<{ ok: boolean }>();
        expectTypeOf<Jsonify<Reply<void | string>>>().toEqualTypeOf<{
            ok: boolean;
            data?: string;
        }>();
        expectTypeOf<Jsonify<{ a: number | void }>>().toEqualTypeOf<{
            a?: number;
        }>();
        expectTypeOf<Jsonify<(void | 1)[]>>().toEqualTypeOf<(1 | null)[]>();
        expectTypeOf<Jsonify<void>>().toBeNever();
    });

    it("goes down 20 levels, then gives a JsonValue", () => {
        type Tree = { at: Date; next: Tree };
        type Down<Value, Depth extends 0[]> = Value extends { next: infer Next }
            ? Depth extends [0, ...infer Rest extends 0[]]
                ? Down<Next, Rest>
                : Value
            : Value;
        type Levels = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        const last = {} as Down<Jsonify<Tree>, Levels>;
        expectTypeOf(last.at).toEqualTypeOf<string>();
        expectTypeOf(last.next).toEqualTypeOf<JsonValue>();
    });

    it("empties maps and sets and gives never for a bigint", () => {
        expectTypeOf<Jsonify<Map<string, 1>>>().toEqualTypeOf<
            Record<string, never>
        >();
        expectTypeOf<Jsonify<bigint>>().toBeNever();
        expectTypeOf<Jsonify<undefined>>().toBeNever();
    });

    it("writes a typed array as an object of numbers", () => {
        expectTypeOf<Jsonify<{ bytes: Uint8Array }>>().toEqualTypeOf<{
            bytes: { [key: string]: number };
        }>();
        expectTypeOf<Jsonify<ArrayBuffer>>().toEqualTypeOf<
            Record<string, never>
        >();
        expectTypeOf<Jsonify<DataView>>().toEqualTypeOf<
            Record<string, never>
        >();
    });

    it("handles unions, any, never, unknown and index signatures", () => {
        expectTypeOf<Jsonify<Date | null>>().toEqualTypeOf<string | null>();
        expectTypeOf<Jsonify<any>>().toBeAny();
        expectTypeOf<Jsonify<never>>().toBeNever();
        expectTypeOf<Jsonify<unknown>>().toBeUnknown();
        expectTypeOf<Jsonify<{ [key: string]: Date }>>().toEqualTypeOf<{
            [key: string]: string;
        }>();
    });

    it("takes a JSON value and a recursive type", () => {
        expectTypeOf<Jsonify<JsonValue>>().toExtend<JsonValue>();
        type Tree = { at: Date; children: Tree[] };
        const tree = {} as Jsonify<Tree>;
        expectTypeOf(tree.children[0]?.at).toEqualTypeOf<string | undefined>();
    });
});

describe("Jsonify of an index signature", () => {
    it("loses what stringify leaves out from the values", () => {
        expectTypeOf<
            Jsonify<Record<string, number | undefined>>
        >().toEqualTypeOf<{ [key: string]: number }>();
        expectTypeOf<
            Jsonify<Record<number, string | (() => void)>>
        >().toEqualTypeOf<{ [key: number]: string }>();
        expectTypeOf<
            Jsonify<Record<`x-${string}`, Date | undefined>>
        >().toEqualTypeOf<{ [key: `x-${string}`]: string }>();
        expectTypeOf<
            Jsonify<Record<string, number | undefined>>
        >().toExtend<JsonValue>();
    });

    it("stays when every value is left out", () => {
        expectTypeOf<Jsonify<Record<string, () => void>>>().toEqualTypeOf<
            Record<string, never>
        >();
    });

    it("applies toJSON once, as JSON.stringify does", () => {
        class Self {
            a = 1;
            toJSON(): this {
                return this;
            }
        }
        expectTypeOf<Jsonify<Self>>().toEqualTypeOf<{ a: number }>();
        expectTypeOf<
            Jsonify<{ toJSON(): { v: number; toJSON(): string } }>
        >().toEqualTypeOf<{ v: number }>();
        expectTypeOf<
            Jsonify<{ toJSON(): { at: { toJSON(): string } } }>
        >().toEqualTypeOf<{ at: string }>();
    });

    it("makes an unknown property optional", () => {
        expectTypeOf<Jsonify<{ data: unknown }>>().toEqualTypeOf<{
            data?: unknown;
        }>();
    });
});
