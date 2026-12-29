import path from "node:path";
import { assertArgument } from "./assert.util.js";

/** The environment options of a command. */
type EnvironmentOptionsType = {
    environment?: Readonly<Record<string, string | undefined>>;
    inheritsEnvironment?: boolean;
};

/**
 * Refuses a name of the caller that no environment can hold: the system would
 * read a name with `=` as a shorter name. The message leaves out what follows
 * the `=`, which may be a value.
 *
 * @throws `RangeError` for a name that holds `=`.
 */
export function assertEnvironmentNames(
    { environment = {} }: EnvironmentOptionsType,
    functionName: string,
): void {
    const name = Object.keys(environment).find((key) => key.includes("="));
    assertArgument({
        isValid: name === undefined,
        functionName,
        argument: "environment",
        requirement: 'names without "="',
        value: `${name?.slice(0, name.indexOf("="))}=...`,
    });
}

/**
 * Builds the environment of a child. On Windows a name replaces every
 * spelling of it.
 */
export function mergeEnvironment({
    environment = {},
    inheritsEnvironment = true,
}: EnvironmentOptionsType): Record<string, string> {
    const merged = new Map<string, [string, string]>();
    for (const source of [
        inheritsEnvironment ? process.env : {},
        environment,
    ]) {
        for (const [name, value] of Object.entries(source)) {
            const key =
                process.platform === "win32" ? name.toUpperCase() : name;
            if (value === undefined) merged.delete(key);
            else merged.set(key, [name, value]);
        }
    }

    return Object.fromEntries(merged.values());
}

/** Reads a variable as the system does: on Windows in any spelling. */
export function readVariable(
    environment: Readonly<Record<string, string>>,
    name: string,
): string | undefined {
    if (process.platform !== "win32") return environment[name];
    const found = Object.keys(environment).find(
        (key) => key.toUpperCase() === name,
    );

    return found === undefined ? undefined : environment[found];
}

/**
 * Gives the path of a program of Windows itself, from the environment of this
 * process and never from that of a child.
 */
export function toSystemPath(name: string): string {
    return path.win32.join(
        // Read at run time, so no task of the build depends on it.
        // eslint-disable-next-line turbo/no-undeclared-env-vars
        process.env["SystemRoot"] ?? "C:\\Windows",
        "System32",
        name,
    );
}
