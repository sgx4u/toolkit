import { appendFile } from "node:fs/promises";
import path from "node:path";
import { checkMap } from "../../check/check-map/check-map.js";
import {
    countErrors,
    formatFindingsMarkdown,
    formatFindingsText,
} from "../../check/format-findings/format-findings.js";
import { loadConfig } from "../../config/load-config/load-config.js";
import type { CliCommandContextType } from "../command-registry/command-registry.type.js";
import type { ExitCodeType } from "../run-cli/run-cli.type.js";
import {
    formatOption,
    toRelativePath,
} from "../../utils/format-option.util.js";

type CheckArgumentsType = { format: "text" | "markdown"; strict: boolean };

/**
 * Runs `codemap check [--format text|markdown] [--strict]`: compares the
 * committed facts and notes with the code, never writing to either, and prints
 * every finding with `checkMap`'s severities.
 */
export async function runCheckCommand(
    context: CliCommandContextType,
): Promise<ExitCodeType> {
    const { argv, stdout, stderr, cwd, env, configPath } = context;
    const parsed = parseCheckArguments(argv);
    if (typeof parsed === "string") {
        stderr.write(`codemap check: ${parsed}\n`);
        return 2;
    }

    const config = await loadConfig({ configPath });
    const findings = await checkMap({
        config,
        strict: parsed.strict,
        configOption: formatOption(
            "--config",
            context.isConfigPathGiven
                ? toRelativePath(cwd, configPath)
                : undefined,
        ),
        warn: (message) => {
            stderr.write(`codemap check: warning: ${message}\n`);
        },
    });

    if (parsed.format === "markdown") {
        const markdown = formatFindingsMarkdown(findings);
        stdout.write(markdown);
        const summaryFile = env["GITHUB_STEP_SUMMARY"];
        if (summaryFile !== undefined && summaryFile !== "") {
            await appendFile(path.resolve(cwd, summaryFile), markdown);
        }
    } else {
        stdout.write(formatFindingsText(findings));
    }

    return countErrors(findings) > 0 ? 1 : 0;
}

/** The parsed arguments, or a message saying what is wrong with them. */
function parseCheckArguments(
    argv: readonly string[],
): CheckArgumentsType | string {
    const parsed: CheckArgumentsType = { format: "text", strict: false };
    for (let index = 0; index < argv.length; index += 1) {
        const argument = argv[index] ?? "";
        if (argument === "--strict") {
            parsed.strict = true;
            continue;
        }

        let value: string | undefined;
        if (argument === "--format") {
            index += 1;
            value = argv[index];
        } else if (argument.startsWith("--format=")) {
            value = argument.slice("--format=".length);
        } else {
            return `unexpected argument "${argument}". It takes --format text|markdown and --strict.`;
        }
        if (value !== "text" && value !== "markdown") {
            return `--format must be "text" or "markdown".`;
        }

        parsed.format = value;
    }

    return parsed;
}
