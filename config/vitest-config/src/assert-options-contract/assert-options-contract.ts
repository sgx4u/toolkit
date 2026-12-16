import type { OptionsContractEntryType } from "./assert-options-contract.type.js";

/**
 * Wrong options with the label the shared expected-received text gives them.
 */
const rejectedOptions: ReadonlyArray<{ value: unknown; label: string }> = [
    { value: [], label: "an array of length 0" },
    { value: [{}], label: "an array of length 1" },
    { value: ["a", 1, null], label: "an array of length 3" },
    { value: Array.from({ length: 6 }), label: "an array of length 6" },
    { value: null, label: "null" },
    { value: "", label: '""' },
    { value: "text", label: '"text"' },
    { value: 0, label: "0" },
    { value: 1, label: "1" },
    { value: Number.NaN, label: "NaN" },
    { value: true, label: "true" },
    { value: function parse() {}, label: "a function named parse" },
];

/**
 * Asserts that each function rejects options that are not an object.
 *
 * Every function is called with arrays, `null`, strings, numbers, a boolean
 * and a function. Each call must throw, or reject with, a `TypeError` whose
 * message is the shared expected-received text, such as
 * `implies: expected "input" to be an object, but received null.`
 *
 * The text is written here and not imported from a library package, because
 * a config package may not depend on one. A change to that text fails
 * this check in every package that uses it.
 *
 * @param entries - The functions of one package. Missing options are not
 * checked, because some functions allow them.
 * @throws {@link Error} On the first function that accepts a wrong value or
 * words its error differently.
 * @throws {@link RangeError} When `entries` is empty, because the check would
 * then prove nothing.
 * @example
 * await assertOptionsContract([
 *     { name: "implies", parameter: "input", call: implies },
 * ]);
 */
export async function assertOptionsContract(
    entries: readonly OptionsContractEntryType[],
): Promise<void> {
    if (entries.length === 0) {
        throw new RangeError("assertOptionsContract: the list is empty.");
    }

    for (const { name, parameter, call } of entries) {
        for (const { value, label } of rejectedOptions) {
            const expected = `${name}: expected "${parameter}" to be an object, but received ${label}.`;
            const received = await readError(call, value);
            if (
                !(received instanceof TypeError) ||
                received.message !== expected
            ) {
                throw new Error(
                    `${name} must reject ${label} with TypeError '${expected}', but ${describeOutcome(received)}.`,
                );
            }
        }
    }
}

/**
 * Returns what the call throws or rejects with, or `undefined` when it accepts
 * the value.
 */
async function readError(
    call: OptionsContractEntryType["call"],
    value: unknown,
): Promise<unknown> {
    try {
        await call(value as never);
        return undefined;
    } catch (error) {
        return error ?? "an empty error";
    }
}

function describeOutcome(received: unknown): string {
    if (received === undefined) return "it accepted the value";
    return `it threw '${String(received)}'`;
}
