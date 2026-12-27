import type { RedactionVaultType } from "../types/redaction.type.js";

export type RestoreTextArgumentsType = {
    /** The text that holds placeholders. */
    text: string;
    /** Placeholder to original value, as `redactText` returns it. */
    vault: RedactionVaultType;
};
