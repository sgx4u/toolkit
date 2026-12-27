import { describe, expect, expectTypeOf, it } from "vitest";
import { defaults } from "./defaults.js";

describe("defaults", () => {
    it("fills missing and undefined keys", () => {
        const object = Object.freeze({ port: undefined, host: "a", on: false });

        expect(
            defaults({ object, defaults: { port: 80, host: "b", on: true } }),
        ).toEqual({ port: 80, host: "a", on: false });
    });

    it("types the value of the object first", () => {
        const result = defaults({
            object: { port: "80", name: null, host: undefined } as {
                port: string;
                name: string | null;
                host: string | undefined;
                on?: boolean;
            },
            defaults: { port: 80, name: "x", host: 1, on: true, extra: 1 },
        });

        expectTypeOf(result.port).toEqualTypeOf<string>();
        expectTypeOf(result.name).toEqualTypeOf<string | null>();
        expectTypeOf(result.host).toEqualTypeOf<string | number>();
        expectTypeOf(result.on).toEqualTypeOf<boolean>();
        expectTypeOf(result.extra).toEqualTypeOf<number>();
    });

    it("gives a plain object keyed by index for an array, as typed", () => {
        const result = defaults({
            object: [undefined, 2],
            defaults: { "0": 1 },
        });

        expect(result).toEqual({ "0": 1, "1": 2 });
        expectTypeOf(result).toEqualTypeOf<
            Record<string, number | undefined>
        >();
    });

    it("types a value of the object as present when its default is optional", () => {
        const fallbacks: { a?: number; b?: string } = {};
        const result = defaults({ object: { a: 1 }, defaults: fallbacks });

        expectTypeOf(result.a).toEqualTypeOf<number>();
        expectTypeOf(result.b).toEqualTypeOf<string | undefined>();
    });

    it("reads a class instance by its own properties", () => {
        class Server {
            port = 80;
            start(): void {}
        }

        expect(
            defaults({ object: new Server(), defaults: { host: "a" } }),
        ).toStrictEqual({ port: 80, host: "a" });
        expect(
            defaults({ object: { host: "a" }, defaults: new Server() }),
        ).toStrictEqual({ port: 80, host: "a" });
    });
});
