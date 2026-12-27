import { createElement } from "../create-element/create-element.js";
import type { ModalType } from "./open-modal.type.js";

const FOCUSABLE = "a[href], button, input, [tabindex='0']";

/** Opens a dialog over the page. */
export function openModal(options: ModalType): void {
    const opener = document.activeElement;
    const close = createElement(
        "button",
        { type: "button", class: "quiet-button" },
        "Close",
    );
    const modal = createElement(
        "dialog",
        { class: "modal", role: "dialog", "aria-labelledby": "modal-title" },
        createElement(
            "header",
            {},
            createElement("h2", { id: "modal-title" }, options.title),
            close,
        ),
        // A long table scrolls with the arrow keys only when it can have the focus.
        createElement(
            "div",
            { class: "modal-content", tabindex: "0" },
            ...options.content,
        ),
    );

    modal.addEventListener("close", () => {
        modal.remove();
        if (opener instanceof HTMLElement) {
            returnFocus(opener);
            // A link's address change draws the page after this event, so look again then.
            setTimeout(() => {
                if (!opener.isConnected) {
                    returnFocus(opener);
                }
            }, 0);
        }
    });
    modal.addEventListener("click", ({ target }) => {
        // The dialog itself is the target only outside its header and content.
        if (
            target === modal ||
            target === close ||
            (target instanceof Element && target.closest("a") !== null)
        ) {
            modal.close();
        }
    });
    modal.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            event.preventDefault();
            modal.close();
        }
        if (event.key === "Tab") {
            keepFocusInside(modal, event);
        }
    });

    document.body.append(modal);
    modal.showModal();
    close.focus();
}

/**
 * Gives the focus back to what opened the dialog, or to the page when it is
 * gone.
 */
function returnFocus(opener: HTMLElement): void {
    if (opener.isConnected) {
        opener.focus();
        return;
    }

    const stable =
        document.querySelector<HTMLElement>("#right-sidebar h2") ??
        document.getElementById("canvas");
    if (stable !== null) {
        stable.tabIndex = -1;
        stable.focus();
    }
}

/** Without this, Tab after the last element would go to the browser's own buttons. */
function keepFocusInside(modal: HTMLElement, event: KeyboardEvent): void {
    const elements = [...modal.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const [first, last] = [elements[0], elements.at(-1)];
    const [edge, target] = event.shiftKey ? [first, last] : [last, first];

    if (document.activeElement === edge) {
        event.preventDefault();
        target?.focus();
    }
}
