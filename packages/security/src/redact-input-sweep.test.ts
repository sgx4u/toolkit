import { describe, expect, it } from "vitest";
import * as redactPackage from "./topics/redact.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may only return. Any
 * throw fails, and every argument is frozen so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, object> = {
    anonymizeIpAddress: {
        text: "10.0.0.1",
        ipv4PrefixLength: 24,
        ipv6PrefixLength: 48,
    },
    createRedactionStream: {
        phoneCountries: ["IN"],
        nationalIdCountries: ["BR", "GB"],
    },
    createRestorationStream: { vault: {} },
    createValueDetector: { kind: "name", values: ["Jane"] },
    maskCreditCard: { text: "Hello", unmaskedEndLength: 4 },
    maskEmail: {
        text: "jane@example.com",
        maskCharacter: "*",
        unmaskedLocalLength: 1,
        unmaskedDomain: true,
    },
    maskPhoneNumber: { text: "Hello", unmaskedEndLength: 4 },
    maskString: {
        text: "Hello",
        unmaskedStartLength: 1,
        unmaskedEndLength: 1,
    },
    redactObject: { value: "Hello", keys: ["pin"] },
    redactSecrets: {
        text: "Hello",
        replacement: "***",
        isFindingNamedSecrets: true,
        secretNames: ["pin"],
    },
    redactText: {
        text: "Hello",
        kinds: ["email", "phoneNumber", "namedSecret"],
        phoneCountries: ["IN"],
        nationalIdCountries: ["BR"],
        secretNames: ["pin"],
        replacement: "***",
        vault: {},
    },
    redactUrl: { url: "Hello", parameters: ["pin"], replacement: "***" },
    restoreText: { text: "Hello", vault: {} },
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
];
const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];

const bareStringFunctions = new Set([
    "anonymizeIpAddress",
    "maskCreditCard",
    "maskEmail",
    "maskPhoneNumber",
    "maskString",
    "redactSecrets",
    "redactText",
    "redactUrl",
]);

const functionNames = Object.entries(redactPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns for ordinary and awkward input",
        (name) => {
            const call = (
                redactPackage as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const argument of listArguments(
                name,
                ordinaryArguments[name]!,
            )) {
                call(argument);
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(name: string, ordinary: object): unknown[] {
    const variants: unknown[] = [ordinary];
    for (const [field, value] of Object.entries(ordinary)) {
        for (const awkward of listAwkwardValues(value)) {
            variants.push({ ...ordinary, [field]: awkward });
        }
    }
    if (bareStringFunctions.has(name)) variants.push(...awkwardTexts);

    return variants.map((variant) => freezeDeep(variant));
}

/** Awkward forms of one value, chosen from its kind. */
function listAwkwardValues(value: unknown): unknown[] {
    if (typeof value === "string") return awkwardTexts;
    if (typeof value === "number") return awkwardNumbers;
    if (Array.isArray(value)) return [[], [""], ["\uD800"]];

    return [];
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
