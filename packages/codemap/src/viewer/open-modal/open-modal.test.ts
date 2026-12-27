// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { openModal } from "./open-modal.js";

let opener: HTMLButtonElement;
let link: HTMLAnchorElement;

beforeEach(() => {
    opener = document.createElement("button");
    link = document.createElement("a");
    link.href = "#place";
    document.body.replaceChildren(opener);
    opener.focus();
    openModal({ title: "All <b>callers</b>", content: [link] });
});

function findModal(): HTMLElement | null {
    return document.querySelector<HTMLElement>("[role=dialog]");
}

function press(key: string, shiftKey = false): KeyboardEvent {
    const event = new KeyboardEvent("keydown", {
        key,
        shiftKey,
        bubbles: true,
        cancelable: true,
    });
    document.activeElement?.dispatchEvent(event);
    return event;
}

describe("openModal", () => {
    it("has a label and takes the focus", () => {
        const modal = findModal();
        const label = modal?.getAttribute("aria-labelledby") ?? "";
        expect(document.getElementById(label)?.textContent).toBe(
            "All <b>callers</b>",
        );
        expect(modal?.querySelector("b")).toBeNull();
        expect(document.activeElement?.textContent).toBe("Close");
    });

    it("closes on Escape and gives the focus back", () => {
        press("Escape");
        expect(findModal()).toBeNull();
        expect(document.activeElement).toBe(opener);
    });

    it("keeps Tab inside, in both directions", () => {
        const close = document.activeElement;
        expect(press("Tab", true).defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(link);
        expect(press("Tab").defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(close);
        expect(press("Tab").defaultPrevented).toBe(false);
    });

    it("closes by its button, by a link in it and by a click beside it, not by a click on its text", () => {
        const reopen = (): void => {
            openModal({ title: "Again", content: [link] });
        };
        findModal()?.querySelector("h2")?.click();
        expect(findModal()).not.toBeNull();

        findModal()?.querySelector("button")?.click();
        expect(findModal()).toBeNull();

        reopen();
        link.click();
        expect(findModal()).toBeNull();

        reopen();
        findModal()?.click();
        expect(findModal()).toBeNull();
    });

    describe("when the opener is gone after a link was followed", () => {
        function renderDetails(): HTMLElement {
            const heading = document.createElement("h2");
            const sidebar = document.createElement("aside");
            sidebar.id = "right-sidebar";
            sidebar.append(heading);
            document.body.append(sidebar);
            return heading;
        }

        it("moves the focus to the heading of the details panel", () => {
            const heading = renderDetails();
            opener.remove();
            press("Escape");

            expect(document.activeElement).toBe(heading);
        });

        it("does the same when the page redraws just after the dialog closed", async () => {
            const heading = renderDetails();
            press("Escape");
            expect(document.activeElement).toBe(opener);

            opener.remove();
            await new Promise((resolve) => {
                setTimeout(resolve, 0);
            });
            expect(document.activeElement).toBe(heading);
        });

        it("falls back to the canvas when there are no details", () => {
            const canvas = document.createElement("main");
            canvas.id = "canvas";
            document.body.append(canvas);
            opener.remove();
            press("Escape");

            expect(document.activeElement).toBe(canvas);
        });

        it("leaves the focus alone when nothing is there to take it", () => {
            opener.remove();
            press("Escape");

            expect(document.activeElement).toBe(document.body);
        });
    });
});
