import type { CommandLineDefinitionType } from "../types/command-definition.type.js";

/** Arguments of `formatCommandHelp`. */
export type FormatCommandHelpArgumentsType = {
    /** The program, as given to `parseCommandLine`. */
    definition: CommandLineDefinitionType;
    /**
     * The command to write the help of, by its real names, such as
     * `"remote add"`. `""` is the program itself.
     *
     * @defaultValue `""`
     */
    command?: string;
    /**
     * The display columns a line may take. Below 40, or `NaN`, is 40, because
     * some terminals report 0 columns. `Infinity` does not wrap. A term, such
     * as a long option with its value name, stays on one line when it is wider.
     *
     * @defaultValue 80
     */
    width?: number;
};
