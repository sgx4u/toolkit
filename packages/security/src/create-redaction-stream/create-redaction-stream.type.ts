import type { RedactTextArgumentsType } from "../redact-text/redact-text.type.js";
import type { RedactionVaultType } from "../types/redaction.type.js";

/** The options of `redactText`, without the text. */
export type CreateRedactionStreamArgumentsType = Omit<
    RedactTextArgumentsType,
    "text"
>;

/** A redacting stream and the vault it fills. */
export type RedactionStreamType = {
    /** Takes chunks of text and gives redacted chunks. */
    stream: TransformStream<string, string>;
    /** Placeholder to original value. It grows as text passes. */
    vault: RedactionVaultType;
};
