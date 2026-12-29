import { parseJson } from "@sgx4u/json";
import type { JsonObjectType } from "../types/json-object.type.js";

/** A value still to read, with the `@context` of the graph around it. */
type PendingType = { value: unknown; context: unknown };

/**
 * The objects of one JSON-LD block, in the order they are written. Arrays and
 * `@graph` are opened, and an object of a graph gets the outer `@context` when
 * it has none. An object that holds only `@graph` and `@context` is not
 * listed. `__proto__` keys are dropped. A block that is not JSON gives none.
 *
 * @example
 * readJsonObjects('{"@context":"c","@graph":[{"name":"a"}]}') // [{ "@context": "c", name: "a" }]
 */
export function readJsonObjects(block: string): JsonObjectType[] {
    const objects: JsonObjectType[] = [];
    // A stack, not recursion, as a page can nest arrays very deeply.
    const stack: PendingType[] = [
        { value: parseJson(block), context: undefined },
    ];
    while (stack.length > 0) {
        const { value, context } = stack.pop()!;
        if (value === null || typeof value !== "object") continue;
        if (Array.isArray(value)) {
            for (let index = value.length - 1; index >= 0; index -= 1) {
                stack.push({ value: value[index], context });
            }

            continue;
        }

        const { "@graph": graph, ...object } = value as JsonObjectType;
        const own = object["@context"] ?? context;
        const isWrapper =
            graph !== undefined &&
            Object.keys(object).every((key) => key === "@context");
        if (!isWrapper) {
            objects.push(
                own === undefined ? object : { "@context": own, ...object },
            );
        }

        stack.push({ value: graph, context: own });
    }

    return objects;
}
