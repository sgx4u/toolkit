import { readTextArguments } from "../utils/arguments.util.js";
import { createCsvReader, readCsvDelimiter } from "../utils/csv.util.js";
import type {
    CsvProblemType,
    FindCsvProblemsArgumentsType,
} from "./find-csv-problems.type.js";

/**
 * Lists what is wrong in a CSV file, so a user can fix it before an import.
 *
 * The call takes the bare text or one arguments object, and the first row is
 * the header, or with `skipBlankLines: true` the first line that is not blank.
 * It reports a row with too many or too few cells, a quote that is never
 * closed, text after a closing quote, and an empty or repeated header name.
 * Problems come in the order of the file. Blank lines are not reported when the
 * header has two names or more, as `parseCsv` skips them. A row with an
 * unclosed quote gets no cell count problem, as the quote is the cause. Text
 * with no problem, and empty text, give `[]`. Nothing throws.
 *
 * @example
 * findCsvProblems("name,city\nAda\n")
 * // [{ type: "missing-cells", line: 2, row: 2, column: 2, cellCount: 1, expectedCellCount: 2 }]
 * findCsvProblems('name,name\n"Ada"x,London')
 * // [{ type: "duplicate-header", line: 1, row: 1, column: 2 }, { type: "text-after-quote", line: 2, row: 2, column: 1 }]
 * @see {@link parseCsv} Reads the file anyway, as far as it can.
 */
export function findCsvProblems(
    input: string | FindCsvProblemsArgumentsType,
): CsvProblemType[] {
    const {
        text,
        delimiter = ",",
        skipBlankLines = false,
    } = readTextArguments<FindCsvProblemsArgumentsType>(input);
    const problems: CsvProblemType[] = [];
    let headerCount: number | undefined;
    let rowNumber = 0;
    let isUnclosed = false;
    const reader = createCsvReader({
        delimiter: readCsvDelimiter(delimiter),
        onProblem: (problem) => {
            isUnclosed ||= problem.type === "unclosed-quote";
            problems.push(problem);
        },
        onRow: (row, line, isBlankLine) => {
            rowNumber += 1;
            if (isBlankLine && skipBlankLines) return;
            if (headerCount === undefined) {
                headerCount = row.length;
                addHeaderProblems(problems, row, { line, row: rowNumber });
                return;
            }

            const isBlank = row.length === 1 && row[0] === "";
            if (row.length === headerCount || isBlank || isUnclosed) return;

            problems.push({
                type:
                    row.length < headerCount ? "missing-cells" : "extra-cells",
                line,
                row: rowNumber,
                column: Math.min(row.length, headerCount) + 1,
                cellCount: row.length,
                expectedCellCount: headerCount,
            });
        },
    });
    reader.write(text);
    reader.end();

    // A row's own problems are found while it is read, before its count.
    return problems.sort(
        (first, second) =>
            first.row - second.row || first.column - second.column,
    );
}

/** Adds the empty and repeated names of the header. */
function addHeaderProblems(
    problems: CsvProblemType[],
    header: readonly string[],
    place: { line: number; row: number },
): void {
    const seen = new Set<string>();
    for (const [index, name] of header.entries()) {
        const column = index + 1;
        if (name.trim() === "") {
            problems.push({ type: "empty-header", ...place, column });
        } else if (seen.has(name)) {
            problems.push({ type: "duplicate-header", ...place, column });
        }

        seen.add(name);
    }
}
