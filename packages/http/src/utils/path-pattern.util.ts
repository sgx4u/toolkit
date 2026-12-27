/** One segment of a path pattern. */
export type PathPatternSegmentType =
    | { kind: "static"; value: string }
    | { kind: "parameter"; name: string; isOptional: boolean }
    | { kind: "wildcard" };

/**
 * Reads a pattern such as `/users/:id?/*` into its segments, and throws a
 * `RangeError` that names `functionName` for a pattern that is not valid.
 *
 * @example
 * readPathPattern({ pattern: "/a/:b", functionName: "f" }) // [{ kind: "static", value: "a" }, { kind: "parameter", name: "b", isOptional: false }]
 */
export function readPathPattern({
    pattern,
    functionName,
}: {
    pattern: string;
    functionName: string;
}): PathPatternSegmentType[] {
    const fail = (): never => {
        throw new RangeError(
            `${functionName}: pattern must be a path such as /users/:id/:tab?/*, received ${pattern}`,
        );
    };
    if (pattern.includes("://") || pattern.includes("#")) fail();

    const parts = pattern.split("/").filter((part) => part !== "");
    const names = new Set<string>();

    return parts.map((part, index) => {
        if (part === "*") {
            return index === parts.length - 1 ? { kind: "wildcard" } : fail();
        }
        if (part.includes("*")) fail();
        if (!part.startsWith(":")) {
            return part.includes("?")
                ? fail()
                : { kind: "static", value: part };
        }

        const isOptional = part.endsWith("?");
        const name = part.slice(1, isOptional ? -1 : undefined);
        if (!/^[a-z_]\w*$/i.test(name) || names.has(name)) fail();
        names.add(name);

        return { kind: "parameter", name, isOptional };
    });
}
