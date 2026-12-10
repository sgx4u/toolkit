/**
 * Public entry. Re-exports only.
 *
 * The `codemap` command line is built from `src/cli/bin/bin.ts`, which calls
 * {@link runCli}. Code is grouped in area folders (`cli`, `config`, then
 * `extract` and the rest as later tasks add them), with one folder per
 * function inside each area. Only functions exported here get a `.md` guide
 * and a row in `FUNCTIONS.md`.
 */
export { runCli } from "./cli/run-cli/run-cli.js";
export type {
    CliOutputType,
    ExitCodeType,
    RunCliOptionsType,
} from "./cli/run-cli/run-cli.type.js";
export { loadConfig } from "./config/load-config/load-config.js";
export type {
    CodemapConfigInputType,
    CodemapConfigType,
    ConfigSeverityType,
    LoadConfigOptionsType,
    ResolvedPackageType,
} from "./config/load-config/load-config.type.js";
export { CodemapConfigError } from "./config/codemap-config-error/codemap-config-error.js";
export type { ConfigIssueType } from "./config/codemap-config-error/codemap-config-error.type.js";
