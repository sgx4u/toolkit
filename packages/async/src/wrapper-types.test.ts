import {
    afterEach,
    beforeEach,
    describe,
    expect,
    expectTypeOf,
    it,
    vi,
} from "vitest";
import {
    collectCalls,
    debounce,
    debounceAsync,
    debounceByKey,
    memoize,
    memoizeLatest,
    once,
    throttle,
    throttleByAnimationFrame,
} from "./index.js";

/**
 * What TypeScript makes of each wrapper for the kinds of function people write:
 * an inline function with a defaulted parameter, one with an unannotated
 * parameter, rest parameters, a generic function, a method that uses `this` and
 * an overloaded function. `pnpm typecheck` checks this file, and a line that
 * must not compile has `@ts-expect-error`.
 */

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** A function with two overloads; the last one takes a number. */
function double(value: string): string;
function double(value: number): number;
function double(value: string | number): string | number {
    return typeof value === "string" ? value + value : value * 2;
}

/** The same, async. */
function doubleLater(value: string): Promise<string>;
function doubleLater(value: number): Promise<number>;
async function doubleLater(value: string | number): Promise<string | number> {
    return typeof value === "string" ? value + value : value * 2;
}

/** A method that uses `this`. */
function read(this: { id: number }, step: number = 1): number {
    return this.id + step;
}

/** The same, async. */
async function readLater(
    this: { id: number },
    step: number = 1,
): Promise<number> {
    return this.id + step;
}

/** Adds up any number of values. */
function sum(...values: number[]): number {
    return values.reduce((total, value) => total + value, 0);
}

describe("types of once", () => {
    it("keeps the type of the function", () => {
        const defaulted = once((retries = 3) => retries);
        expectTypeOf(defaulted()).toEqualTypeOf<number>();
        expectTypeOf(defaulted(4)).toEqualTypeOf<number>();

        const unannotated = once((value) => value);
        // @ts-expect-error -- an unannotated parameter is `never`
        unannotated(1);

        expectTypeOf(once(sum)(1, 2)).toEqualTypeOf<number>();
        const generic = once(<Value>(value: Value) => value);
        expectTypeOf(generic("a")).toEqualTypeOf<string>();

        const owner = { id: 1, read: once(read) };
        expect(owner.read()).toBe(2);
        // @ts-expect-error -- `this` has no `id`
        once(read).call({}, 1);

        expectTypeOf(once(double)("a")).toEqualTypeOf<string>();
        expectTypeOf(once(double)(1)).toEqualTypeOf<number>();
    });
});

describe("types of memoize", () => {
    it("takes a function of one argument without getKey", () => {
        const defaulted = memoize((retries = 3) => retries);
        expectTypeOf(defaulted()).toEqualTypeOf<number>();
        expectTypeOf(defaulted(4)).toEqualTypeOf<number>();

        const unannotated = memoize((value) => value);
        // @ts-expect-error -- an unannotated parameter is `never`
        unannotated(1);

        const generic = memoize(<Value>(value: Value) => value);
        expectTypeOf(generic("a")).toEqualTypeOf<string>();

        const owner = { id: 1, read: memoize(read) };
        expect(owner.read(2)).toBe(3);

        expectTypeOf(memoize(double)("a")).toEqualTypeOf<string>();
        expectTypeOf(memoize((value?: number) => value)()).toEqualTypeOf<
            number | undefined
        >();
        expect([1, 2].map(memoize((value: number) => -value))).toEqual([
            -1, -2,
        ]);
    });

    it("refuses a second or a rest parameter without getKey", () => {
        const format = (value: number, digits = 2) => value.toFixed(digits);
        const pad = (value: string, width?: number) => value.padStart(width!);

        /** Only type checked: `memoize` throws for some of these. */
        function refuse(): void {
            // @ts-expect-error -- a defaulted second parameter needs a getKey
            memoize(format);
            // @ts-expect-error -- an optional second parameter needs a getKey
            memoize(pad);
            // @ts-expect-error -- rest parameters need a getKey
            memoize(sum);
            // @ts-expect-error -- and so does one before rest parameters
            memoize((first: number, ...rest: number[]) => first + rest.length);
        }

        expect(refuse).toBeTypeOf("function");
    });

    it("takes any function with getKey", () => {
        const format = memoize({
            run: (value: number, digits = 2) => value.toFixed(digits),
            getKey: (value, digits) => `${value},${digits}`,
        });
        expect([format(1), format(1, 4)]).toEqual(["1.00", "1.0000"]);

        const total = memoize({ run: sum, getKey: (...values) => `${values}` });
        expect(total(1, 2)).toBe(3);

        const owner = {
            id: 1,
            read: memoize({
                run: read,
                getKey: function (step) {
                    return this.id + (step ?? 1);
                },
            }),
        };
        expect(owner.read()).toBe(2);
    });
});

describe("types of memoizeLatest", () => {
    it("keeps the type of the function", () => {
        const defaulted = memoizeLatest((retries = 3) => retries);
        expectTypeOf(defaulted()).toEqualTypeOf<number>();

        const unannotated = memoizeLatest((value) => value);
        // @ts-expect-error -- an unannotated parameter is `never`
        unannotated(1);

        expectTypeOf(memoizeLatest(sum)(1, 2)).toEqualTypeOf<number>();
        const generic = memoizeLatest(<Value>(value: Value) => value);
        expectTypeOf(generic("a")).toEqualTypeOf<string>();

        const owner = { id: 1, read: memoizeLatest(read) };
        expect(owner.read()).toBe(2);

        expectTypeOf(memoizeLatest(double)("a")).toEqualTypeOf<string>();
    });
});

describe("types of debounceAsync", () => {
    it("keeps the type of the function", () => {
        const defaulted = debounceAsync({
            run: async (query: string, limit = 10) => query.slice(0, limit),
            wait: 1,
        });
        expectTypeOf(defaulted("a")).toEqualTypeOf<Promise<string>>();
        expectTypeOf(defaulted("a", 2)).toEqualTypeOf<Promise<string>>();

        const unannotated = debounceAsync({
            run: async (value) => value,
            wait: 1,
        });
        // @ts-expect-error -- an unannotated parameter is `never`
        void unannotated(1);

        const rest = debounceAsync({
            run: async (...values: number[]) => values.length,
            wait: 1,
        });
        expectTypeOf(rest(1, 2)).toEqualTypeOf<Promise<number>>();

        const generic = debounceAsync({
            run: async <Value>(value: Value) => value,
            wait: 1,
        });
        expectTypeOf(generic("a")).toEqualTypeOf<Promise<string>>();

        const owner = {
            id: 1,
            read: debounceAsync({ run: readLater, wait: 1 }),
        };
        expectTypeOf(owner.read()).toEqualTypeOf<Promise<number>>();

        const overloaded = debounceAsync({ run: doubleLater, wait: 1 });
        expectTypeOf(overloaded("a")).toEqualTypeOf<Promise<string>>();
    });
});

describe("types of debounce and throttle", () => {
    it("keeps the parameter types of a defaulted parameter", () => {
        const run = (query: string, limit: number) => query.slice(0, limit);
        const later = debounce({
            run: (query: string, limit = 10) => run(query, limit),
            wait: 1,
        });
        const steady = throttle({
            run: (query: string, limit = 10) => run(query, limit),
            interval: 1,
        });
        const framed = throttleByAnimationFrame((query: string, limit = 10) =>
            run(query, limit),
        );

        later("a");
        later("a", 2);
        // @ts-expect-error -- the limit is a number
        later("a", "2");
        expectTypeOf(steady("a", 2)).toEqualTypeOf<string | undefined>();
        // @ts-expect-error -- the limit is a number
        steady("a", "2");
        expectTypeOf(framed("a", 2)).toEqualTypeOf<string | undefined>();
        // @ts-expect-error -- the limit is a number
        framed("a", "2");
    });

    it("types an unannotated parameter as never", () => {
        const later = debounce({ run: (value) => value, wait: 1 });
        const steady = throttle({ run: (value) => value, interval: 1 });
        const framed = throttleByAnimationFrame((value) => value);

        // @ts-expect-error -- an unannotated parameter is `never`
        later(1);
        // @ts-expect-error -- an unannotated parameter is `never`
        steady(1);
        // @ts-expect-error -- an unannotated parameter is `never`
        framed(1);
    });

    it("keeps rest parameters", () => {
        debounce({ run: sum, wait: 1 })(1, 2, 3);
        expect(throttle({ run: sum, interval: 1 })(1, 2, 3)).toBe(6);
        throttleByAnimationFrame(sum)(1, 2, 3);
    });

    it("takes a generic function without keeping it generic", () => {
        const later = debounce({
            run: <Value>(value: Value) => value,
            wait: 1,
        });
        const steady = throttle({
            run: <Value>(value: Value) => value,
            interval: 1,
        });

        later("a");
        expectTypeOf(later.flush()).toEqualTypeOf<unknown>();
        expectTypeOf(steady("a")).toEqualTypeOf<unknown>();
    });

    it("keeps this of a method", () => {
        const owner = {
            id: 1,
            later: debounce({ run: read, wait: 1 }),
            steady: throttle({ run: read, interval: 1 }),
            framed: throttleByAnimationFrame(read),
        };

        owner.later();
        expect(owner.later.flush()).toBe(2);
        expect(owner.steady(2)).toBe(3);
        owner.framed();
        expect(owner.framed.flush()).toBe(2);
        // @ts-expect-error -- `this` has no `id`
        owner.later.call({});
        owner.later.cancel();
    });

    it("keeps the last overload only", () => {
        const later = debounce({ run: double, wait: 1 });
        const steady = throttle({ run: double, interval: 1 });
        const framed = throttleByAnimationFrame(double);

        later(1);
        // @ts-expect-error -- only the last overload
        later("a");
        expectTypeOf(steady(1)).toEqualTypeOf<number | undefined>();
        framed(1);
        // @ts-expect-error -- only the last overload
        framed("a");
    });
});

describe("types of debounceByKey", () => {
    it("keeps the parameter types", () => {
        const defaulted = debounceByKey({
            run: (id: number, text = "") => `${id}${text}`,
            getKey: (id) => id,
            wait: 1,
        });
        defaulted(1);
        defaulted(1, "a");
        expectTypeOf(defaulted.flush()).toEqualTypeOf<string[]>();
        // @ts-expect-error -- the text is a string
        defaulted(1, 2);

        const unannotated = debounceByKey({
            run: (value) => value,
            getKey: () => 1,
            wait: 1,
        });
        // @ts-expect-error -- an unannotated parameter is `never`
        unannotated(1);

        debounceByKey({ run: sum, getKey: (first) => first, wait: 1 })(1, 2);

        const generic = debounceByKey({
            run: <Value>(value: Value) => value,
            getKey: (value) => value,
            wait: 1,
        });
        generic("a");
        expectTypeOf(generic.flush()).toEqualTypeOf<unknown[]>();

        const owner = {
            id: 1,
            save: debounceByKey({
                run: read,
                getKey: function () {
                    return this.id;
                },
                wait: 1,
            }),
        };
        owner.save();
        expect(owner.save.flush()).toEqual([2]);

        const overloaded = debounceByKey({
            run: double,
            getKey: (value) => value,
            wait: 1,
        });
        overloaded(1);
        // @ts-expect-error -- only the last overload
        overloaded("a");
    });
});

describe("types of collectCalls", () => {
    it("takes one item of the list", () => {
        const defaulted = collectCalls({
            run: (lines: string[], end = "") => lines.join() + end,
            wait: 1,
        });
        defaulted("a");
        // @ts-expect-error -- an item is a string
        defaulted(1);
        expectTypeOf(defaulted.flush()).toEqualTypeOf<string | undefined>();

        const unannotated = collectCalls({
            run: (items) => items.length,
            wait: 1,
        });
        unannotated(1);

        const rest = collectCalls({
            run: (...lists: number[][]) => lists.length,
            wait: 1,
        });
        rest(1);

        const generic = collectCalls({
            run: <Value>(items: Value[]) => items,
            wait: 1,
        });
        generic("a");
        expectTypeOf(generic.flush()).toEqualTypeOf<unknown[] | undefined>();

        collectCalls({
            // @ts-expect-error -- `run` is called with no `this`
            run: function (this: { name: string }, items: number[]) {
                return `${this.name}${items.length}`;
            },
            wait: 1,
        });

        function count(items: string[]): number;
        function count(items: number[]): number;
        function count(items: unknown[]): number {
            return items.length;
        }
        const overloaded = collectCalls({ run: count, wait: 1 });
        overloaded(1);
        // @ts-expect-error -- only the last overload
        overloaded("a");

        for (const collector of [defaulted, unannotated, rest, generic]) {
            collector.cancel();
        }
        overloaded.cancel();
    });
});
