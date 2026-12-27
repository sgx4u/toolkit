import { createElement } from "../create-element/create-element.js";
import type { StaleNoteType } from "../describe-stale-note/describe-stale-note.type.js";
import type { ModalType } from "../open-modal/open-modal.type.js";

/** Builds the dialog that says why a note is stale and what to run next. */
export function renderStaleDialog({
    changes,
    steps,
}: StaleNoteType): ModalType {
    return {
        title: "Why this note is stale",
        content: [
            ...changes.map(({ hash, reviewed, current, reason }) =>
                createElement(
                    "p",
                    {},
                    `${reason} `,
                    createElement("code", {}, hash),
                    " was ",
                    createElement("code", {}, reviewed),
                    " and is now ",
                    createElement("code", {}, current),
                    ".",
                ),
            ),
            createElement("h3", {}, "What to do"),
            createElement(
                "p",
                {},
                "If your codemap scripts pass --config, add it to each command.",
            ),
            createElement(
                "ol",
                {},
                ...steps.map(({ command, text }) =>
                    createElement(
                        "li",
                        {},
                        createElement("code", {}, command),
                        createElement("p", {}, text),
                    ),
                ),
            ),
        ],
    };
}
