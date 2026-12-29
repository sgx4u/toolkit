import { parseJson } from "@sgx4u/json";
import type { ProblemDetailsType } from "../to-problem-details/to-problem-details.type.js";

/** The standard members and the kind of value each holds. */
const memberKinds: Readonly<Record<string, "string" | "number">> = {
    type: "string",
    title: "string",
    status: "number",
    detail: "string",
    instance: "string",
};

/**
 * Reads a problem details body (RFC 9457), or returns `undefined`.
 *
 * It takes the body as text or as parsed JSON. A standard member of the wrong
 * kind is left out, as the RFC asks, and other members are kept. A body that
 * is not a JSON object, or has no standard member of the right kind, gives
 * `undefined`. Nothing throws and nothing is mutated.
 *
 * @example
 * parseProblemDetails('{"title":"Not Found","status":404}') // { title: "Not Found", status: 404 }
 * parseProblemDetails({ message: "nope" }) // undefined
 * parseProblemDetails("<html>") // undefined
 * @see {@link toProblemDetails} Writes one.
 */
export function parseProblemDetails(
    body: unknown,
): ProblemDetailsType | undefined {
    const value = typeof body === "string" ? parseJson(body) : body;
    if (typeof value !== "object" || value === null) return undefined;

    let hasStandardMember = false;
    const members = Object.entries(value).filter(([name, member]) => {
        if (!Object.hasOwn(memberKinds, name)) return true;
        const isRightKind = typeof member === memberKinds[name];
        hasStandardMember ||= isRightKind;

        return isRightKind;
    });

    return hasStandardMember ? Object.fromEntries(members) : undefined;
}
