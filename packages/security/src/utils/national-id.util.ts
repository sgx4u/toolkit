import { isNationalId } from "@sgx4u/validate";
import { nationalIdShapesByCountry } from "../data/national-id-shapes.data.js";
import type { NationalIdShapesType } from "../data/national-id-shapes.data.js";
import type {
    NationalIdCountryType,
    RedactionRangeType,
} from "../types/redaction.type.js";
import { atStart } from "./boundary.util.js";
import { confirmWhole, findShapes } from "./shape.util.js";

// Room for the longest label with its marks.
const labelRoom = 48;

const compiledShapes = /* @__PURE__ */ compileShapes();

/** The expression of each written form, to time them. */
export const nationalIdShapes: readonly RegExp[] =
    /* @__PURE__ */ listExpressions(compiledShapes);

/**
 * The national identity numbers of `countries` in `text`. Ranges of two
 * countries may overlap.
 *
 * @example
 * findNationalIds("CPF 123.456.789-09", ["BR"]) // [{ start: 4, end: 18 }]
 */
export function findNationalIds(
    text: string,
    countries: readonly NationalIdCountryType[],
): RedactionRangeType[] {
    return countries.flatMap((country) => {
        const { standalone, labelled } = compiledShapes[country];
        const confirm = confirmWhole((value) =>
            isNationalId({ text: value, country }),
        );
        const found = findShapes(text, standalone, confirm).filter(
            (range) => !isListItem(text, range),
        );
        if (labelled === undefined) return found;

        const afterLabel = findShapes(text, labelled.shape, confirm).filter(
            (range) =>
                !isListItem(text, range) &&
                labelled.label.test(readBefore(text, range.start)),
        );

        return [...found, ...afterLabel];
    });
}

/**
 * Whether a number written without separators stands in a list of numbers
 * without spaces, such as `1,2,3`. A number with separators of its own is
 * told apart from such a list, as in a CSV row.
 */
function isListItem(text: string, { start, end }: RedactionRangeType): boolean {
    return (
        /^[A-Za-z0-9]+$/.test(text.slice(start, end)) &&
        (/\d,$/.test(text.slice(Math.max(0, start - 2), start)) ||
            /^,\d/.test(text.slice(end, end + 2)))
    );
}

/**
 * The last `labelRoom` characters before `end`, with each run of spaces and
 * tabs read as one space.
 */
function readBefore(text: string, end: number): string {
    let before = "";
    for (let index = end - 1; index >= 0; index -= 1) {
        if (before.length === labelRoom) break;
        const character = text[index]!;
        const isSpace = character === " " || character === "\t";
        if (!isSpace) before = character + before;
        else if (!before.startsWith(" ")) before = ` ${before}`;
    }

    return before;
}

/** Adds to each form the rule that a number stands alone. */
function compileShapes(): Record<NationalIdCountryType, NationalIdShapesType> {
    return Object.fromEntries(
        Object.entries(nationalIdShapesByCountry).map(
            ([country, { standalone, labelled }]) => [
                country,
                {
                    standalone: standAlone(standalone),
                    ...(labelled && {
                        labelled: {
                            shape: standAlone(labelled.shape),
                            label: labelled.label,
                        },
                    }),
                },
            ],
        ),
    ) as Record<NationalIdCountryType, NationalIdShapesType>;
}

/**
 * Makes `shape` match only where no letter or digit touches it, and not inside
 * a longer number such as `1.5` or a range.
 */
function standAlone(shape: RegExp): RegExp {
    // The groups of `shape` keep their numbers inside a group without one.
    const source = `(?<!\\d[.-])(?:${shape.source})(?![A-Za-z0-9_]|[.-]\\d)`;

    return atStart(new RegExp(source, "g"), "\\w+");
}

/** The expressions of every country. */
function listExpressions(
    shapes: Record<NationalIdCountryType, NationalIdShapesType>,
): RegExp[] {
    return Object.values(shapes).flatMap(({ standalone, labelled }) =>
        labelled === undefined ? [standalone] : [standalone, labelled.shape],
    );
}
