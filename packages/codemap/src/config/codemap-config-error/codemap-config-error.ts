import type { ConfigIssueType } from "./codemap-config-error.type.js";

/**
 * Thrown by `loadConfig` when the config file is missing, is not JSON, or
 * breaks the config schema.
 */
export class CodemapConfigError extends Error {
    /** The absolute path of the config file. */
    readonly configPath: string;

    /** Every schema problem, in the order Zod found them. */
    readonly issues: readonly ConfigIssueType[];

    constructor(
        message: string,
        details: { configPath: string; issues: readonly ConfigIssueType[] },
    ) {
        super(message);
        this.name = "CodemapConfigError";
        this.configPath = details.configPath;
        this.issues = details.issues;
    }
}
