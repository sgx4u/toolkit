/**
 * One country rule for a tax or identity number.
 *
 * `prepare` rewrites the number after the separators and the prefix are gone.
 * `pattern` is matched against the result, and `extra` runs only on a number
 * that fits the pattern, so it need not check the shape again.
 */
export type IdRuleType = {
    id: string;
    separators: string;
    prefixes?: readonly string[];
    prepare?: (value: string) => string;
    pattern: RegExp;
    extra?: (value: string) => boolean;
};
