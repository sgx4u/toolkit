/** Public entry. */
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
export type { CodemapConfigError } from "./config/codemap-config-error/codemap-config-error.js";
export type { ConfigIssueType } from "./config/codemap-config-error/codemap-config-error.type.js";
