import { findJsonError } from "../find-json-error/find-json-error.js";
import { parseJson } from "../parse-json/parse-json.js";
import type { JsonValueType } from "../types/json-value.type.js";
import {
    blankComments,
    blankTrailingCommas,
} from "../utils/jsonc-blank.util.js";
import type { JsoncResultType } from "./parse-jsonc.type.js";

/**
 * Parses JSON with comments and trailing commas (JSONC), such as a
 * `tsconfig.json`, and says where the text is wrong.
 *
 * Line and block comments are skipped, and one comma may follow the last item
 * of an object or array. Everything else is strict JSON, so single quotes, keys
 * without quotes and hex numbers are errors, and nothing is repaired or guessed.
 * Text that is empty or holds only comments is an error, although TypeScript
 * accepts an empty `tsconfig.json`. A byte order mark at the start is skipped, a
 * `__proto__` key is dropped, and of two equal keys the last one wins. A large
 * integer is rounded, as {@link parseJson} rounds it.
 *
 * @returns `success: true` with the value, or `success: false` with the first
 * error. Its `offset`, `line` and `column` are places in the text as given,
 * comments included. A value too deeply nested for the runtime to build is an
 * error at the start of the text.
 * @example
 * parseJsonc('{\n  // Port of the server.\n  "port": 8080,\n}');
 * // { success: true, value: { port: 8080 } }
 * parseJsonc('{"port": 08080}');
 * // { success: false, error: { message: "Expected ',' or '}'", offset: 10, line: 1, column: 11 } }
 * @see {@link editJsonText} Edits the text of such a file.
 * @see {@link findJsonError} Checks strict JSON.
 */
export function parseJsonc(text: string): JsoncResultType {
    const plain = blankTrailingCommas(blankComments(text));
    const error = findJsonError(plain);
    if (error) {
        // A closed comment is blank by now, so this one has no end.
        const isOpenComment = plain.startsWith("/*", error.offset);

        return {
            success: false,
            error: isOpenComment
                ? { ...error, message: "Unterminated comment" }
                : error,
        };
    }

    // The text is JSON, so only the limit of the runtime can stop the parse.
    const value = parseJson(plain) as JsonValueType | undefined;

    return value === undefined
        ? {
              success: false,
              error: {
                  message: "The value is nested too deeply",
                  offset: 0,
                  line: 1,
                  column: 1,
              },
          }
        : { success: true, value };
}
