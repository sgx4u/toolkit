import type { RedactionVaultType } from "../types/redaction.type.js";

export type CreateRestorationStreamArgumentsType = {
    /**
     * Placeholder to original value. It is read as text passes, so the vault
     * of a redaction stream can be given while it still fills.
     */
    vault: RedactionVaultType;
};
