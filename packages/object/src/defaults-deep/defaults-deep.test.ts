import { describe, expect, expectTypeOf, it } from "vitest";
import { defaultsDeep } from "./defaults-deep.js";

describe("defaultsDeep", () => {
    it("fills nested values", () => {
        const object = Object.freeze({
            db: Object.freeze({ host: "a", port: undefined }),
            list: [1],
        });

        expect(
            defaultsDeep({
                object,
                defaults: { db: { host: "b", port: 5 }, list: [2, 3] },
            }),
        ).toEqual({ db: { host: "a", port: 5 }, list: [1] });
    });

    it("fills a class instance passed as the object", () => {
        class Settings {
            port = 80;
        }

        expect(
            defaultsDeep({ object: new Settings(), defaults: { host: "h" } }),
        ).toStrictEqual({ host: "h", port: 80 });
    });

    it("types the value of the object first at every level", () => {
        const result = defaultsDeep({
            object: { db: { port: "80" }, name: null } as {
                db?: { port: string; host?: string; tags?: number[] };
                name: string | null;
            },
            defaults: { db: { port: 80, host: "h", tags: ["a"] }, name: "x" },
        });

        expectTypeOf(result.name).toEqualTypeOf<string | null>();
        expectTypeOf(result.db.port).toEqualTypeOf<string | number>();
        expectTypeOf(result.db.host).toEqualTypeOf<string>();
        expectTypeOf(result.db.tags).toEqualTypeOf<number[] | string[]>();
    });

    it("types branded values and class instances as they are", () => {
        class Money {
            #amount = 1;
            read(): number {
                return this.#amount;
            }
        }
        type CountType = number & { readonly brand: "count" };
        const result = defaultsDeep({
            object: { count: 1 as CountType, price: new Money() },
            defaults: { count: 2 as CountType, price: new Money() },
        });

        expectTypeOf(result.count).toEqualTypeOf<CountType>();
        expectTypeOf(result.price).toEqualTypeOf<Money>();
        expect(result.price.read()).toBe(1);
    });

    it("types a value of the object as present when its default is optional", () => {
        const fallbacks: { db?: { port?: number } } = {};
        const result = defaultsDeep({
            object: { db: { port: 1 } },
            defaults: fallbacks,
        });

        expectTypeOf(result.db.port).toEqualTypeOf<number>();
    });

    it("types a filled object as one of its own type", () => {
        type LimitsType = {
            limits?: Record<string, number>;
            db?: { host?: string; port?: number };
        };
        const object: LimitsType = {};
        const optional: { db?: { port: number } } = {};
        const filled: LimitsType = defaultsDeep({
            object,
            defaults: { limits: { a: 1 }, db: { port: 1 } },
        });

        expect(filled).toStrictEqual({ limits: { a: 1 }, db: { port: 1 } });
        const { db } = defaultsDeep({ object, defaults: optional });

        expectTypeOf(db?.host).toEqualTypeOf<string | undefined>();
        // Neither the object nor its default has to hold `db`.
        expectTypeOf<undefined>().toExtend<typeof db>();
        expect(db).toBeUndefined();
    });

    it("types the other keys of an optional object as maybe missing", () => {
        type SettingsType = {
            db?: { host?: string; port?: number } | null;
            name?: string;
        };
        const read = (object: SettingsType) =>
            defaultsDeep({
                object,
                defaults: { db: { port: 1 }, name: "a" },
            });
        const { db, name } = read({});

        expectTypeOf(db?.host).toEqualTypeOf<string | undefined>();
        expectTypeOf(db!.port).toEqualTypeOf<number>();
        expectTypeOf(name).toEqualTypeOf<string>();
        expect(db).toStrictEqual({ port: 1 });
        expect(read({ db: { host: "h" } }).db).toStrictEqual({
            port: 1,
            host: "h",
        });
    });
});
