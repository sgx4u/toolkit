// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { saveFile } from "./save-file.js";

let blobs: Blob[] = [];
let clicked: HTMLAnchorElement[] = [];

beforeEach(() => {
    vi.useFakeTimers();
    blobs = [];
    clicked = [];
    vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
        blobs.push(blob as Blob);
        return "blob:test";
    });
    vi.spyOn(URL, "revokeObjectURL").mockReturnValue();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
        this: HTMLAnchorElement,
    ) {
        clicked.push(this);
    });
});
afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
});

describe("saveFile", () => {
    it("clicks a link with the name and the data, outside the page", async () => {
        saveFile({ data: "é,1", name: "a b.csv", mimeType: "text/csv" });

        expect(clicked).toHaveLength(1);
        expect(clicked[0]!.download).toBe("a b.csv");
        expect(clicked[0]!.href).toBe("blob:test");
        expect(clicked[0]!.isConnected).toBe(false);
        expect(blobs[0]!.type).toBe("text/csv");
        expect(await blobs[0]!.text()).toBe("é,1");
    });

    it("keeps the type of a blob unless another is given", () => {
        const data = new Blob(["x"], { type: "image/png" });
        saveFile({ data, name: "a.png" });
        saveFile({ data, name: "a.bin", mimeType: "application/x" });
        saveFile({ data: new Blob(["x"]), name: "a" });
        saveFile({ data: new Uint8Array([1]), name: "a" });

        expect(blobs.map(({ type }) => type)).toEqual([
            "image/png",
            "application/x",
            "application/octet-stream",
            "application/octet-stream",
        ]);
    });

    it("takes bytes whose type does not say where they are", async () => {
        const data: Uint8Array = new Uint8Array([104, 105]);
        saveFile({ data, name: "a.bin" });

        expect(await blobs[0]!.text()).toBe("hi");
    });

    it("does not show its click to the page", () => {
        const hearClick = vi.fn();
        document.addEventListener("click", hearClick);
        vi.mocked(HTMLAnchorElement.prototype.click).mockImplementation(
            function (this: HTMLAnchorElement) {
                clicked.push(this);
                this.dispatchEvent(new MouseEvent("click", { bubbles: true }));
            },
        );
        saveFile({ data: "a", name: "a.txt" });
        document.removeEventListener("click", hearClick);

        expect(clicked).toHaveLength(1);
        expect(hearClick).not.toHaveBeenCalled();
    });

    it("frees the data after the browser had time to read it", () => {
        saveFile({ data: "a", name: "a.txt" });
        vi.advanceTimersByTime(59_000);
        expect(URL.revokeObjectURL).not.toHaveBeenCalled();

        vi.advanceTimersByTime(1000);
        expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith(
            "blob:test",
        );
    });
});
