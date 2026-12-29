import type { HeaderSourceType } from "../get-rate-limit-reset/get-rate-limit-reset.type.js";

/**
 * Returns a function that reads one header by its lowercase name. A list in a
 * record is joined with `,`, as a `Headers` object joins repeated headers.
 */
export function createHeaderReader(
    headers: HeaderSourceType | Pick<Headers, "get">,
): (name: string) => string | undefined {
    if (typeof headers.get === "function") {
        const source = headers as Pick<Headers, "get">;
        return (name) => source.get(name) ?? undefined;
    }

    const values = new Map(
        Object.entries(headers as Record<string, unknown>).map(
            ([name, value]) => [name.toLowerCase(), value],
        ),
    );

    return (name) => {
        const value = values.get(name);

        return value === undefined ? undefined : String(value);
    };
}
