import { describe, expectTypeOf, it } from "vitest";
import type {
    CamelCaseKeys,
    DeepPartial,
    DeepReadonly,
    Jsonify,
    PathOf,
    PathValue,
    Simplify,
    SnakeCaseKeys,
    Writable,
} from "../index.js";

/** What every walking type does with built-ins and with data like them. */

describe("data shaped like an error", () => {
    type Optional = {
        name: string;
        message: string;
        stack?: string;
        user_id: number;
        meta: { trace_id: string };
    };
    type Bare = { name: string; message: string; stack: string };

    it("is converted like any object", () => {
        expectTypeOf<CamelCaseKeys<Optional>>().toEqualTypeOf<{
            name: string;
            message: string;
            stack?: string;
            userId: number;
            meta: { traceId: string };
        }>();
        expectTypeOf<
            SnakeCaseKeys<{ stack: string; a: Bare }>
        >().toEqualTypeOf<{
            stack: string;
            a: { name: string; message: string; stack: string };
        }>();
    });

    it("is walked by the object types", () => {
        expectTypeOf<DeepPartial<Bare>>().toEqualTypeOf<{
            name?: string;
            message?: string;
            stack?: string;
        }>();
        expectTypeOf<DeepReadonly<Bare>>().toEqualTypeOf<{
            readonly name: string;
            readonly message: string;
            readonly stack: string;
        }>();
        expectTypeOf<
            Writable<{ readonly name: ""; message: ""; stack?: "" }>
        >().toEqualTypeOf<{ name: ""; message: ""; stack?: "" }>();
        expectTypeOf<Simplify<Bare & { id: 1 }>>().toEqualTypeOf<{
            name: string;
            message: string;
            stack: string;
            id: 1;
        }>();
        expectTypeOf<Jsonify<Bare>>().toEqualTypeOf<Bare>();
    });
});

describe("data shaped like a view of a buffer", () => {
    type Chunk = {
        buffer: ArrayBuffer;
        byteOffset: number;
        byteLength: number;
        file_name: string;
    };

    it("is walked like any object", () => {
        expectTypeOf<PathOf<Chunk>>().toEqualTypeOf<keyof Chunk>();
        expectTypeOf<PathValue<Chunk, "file_name">>().toEqualTypeOf<string>();
        expectTypeOf<CamelCaseKeys<Chunk>["fileName"]>().toBeString();
        expectTypeOf<Jsonify<Chunk>["file_name"]>().toBeString();
    });
});

describe("Error", () => {
    class NamedError extends Error {}
    class HttpError extends Error {
        status = 500;
    }

    it("stays whole, as does a class that adds no member", () => {
        expectTypeOf<DeepPartial<{ error: Error }>>().toEqualTypeOf<{
            error?: Error;
        }>();
        expectTypeOf<DeepReadonly<TypeError>>().toEqualTypeOf<TypeError>();
        expectTypeOf<CamelCaseKeys<NamedError>>().toEqualTypeOf<NamedError>();
    });

    it("is an empty object in JSON", () => {
        expectTypeOf<
            Jsonify<{ e: Error; list: RangeError[] }>
        >().toEqualTypeOf<{
            e: Record<string, never>;
            list: Record<string, never>[];
        }>();
    });

    it("may inherit its name and message", () => {
        type Data = { err: Error };
        expectTypeOf<PathValue<Data, "err.name">>().toEqualTypeOf<
            string | undefined
        >();
        expectTypeOf<PathValue<Data, "err.message">>().toEqualTypeOf<
            string | undefined
        >();
    });

    it("is walked when it has members of its own", () => {
        expectTypeOf<DeepPartial<HttpError>["status"]>().toEqualTypeOf<
            number | undefined
        >();
    });
});

describe("Function", () => {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type -- the case under test
    type Data = { cb: Function; id: 1 };

    it("stays a function", () => {
        expectTypeOf<DeepPartial<Data>["cb"]>().toEqualTypeOf<
            Data["cb"] | undefined
        >();
        expectTypeOf<DeepReadonly<Data>["cb"]>().toEqualTypeOf<Data["cb"]>();
        expectTypeOf<CamelCaseKeys<Data>["cb"]>().toEqualTypeOf<Data["cb"]>();
        expectTypeOf<Simplify<Data["cb"]>>().toEqualTypeOf<Data["cb"]>();
        expectTypeOf<PathOf<Data>>().toEqualTypeOf<"cb" | "id">();
        expectTypeOf<PathValue<Data, "cb.name">>().toBeUndefined();
    });

    it("is left out of JSON", () => {
        expectTypeOf<Jsonify<Data>>().toEqualTypeOf<{ id: 1 }>();
        expectTypeOf<Jsonify<Data["cb"][]>>().toEqualTypeOf<null[]>();
    });
});

describe("an array with keys of its own", () => {
    type Rows = { a: number }[] & { total: number };

    it("keeps its array methods where an object is reshaped", () => {
        expectTypeOf<DeepReadonly<Rows>["push"]>().toEqualTypeOf<
            Rows["push"]
        >();
        expectTypeOf<DeepPartial<Rows>["concat"]>().toEqualTypeOf<
            Rows["concat"]
        >();
        type Tags = readonly string[] & { total: number };
        expectTypeOf<keyof Writable<Tags>>().toEqualTypeOf<keyof Tags>();
    });

    it("has paths to its items only", () => {
        type Data = { rows: Rows };
        expectTypeOf<PathOf<Data>>().toEqualTypeOf<
            "rows" | `rows[${number}]` | `rows[${number}].a`
        >();
        expectTypeOf<PathValue<Data, "rows[0].a">>().toEqualTypeOf<
            number | undefined
        >();
        expectTypeOf<PathValue<Data, "rows.length">>().toBeNumber();
        expectTypeOf<PathValue<Data, "rows.total">>().toBeUndefined();
    });
});
