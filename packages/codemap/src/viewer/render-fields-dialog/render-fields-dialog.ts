import type { DetailsType } from "../create-details/create-details.type.js";
import { createElement } from "../create-element/create-element.js";
import type { ModalType } from "../open-modal/open-modal.type.js";

/**
 * Builds the dialog with the full table of a node's props or inputs, and of its
 * generic parameters with their constraint and default.
 */
export function renderFieldsDialog(details: DetailsType): ModalType {
    const { title, fields, generics } = details;
    return {
        title: `${fields.heading} of ${title}`,
        content: [
            renderTable(
                ["Name", "Type", "Optional", "Constraint", "Meaning"],
                fields.items.map((field) => [
                    field.name,
                    code(field.type),
                    field.optional === true ? "yes" : "",
                    code(field.constraint),
                    field.text ?? "",
                ]),
            ),
            ...(generics.length === 0
                ? []
                : [
                      createElement("h3", {}, "Generic parameters"),
                      renderTable(
                          ["Name", "Constraint", "Default"],
                          generics.map((generic) => [
                              generic.name,
                              code(generic.constraint),
                              code(generic.default),
                          ]),
                      ),
                  ]),
        ],
    };
}

/** Text as code; empty without text. */
function code(text: string | undefined): HTMLElement | string {
    return text === undefined ? "" : createElement("code", {}, text);
}

/** A table whose first cell of each row is its heading. */
function renderTable(
    headings: readonly string[],
    rows: ReadonlyArray<ReadonlyArray<HTMLElement | string>>,
): HTMLElement {
    return createElement(
        "table",
        {},
        createElement(
            "thead",
            {},
            createElement(
                "tr",
                {},
                ...headings.map((heading) =>
                    createElement("th", { scope: "col" }, heading),
                ),
            ),
        ),
        createElement(
            "tbody",
            {},
            ...rows.map(([name = "", ...cells]) =>
                createElement(
                    "tr",
                    {},
                    createElement("th", { scope: "row" }, name),
                    ...cells.map((cell) => createElement("td", {}, cell)),
                ),
            ),
        ),
    );
}
