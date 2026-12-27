// @vitest-environment happy-dom
import cytoscape from "cytoscape";
import type { Core } from "cytoscape";
import { beforeEach, expect, it, vi } from "vitest";
import { createNodeFocus } from "./create-node-focus.js";

const open = vi.fn<(address: string) => void>();
let core: Core;

beforeEach(() => {
    open.mockClear();
    document.body.replaceChildren();
    core = cytoscape({
        headless: true,
        styleEnabled: true,
        layout: { name: "preset", fit: false },
        style: [{ selector: "node", style: { width: 20, height: 10 } }],
        elements: [
            {
                data: { id: "a", label: "a.ts", kind: "file" },
                position: { x: 100, y: 50 },
            },
            {
                data: { id: "b", label: "toWords", kind: "function" },
                position: { x: 200, y: 50 },
            },
            {
                data: { id: "c", label: "c.ts", kind: "file" },
                position: { x: 300, y: 50 },
            },
        ],
    });
    createNodeFocus({
        core,
        container: document.body,
        findAddress: (id) => (id === "a" ? "#inside-a" : undefined),
        open,
    });
});

function readButtons(): HTMLButtonElement[] {
    return [
        ...document.querySelectorAll<HTMLButtonElement>(".node-focus button"),
    ];
}

function press(button: HTMLElement, key: string): KeyboardEvent {
    const event = new KeyboardEvent("keydown", { key, cancelable: true });
    button.dispatchEvent(event);
    return event;
}

it("gives each node a named button over it, and one Tab stop", () => {
    const buttons = readButtons();
    expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual([
        "a.ts, file",
        "toWords, function",
        "c.ts, file",
    ]);
    expect(buttons.map((button) => button.tabIndex)).toEqual([0, -1, -1]);
    expect(buttons[1]?.style.left).toBe("200px");
    expect(buttons[1]?.style.width).toBe("20px");
});

it("selects a node on click, and goes inside it on the next one", () => {
    const [first, second] = readButtons();
    second?.click();
    expect(core.getElementById("b").selected()).toBe(true);
    expect(second?.getAttribute("aria-pressed")).toBe("true");
    expect(second?.tabIndex).toBe(0);
    expect(first?.tabIndex).toBe(-1);

    second?.click();
    expect(open).not.toHaveBeenCalled();

    first?.click();
    expect(core.getElementById("b").selected()).toBe(false);
    first?.click();
    expect(open).toHaveBeenCalledExactlyOnceWith("#inside-a");
});

it("moves between nodes with the arrow, Home and End keys", () => {
    const buttons = readButtons();
    buttons[0]?.focus();
    expect(
        press(buttons[0] as HTMLElement, "ArrowRight").defaultPrevented,
    ).toBe(true);
    expect(document.activeElement).toBe(buttons[1]);
    expect(buttons.map((button) => button.tabIndex)).toEqual([-1, 0, -1]);

    press(buttons[1] as HTMLElement, "End");
    expect(document.activeElement).toBe(buttons[2]);
    press(buttons[2] as HTMLElement, "ArrowDown");
    expect(document.activeElement).toBe(buttons[2]);
    press(buttons[2] as HTMLElement, "ArrowLeft");
    expect(document.activeElement).toBe(buttons[1]);
    press(buttons[1] as HTMLElement, "Home");
    expect(document.activeElement).toBe(buttons[0]);
    press(buttons[0] as HTMLElement, "ArrowUp");
    expect(document.activeElement).toBe(buttons[0]);
    expect(press(buttons[0] as HTMLElement, "x").defaultPrevented).toBe(false);
});

it("follows the canvas, and skips hidden nodes", () => {
    const buttons = readButtons();
    core.panBy({ x: 30, y: 40 });
    expect(buttons[0]?.style.left).toBe("130px");
    expect(buttons[0]?.style.top).toBe("90px");

    core.getElementById("b").addClass("hidden");
    expect(buttons[1]?.hidden).toBe(true);
    buttons[0]?.focus();
    press(buttons[0] as HTMLElement, "ArrowRight");
    expect(document.activeElement).toBe(buttons[2]);

    core.getElementById("a").addClass("hidden");
    expect(buttons.map((button) => button.tabIndex)).toEqual([-1, -1, 0]);
});

it("brings a focused node that is out of view into view", () => {
    core.nodes()[2]?.position({ x: 5000, y: 50 });
    const center = vi.spyOn(core, "center");
    readButtons()[2]?.dispatchEvent(new FocusEvent("focus"));
    expect(center).toHaveBeenCalled();
});
