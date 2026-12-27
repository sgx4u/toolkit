import { readTextArguments } from "../utils/text-arguments.util.js";
import type {
    ListPasswordIssuesArgumentsType,
    PasswordIssueType,
} from "./list-password-issues.type.js";

const lowercasePattern = /\p{Ll}/u;
const uppercasePattern = /\p{Lu}/u;
const numberPattern = /\p{Nd}/u;
const symbolPattern = /[^\p{L}\p{M}\p{N}\p{Z}\p{C}]/u;

/**
 * Lists the password-policy rules the text fails.
 *
 * The call takes the text itself or one arguments object, with the same
 * arguments as `isStrongPassword`. The default policy is at least 8 code
 * points, with one lowercase letter, one uppercase letter, one number and
 * one symbol. Failed rules are returned in the order `"minimum-length"`,
 * `"lowercase"`, `"uppercase"`, `"number"`, `"symbol"`. A password that
 * meets the policy gives `[]`. Passing this check is not a promise that
 * the password is hard to guess. The array is a separate copy on every
 * call. Nothing throws and no input is mutated.
 *
 * @returns The failed rules, or `[]` when the password meets the policy.
 *
 * @example
 * listPasswordIssues("Abcdef1!") // []
 * listPasswordIssues("abcdef") // ["minimum-length", "uppercase", "number", "symbol"]
 * listPasswordIssues({
 *     text: "abcdefgh",
 *     requireUppercase: false,
 *     requireNumber: false,
 *     requireSymbol: false,
 * }) // []
 * @see {@link isStrongPassword} Reports whether the same policy passes.
 * @see {@link getPasswordStrength} Estimates how guessable a password is.
 */
export function listPasswordIssues(
    input: string | ListPasswordIssuesArgumentsType,
): PasswordIssueType[] {
    const {
        text,
        minimumLength = 8,
        requireLowercase = true,
        requireUppercase = true,
        requireNumber = true,
        requireSymbol = true,
    } = readTextArguments<ListPasswordIssuesArgumentsType>(input);

    const issues: PasswordIssueType[] = [];
    if (Array.from(text).length < Math.trunc(minimumLength)) {
        issues.push("minimum-length");
    }
    if (requireLowercase && !lowercasePattern.test(text)) {
        issues.push("lowercase");
    }
    if (requireUppercase && !uppercasePattern.test(text)) {
        issues.push("uppercase");
    }
    if (requireNumber && !numberPattern.test(text)) issues.push("number");
    if (requireSymbol && !symbolPattern.test(text)) issues.push("symbol");

    return issues;
}
