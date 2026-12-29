import { KIND_LABELS } from "../../constants/kind-labels.constants.js";
import type { DetailsType } from "../create-details/create-details.type.js";
import { createElement } from "../create-element/create-element.js";
import type { ModalType } from "../open-modal/open-modal.type.js";

/** Builds the dialog that lists everything that uses a node, each with its summary. */
export function renderUsesDialog(
    details: DetailsType,
    findNodeAddress: (nodeId: string) => string | undefined,
): ModalType {
    return {
        title: `What uses ${details.title}`,
        content: [
            createElement(
                "ul",
                { class: "use-list" },
                ...details.usedBy.map(({ id, kind, label, summary }) => {
                    const address = findNodeAddress(id);

                    return createElement(
                        "li",
                        {},
                        address === undefined
                            ? label
                            : createElement("a", { href: address }, label),
                        " ",
                        createElement(
                            "span",
                            { class: "quiet" },
                            KIND_LABELS[kind],
                        ),
                        createElement(
                            "p",
                            summary === undefined ? { class: "quiet" } : {},
                            summary ?? "No summary yet.",
                        ),
                    );
                }),
            ),
        ],
    };
}
