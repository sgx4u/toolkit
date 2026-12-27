import type { RedactTextArgumentsType } from "../redact-text/redact-text.type.js";
import type { RedactionVaultType } from "../types/redaction.type.js";

export type RedactObjectArgumentsType = Omit<
    RedactTextArgumentsType,
    "text" | "replacement" | "secretNames"
> & {
    /** The object, list or other value to copy. */
    value: unknown;
    /**
     * More key names whose values are hidden, compared like the built-in
     * ones: without case, `-`, `_` or `.`. With the secret kind on, they are
     * also hidden as query parameters and form fields inside a string. The kind
     * `"namedSecret"` also hides the values written after these names inside a
     * string.
     *
     * @defaultValue `[]`
     */
    keys?: readonly string[];
    /**
     * The text written in place of each value, or a function given the kind
     * and the value. It is used for values under secret keys, with the kind
     * `"sensitiveKey"`, and for values found in strings. With it, nothing is
     * added to the vault. A function is not called for a value under a secret
     * key that is not a string; `[REDACTED]` is written.
     *
     * @defaultValue `[REDACTED]` under a secret key, and a numbered
     * placeholder such as `[EMAIL_1]` in a string
     */
    replacement?: string | ((kind: string, value: string) => string);
};

/** One hidden value, without the value itself. */
export type RedactObjectFindingType = {
    /** `"sensitiveKey"`, a built-in kind, or the `kind` of a detector. */
    kind: string;
    /**
     * The keys and indexes that lead to the value in the copy. For a value
     * found in a key, they lead to the object that holds the key. For a value
     * inside a string that is read as JSON, they go on into the parsed JSON,
     * past the string.
     */
    path: (string | number)[];
    /** The text written in place of the value. */
    replacement: string;
    /**
     * Index of the first character in the original string, which for a value
     * inside JSON is the string found in the parsed JSON. Absent for a value
     * hidden whole because of its key.
     */
    start?: number;
    /** Index after the last character in the original string. */
    end?: number;
};

/** The copy, the values taken out of its strings and where they were. */
export type RedactObjectResultType = {
    /** A copy made of plain objects, arrays and simple values. */
    value: unknown;
    /**
     * Placeholder to original value, including the vault passed in. A value
     * hidden because of its key is not stored.
     */
    vault: RedactionVaultType;
    /**
     * One entry for each hidden value, in the order the copy was made. An
     * object held in two places is listed at the first one only.
     */
    findings: RedactObjectFindingType[];
};
