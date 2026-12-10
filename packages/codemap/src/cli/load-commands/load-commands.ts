/**
 * The commands that read the source files, in one module, so the command
 * registry loads them with a single `import()`: one lazily loaded chunk
 * holds ts-morph's users, and `codemap --help` or `loadConfig` loads none
 * of it.
 */
export { runCheckCommand } from "../check-command/check-command.js";
export { runUpdateCommand } from "../update-command/update-command.js";
