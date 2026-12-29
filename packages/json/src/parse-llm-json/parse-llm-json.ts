import { readLlmValue } from "../utils/llm-value.util.js";
import type {
    ParseLlmJsonArgumentsType,
    ParseLlmJsonResultType,
    StandardSchemaType,
} from "./parse-llm-json.type.js";

/**
 * Takes the JSON out of a model reply, repairs it, parses it and checks it.
 *
 * The value is read as {@link repairJson} reads it. A reply that was cut off
 * succeeds with what arrived and `complete: false`; a number at its very end is
 * left out, because it may have been cut. A reply with no object or array that
 * opens with a quote and never closes it reads as a cut-off string. With
 * `validate`, the value must also pass the schema. A failure resolves with a
 * `reason`; the promise never rejects, not even when the schema throws.
 *
 * @example
 * await parseLlmJson('Here: {"amount": 2}'); // { success: true, value: { amount: 2 }, complete: true }
 * await parseLlmJson("Sorry"); // { success: false, reason: "No JSON value could be read from the text." }
 */
export async function parseLlmJson<Output = unknown>(
    input: string | ParseLlmJsonArgumentsType<Output>,
): Promise<ParseLlmJsonResultType<Output>> {
    const { text, validate } =
        typeof input === "string"
            ? { text: input, validate: undefined }
            : input;
    const read = readLlmValue(text);
    if (read === undefined) {
        return {
            success: false,
            reason: "No JSON value could be read from the text.",
        };
    }

    if (validate === undefined) {
        return {
            success: true,
            value: read.value as Output,
            complete: read.isComplete,
        };
    }

    return checkValue(validate, read);
}

/** Runs the schema and turns its answer into a result. */
async function checkValue<Output>(
    schema: StandardSchemaType<Output>,
    read: { value: unknown; isComplete: boolean },
): Promise<ParseLlmJsonResultType<Output>> {
    try {
        const checked = await schema["~standard"].validate(read.value);
        if (!checked.issues) {
            return {
                success: true,
                value: checked.value,
                complete: read.isComplete,
            };
        }

        const reasons = checked.issues.map(({ message, path }) => {
            const keys = (path ?? []).map((segment) =>
                String(typeof segment === "object" ? segment.key : segment),
            );

            return keys.length ? `${keys.join(".")}: ${message}` : message;
        });
        return { success: false, reason: reasons.join("; ") };
    } catch {
        return {
            success: false,
            reason: "The schema could not check the value.",
        };
    }
}
