import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Follows a source file's imports through the package, static, re-exported
 * and dynamic ones, and lists the npm packages they reach. Type-only
 * imports and Node built-ins are left out, since they load nothing.
 *
 * @param entry - The absolute path of the source file to start at.
 * @returns The package specifiers, in the order they are found.
 */
export async function listImportedPackages(entry: string): Promise<string[]> {
    const packages = new Set<string>();
    const seen = new Set<string>();
    const waiting = [entry];

    for (let file = waiting.pop(); file !== undefined; file = waiting.pop()) {
        if (seen.has(file)) {
            continue;
        }
        seen.add(file);
        const source = await readFile(file, "utf8");
        for (const [, specifier = ""] of source.matchAll(
            /(?:^(?:import|export)\s(?!type\s)[^;]*?\sfrom\s+|\bimport\(\s*)"([^"]+)"/gmu,
        )) {
            if (specifier.startsWith(".")) {
                waiting.push(
                    path.resolve(
                        path.dirname(file),
                        specifier.replace(/\.js$/u, ".ts"),
                    ),
                );
            } else if (!specifier.startsWith("node:")) {
                packages.add(specifier);
            }
        }
    }

    return [...packages];
}
