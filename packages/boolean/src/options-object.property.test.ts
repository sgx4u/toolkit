import {
    assertOptionsContract,
    type OptionsContractEntryType,
} from "@sgx4u/vitest-config";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
    createBoolean,
    formatBoolean,
    getBooleanWords,
    implies,
    impliesPass,
} from "./index.js";

const propertyParameters = { numRuns: 80, seed: 20_261_203 };

const optionsObjectFunctions: readonly OptionsContractEntryType[] = [
    { name: "formatBoolean", parameter: "input", call: formatBoolean },
    { name: "getBooleanWords", parameter: "input", call: getBooleanWords },
    { name: "implies", parameter: "input", call: implies },
    { name: "impliesPass", parameter: "input", call: impliesPass },
    { name: "createBoolean", parameter: "config", call: createBoolean },
];

const plainObjectArbitrary = fc.oneof(
    fc.constant({}),
    fc.constant(Object.create(null) as Record<string, unknown>),
    fc.dictionary(fc.string({ maxLength: 8 }), fc.jsonValue(), { maxKeys: 6 }),
    fc.record(
        {
            value: fc.boolean(),
            locale: fc.constantFrom("en", "fr"),
            style: fc.constantFrom("yes-no", "true-false"),
            antecedent: fc.boolean(),
            consequent: fc.boolean(),
        },
        { requiredKeys: [] },
    ),
);

/** True when `error` is the options-shape TypeError, not a later field error. */
function isShapeError(
    error: unknown,
    functionName: string,
    parameter: string,
): boolean {
    return (
        error instanceof TypeError &&
        error.message.startsWith(
            `${functionName}: expected "${parameter}" to be an object`,
        )
    );
}

describe("options must be a non-array object", () => {
    it("rejects every value that is not an object", async () => {
        await assertOptionsContract(optionsObjectFunctions);
    });

    it("does not reject a plain object for the options shape", () => {
        fc.assert(
            fc.property(plainObjectArbitrary, (input) => {
                expect(Array.isArray(input)).toBe(false);
                expect(input === null).toBe(false);
                expect(typeof input).toBe("object");

                for (const {
                    name,
                    parameter,
                    call,
                } of optionsObjectFunctions) {
                    try {
                        call(input as never);
                    } catch (error) {
                        expect(isShapeError(error, name, parameter)).toBe(
                            false,
                        );
                    }
                }
            }),
            propertyParameters,
        );
    });
});
