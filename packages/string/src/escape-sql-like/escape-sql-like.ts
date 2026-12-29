import { readTextArguments } from "../utils/arguments.util.js";
import type { EscapeSqlLikeArgumentsType } from "./escape-sql-like.type.js";

/**
 * Escapes text so it can sit inside a SQL `LIKE` pattern.
 *
 * The call takes the bare text or one arguments object. `%`, `_`, `[` and the
 * escape character are each prefixed with the escape character, which defaults
 * to `\`. `[` is escaped because SQL Server treats `[...]` as a set; an escaped
 * `[` is a literal `[` in PostgreSQL, MySQL and SQLite too. The query must name
 * the escape character, as in `LIKE ? ESCAPE '\'`, for SQLite and for
 * portability. An `escapeCharacter` that is not exactly one character is
 * treated as `\`, so the result never matches more than the text. Nothing
 * throws and no input is mutated.
 *
 * @example
 * escapeSqlLike("100%") // "100\\%"
 * escapeSqlLike({ text: "a_b", escapeCharacter: "!" }) // "a!_b"
 * escapeSqlLike("a[b]") // "a\\[b]"
 * @see {@link escapeRegExp} Escapes text for a regular expression.
 */
export function escapeSqlLike(
    input: string | EscapeSqlLikeArgumentsType,
): string {
    const { text, escapeCharacter = "\\" } =
        readTextArguments<EscapeSqlLikeArgumentsType>(input);
    const escape = [...escapeCharacter].length === 1 ? escapeCharacter : "\\";
    let result = "";
    for (const character of text) {
        if (
            character === escape ||
            character === "%" ||
            character === "_" ||
            character === "["
        ) {
            result += escape;
        }

        result += character;
    }

    return result;
}
