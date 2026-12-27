import cytoscape from "cytoscape";
import { expect, it } from "vitest";
import { createCanvasStyle } from "./create-canvas-style.js";

it("draws nodes in their group's colour with their card, and ghosts dashed", () => {
    const card = "data:image/svg+xml,card";
    const core = cytoscape({
        headless: true,
        styleEnabled: true,
        style: createCanvasStyle(),
        elements: [
            { data: { id: "a", label: "a", card, colour: "#ff0000" } },
            {
                data: {
                    id: "b",
                    label: "b",
                    card,
                    colour: "#00ff00",
                    ghost: true,
                },
            },
        ],
    });
    const read = (id: string, name: string): unknown =>
        core.getElementById(id).style(name);

    expect(read("a", "border-color")).toBe("rgb(255,0,0)");
    expect(read("a", "border-style")).toBe("solid");
    expect(read("a", "background-image")).toBe(card);
    expect(read("b", "border-style")).toBe("dashed");

    core.destroy();
});
