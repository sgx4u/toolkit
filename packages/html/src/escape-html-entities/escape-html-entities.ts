import {
    html4EntityNames,
    html5NamedCharacters,
} from "../data/html-named-characters.data.js";
import type { HtmlEntityLevelType } from "../types/html-entity-level.type.js";
import { xmlEntityNames } from "../utils/html-entities.util.js";
import type { EscapeHtmlEntitiesArgumentsType } from "./escape-html-entities.type.js";

/** The name to write for each character, by level, built on first use. */
const namesByLevel = new Map<
    HtmlEntityLevelType,
    ReadonlyMap<string, string>
>();

/**
 * Escapes characters that HTML or XML would treat as markup.
 *
 * The call takes the text itself or one arguments object. Every level
 * escapes `&`, `<`, `>`, `"` and `'`, and `"xml"` escapes nothing else.
 * `"html4"` also escapes characters outside ASCII that have an HTML 4.01
 * name, and `"html5"`, the default, those with any HTML name. Other ASCII
 * text stays as it is. A markup character without a name at the level
 * becomes a decimal reference. Nothing throws and no input is mutated.
 *
 * @example
 * escapeHtmlEntities("<") // "&lt;"
 * escapeHtmlEntities({ text: "'", level: "xml" }) // "&apos;"
 * escapeHtmlEntities({ text: "'", level: "html4" }) // "&#39;"
 * escapeHtmlEntities("é") // "&eacute;"
 * @see {@link unescapeHtmlEntities} Decodes named and numeric references.
 * @see {@link escapeHtml} Escapes only the five markup characters.
 */
export function escapeHtmlEntities(
    input: string | EscapeHtmlEntitiesArgumentsType,
): string {
    const { text, level = "html5" }: EscapeHtmlEntitiesArgumentsType =
        typeof input === "string" ? { text: input } : input;
    const names = readNames(level);

    return text.replaceAll(/[&<>"']|[^\0-\x7F]/gu, (character) => {
        const name = names.get(character);
        if (name !== undefined) return `&${name};`;

        return isMarkup(character)
            ? `&#${String(character.charCodeAt(0))};`
            : character;
    });
}

/** The name of each character that has one at `level`. */
function readNames(level: HtmlEntityLevelType): ReadonlyMap<string, string> {
    let names = namesByLevel.get(level);
    if (names === undefined) {
        names = mapCharactersToNames(
            level === "xml"
                ? [...xmlEntityNames]
                : level === "html4"
                  ? html4EntityNames
                  : Object.keys(html5NamedCharacters),
        );
        namesByLevel.set(level, names);
    }

    return names;
}

/** The best name of each single character that is escaped. */
function mapCharactersToNames(names: readonly string[]): Map<string, string> {
    const map = new Map<string, string>();
    for (const name of names) {
        const character = html5NamedCharacters[name]!;
        const isSingle = [...character].length === 1;
        const isEscaped = character > "\u007F" || isMarkup(character);
        if (!isSingle || !isEscaped) continue;

        const current = map.get(character);
        if (current === undefined || isBetterName(name, current)) {
            map.set(character, name);
        }
    }

    return map;
}

/** Whether HTML could read the character as markup. */
function isMarkup(character: string): boolean {
    return /^[&<>"']$/.test(character);
}

/** The shortest name wins, then one in lowercase, then the first by letter. */
function isBetterName(candidate: string, current: string): boolean {
    if (candidate.length !== current.length) {
        return candidate.length < current.length;
    }

    const isLowercase = candidate === candidate.toLowerCase();
    if (isLowercase !== (current === current.toLowerCase())) return isLowercase;

    return candidate < current;
}
