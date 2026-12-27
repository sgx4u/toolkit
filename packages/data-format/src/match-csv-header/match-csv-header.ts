import type {
    CsvHeaderColumnType,
    CsvHeaderMatchType,
    MatchCsvHeaderArgumentsType,
} from "./match-csv-header.type.js";

/**
 * Matches the header of an uploaded CSV file to the columns an import expects.
 *
 * Case, spaces, `_` and `-` do not matter, so `"First Name"`, `"first_name"`
 * and `"firstName"` are the same. A column is found by its name or one of its
 * aliases, and a name counts before another column's alias. When two cells
 * mean one column, the first is used and the later one is in `duplicates`.
 * Read a row's value as `row[indexes.email]`. Nothing throws and no input is
 * mutated.
 *
 * @example
 * matchCsvHeader({
 *     header: ["E-Mail Address", "Nickname"],
 *     columns: [
 *         { name: "email", aliases: ["email address"], isRequired: true },
 *         { name: "name", isRequired: true },
 *     ],
 * })
 * // { indexes: { email: 0 }, missing: ["name"], unknown: [{ header: "Nickname", index: 1 }], duplicates: [] }
 * @see {@link parseCsv} Reads the rows.
 */
export function matchCsvHeader({
    header,
    columns,
}: MatchCsvHeaderArgumentsType): CsvHeaderMatchType {
    const names = listNames(columns);
    const found = new Map<string, number>();
    const unknown: CsvHeaderMatchType["unknown"] = [];
    const duplicates: CsvHeaderMatchType["duplicates"] = [];
    for (const [index, cell] of header.entries()) {
        const name = names.get(normalizeName(cell));
        if (name === undefined) unknown.push({ header: cell, index });
        else if (found.has(name)) {
            duplicates.push({ header: cell, index, name });
        } else found.set(name, index);
    }

    return {
        indexes: Object.fromEntries(found),
        missing: columns
            .filter((column) => column.isRequired && !found.has(column.name))
            .map((column) => column.name),
        unknown,
        duplicates,
    };
}

/** The column name of every name and alias, in the form cells are compared. */
function listNames(
    columns: readonly CsvHeaderColumnType[],
): Map<string, string> {
    const names = new Map<string, string>();
    const spellings = [
        ...columns.map((column) => [column.name, column.name] as const),
        ...columns.flatMap((column) =>
            (column.aliases ?? []).map(
                (alias) => [alias, column.name] as const,
            ),
        ),
    ];
    for (const [spelling, name] of spellings) {
        const key = normalizeName(spelling);
        if (key !== "" && !names.has(key)) names.set(key, name);
    }

    return names;
}

/** A header in lower case without spaces, `_` and `-`. */
function normalizeName(text: string): string {
    return text.toLowerCase().replaceAll(/[\s_-]+/g, "");
}
