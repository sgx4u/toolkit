import type { ConfigIssueType } from "./codemap-config-error.type.js";

/**
 * Thrown by `loadConfig` when the config file is missing, is not JSON, or
 * breaks the config schema.
 *
 * `message` names the file and, for a schema failure, lists every issue as
 * `<key path>: <rule>`. A `codemap` command that meets this error exits `2`.
 */
export class CodemapConfigError extends Error {
    /** The absolute path of the config file. */
    readonly configPath: string;

    /** Every schema problem, in the order Zod found them. Empty when the file could not be read or parsed. */
    readonly issues: readonly ConfigIssueType[];

    /**
     * @param message - The full message, naming the file.
     * @param details - The config path and the schema issues.
     */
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
