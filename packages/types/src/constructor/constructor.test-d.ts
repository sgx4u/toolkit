/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { Constructor } from "../index.js";

describe("Constructor", () => {
    class Plain {
        readonly id?: number;
    }
    class Named {
        constructor(readonly name: string) {}
    }
    abstract class _Base {}

    it("takes every concrete class", () => {
        expectTypeOf<typeof Plain>().toExtend<Constructor>();
        expectTypeOf<typeof Named>().toExtend<Constructor<Named>>();
        expectTypeOf<typeof _Base>().not.toExtend<Constructor>();
    });

    it("types the arguments", () => {
        type Make = Constructor<Named, [string]>;
        expectTypeOf<ConstructorParameters<Make>>().toEqualTypeOf<[string]>();
        expectTypeOf<InstanceType<Make>>().toEqualTypeOf<Named>();
        expectTypeOf<typeof Named>().toExtend<Make>();
        expectTypeOf<typeof Named>().not.toExtend<
            Constructor<Named, [number]>
        >();
    });

    it("keeps any, never, unions and index signatures of the instance", () => {
        expectTypeOf<InstanceType<Constructor<any>>>().toBeAny();
        expectTypeOf<InstanceType<Constructor<never>>>().toBeNever();
        expectTypeOf<InstanceType<Constructor<Plain | Named>>>().toEqualTypeOf<
            Plain | Named
        >();
        type Row = { [key: string]: unknown };
        expectTypeOf<InstanceType<Constructor<Row>>>().toEqualTypeOf<Row>();
    });
});
