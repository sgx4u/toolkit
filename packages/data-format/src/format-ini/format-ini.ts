import type {
    FormatIniArgumentsType,
    IniInputType,
    IniInputValueType,
} from "./format-ini.type.js";

/**
 * Writes keys and sections as INI text.
 *
 * Each line is `key=value`, a blank line stands before every section, and the
 * text ends with a line break unless it is empty. A list writes its key once
 * for each item. A value that starts or ends with a space or a quote, or that
 * holds `;` or `#` after a space, is written in double quotes, so
 * {@link parseIni} gives it back with and without `inlineComments`. A section
 * name is never quoted, so one that holds `;` or `#` after a space comes back
 * only without `inlineComments`.
 *
 * INI has no escapes, so what it cannot hold is left out: a value or a name
 * with a line break, a key that is empty, holds `=` or starts with `[`, `;` or
 * `#`, and a name or key with a space at its start or end. Nothing throws and
 * no input is mutated.
 *
 * @example
 * formatIni({ values: { root: true }, sections: { "*.md": { indent_size: 2 } } }) // "root=true\n\n[*.md]\nindent_size=2\n"
 * formatIni({ values: { host: ["a", "b"], note: " x " } }) // 'host=a\nhost=b\nnote=" x "\n'
 * @see {@link parseIni} Reads an INI file.
 */
export function formatIni({
    values = {},
    sections = {},
}: FormatIniArgumentsType): string {
    const blocks = [formatValues(values)];
    for (const [name, sectionValues] of Object.entries(sections)) {
        if (isUnwritableName(name)) continue;
        blocks.push(`[${name}]\n${formatValues(sectionValues)}`);
    }

    return blocks.filter((block) => block !== "").join("\n");
}

/** Writes the lines of one section. */
function formatValues(values: IniInputType): string {
    let lines = "";
    for (const [key, value] of Object.entries(values)) {
        if (key === "" || /^[[;#]|=/.test(key) || isUnwritableName(key)) {
            continue;
        }

        const items = (
            Array.isArray(value) ? value : [value]
        ) as readonly IniInputValueType[];
        for (const item of items) {
            const text = item === null ? "" : String(item);
            if (item === undefined || /[\r\n]/.test(text)) continue;
            lines += `${key}=${needsQuotes(text) ? `"${text}"` : text}\n`;
        }
    }

    return lines;
}

/** Whether reading would change a name: a line break, or spaces around it. */
function isUnwritableName(name: string): boolean {
    return /[\r\n]/.test(name) || name.trim() !== name;
}

/** Whether a value reads back only from inside quotes. */
function needsQuotes(text: string): boolean {
    return text.trim() !== text || /^["';#]|["']$|\s[;#]/.test(text);
}
