import { afterEach, describe, expect, it, vi } from "vitest";
import { resizeImage } from "./resize-image.js";

/** Stands in for a browser: it notes what is drawn and written. */
function stubBrowser({ width = 4000, height = 3000, hasDrawing = true } = {}) {
    const steps: string[] = [];
    const close = vi.fn();
    vi.stubGlobal(
        "createImageBitmap",
        vi.fn(async (image: Blob) => {
            if (image.size === 0) throw new Error("cannot decode");
            return { width, height, close };
        }),
    );
    vi.stubGlobal(
        "OffscreenCanvas",
        class {
            constructor(
                readonly width: number,
                readonly height: number,
            ) {}

            getContext() {
                if (!hasDrawing) return null;
                return {
                    fillStyle: "",
                    fillRect() {
                        steps.push(`fill ${this.fillStyle}`);
                    },
                    drawImage: (
                        _image: unknown,
                        _x: number,
                        _y: number,
                        stepWidth: number,
                        stepHeight: number,
                    ) => steps.push(`${stepWidth}x${stepHeight}`),
                };
            }

            async convertToBlob({ type, quality }: BlobOptionsType) {
                return new Blob([`${type} ${quality}`], { type });
            }
        },
    );

    return { steps, close };
}

type BlobOptionsType = { type: string; quality: number };

const photo = new Blob(["x"], { type: "image/jpeg" });

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

/** Adds a page to the stubbed browser. Its `<img>` reads what it is told to. */
function stubPage({ size = [40, 30], canWrite = true } = {}) {
    const { OffscreenCanvas } = globalThis as unknown as {
        OffscreenCanvas: new (width: number, height: number) => object;
    };
    const revoke = vi.spyOn(URL, "revokeObjectURL");
    vi.stubGlobal("document", {
        createElement: (name: string) =>
            name === "img"
                ? {
                      naturalWidth: size[0] ?? 0,
                      naturalHeight: size[1] ?? 0,
                      decode: async () => {
                          if (size.length === 0) throw new Error("broken");
                      },
                  }
                : Object.assign(new OffscreenCanvas(0, 0), {
                      convertToBlob: undefined,
                      toBlob: (
                          callback: (blob: Blob | null) => void,
                          type: string,
                      ) =>
                          callback(
                              canWrite ? new Blob(["page"], { type }) : null,
                          ),
                  }),
    });

    return { revoke };
}

describe("resizeImage", () => {
    it("fits the picture in the box and says its size", async () => {
        const { close } = stubBrowser();
        const result = await resizeImage({
            image: photo,
            boxWidth: 1600,
            boxHeight: 1600,
        });

        expect(result).toMatchObject({ width: 1600, height: 1200 });
        expect(await result?.blob.text()).toBe("image/jpeg 0.8");
        expect(close).toHaveBeenCalledOnce();
    });

    it("at most halves the picture in one step", async () => {
        const { steps } = stubBrowser();
        await resizeImage({
            image: new Blob(["x"], { type: "image/png" }),
            boxWidth: 600,
        });

        expect(steps).toEqual(["2000x1500", "1000x750", "600x450"]);
    });

    it("ends for a picture that is one pixel high", async () => {
        const { steps } = stubBrowser({ width: 5000, height: 1 });
        const result = await resizeImage({ image: photo, boxWidth: 1 });

        expect(result).toMatchObject({ width: 1, height: 1 });
        expect(steps.at(-1)).toBe("1x1");
    });

    it("does not make a picture larger", async () => {
        stubBrowser({ width: 300, height: 200 });

        expect(
            await resizeImage({ image: photo, boxWidth: 1600 }),
        ).toMatchObject({ width: 300, height: 200 });
        expect(await resizeImage({ image: photo })).toMatchObject({
            width: 300,
            height: 200,
        });
    });

    it.each([
        ["image/png", "image/png"],
        ["image/webp", "image/webp"],
        ["image/gif", "image/jpeg"],
        ["", "image/jpeg"],
    ])("writes %j as %s", async (type, expected) => {
        stubBrowser();
        const image = new Blob(["x"], { type });

        expect((await resizeImage({ image }))?.blob.type).toBe(expected);
    });

    it("writes the type and quality asked for", async () => {
        stubBrowser();
        const result = await resizeImage({
            image: photo,
            mimeType: "image/webp",
            quality: 0,
        });

        expect(await result?.blob.text()).toBe("image/webp 0");
    });

    it("paints the background for JPEG only", async () => {
        const { steps } = stubBrowser({ width: 10, height: 10 });
        await resizeImage({ image: photo, background: "red" });
        expect(steps).toEqual(["fill white", "fill red", "10x10"]);

        steps.length = 0;
        await resizeImage({ image: photo, mimeType: "image/png" });
        expect(steps).toEqual(["10x10"]);
    });

    it("gives undefined for a picture the browser cannot read", async () => {
        stubBrowser();

        expect(await resizeImage({ image: new Blob([]) })).toBeUndefined();
    });

    it("frees the picture when there is no canvas to draw on", async () => {
        const { close } = stubBrowser({ hasDrawing: false });

        await expect(resizeImage({ image: photo })).rejects.toThrow(
            "resizeImage: the browser gives no canvas to draw",
        );
        expect(close).toHaveBeenCalledOnce();
    });

    it.each([-0.1, 80, Number.NaN])(
        "refuses the quality %d",
        async (quality) => {
            stubBrowser();

            await expect(
                resizeImage({ image: photo, quality }),
            ).rejects.toThrow(RangeError);
        },
    );

    it("refuses a wrong box, also for a picture that cannot be read", async () => {
        stubBrowser();

        await expect(
            resizeImage({ image: new Blob([]), boxWidth: 0 }),
        ).rejects.toThrow(
            new RangeError(
                "resizeImage: boxWidth must be a finite number above 0, received 0",
            ),
        );
        await expect(
            resizeImage({ image: photo, boxHeight: Infinity }),
        ).rejects.toThrow(/^resizeImage: boxHeight must be/u);
    });

    it("does not call the old toBlob of a worker canvas", async () => {
        stubBrowser();
        const { OffscreenCanvas } = globalThis as unknown as {
            OffscreenCanvas: { prototype: object };
        };
        const toBlob = vi.fn();
        Object.assign(OffscreenCanvas.prototype, { toBlob });

        expect(await resizeImage({ image: photo })).toBeDefined();
        expect(toBlob).not.toHaveBeenCalled();
    });

    it("uses a canvas of the page when there is one", async () => {
        stubBrowser();
        stubPage();
        const result = await resizeImage({ image: photo, boxWidth: 400 });

        expect(result).toMatchObject({ width: 400, height: 300 });
        expect(await result?.blob.text()).toBe("page");
    });

    it("reads a photo as an img when it is refused as a bitmap", async () => {
        const { steps } = stubBrowser();
        const { revoke } = stubPage();
        const image = new Blob([], { type: "image/jpeg" });
        const result = await resizeImage({ image, boxWidth: 20 });

        expect(result).toMatchObject({ width: 20, height: 15 });
        expect(steps.at(-1)).toBe("20x15");
        expect(revoke).toHaveBeenCalledOnce();
    });

    it.each([[[]], [[0, 0]]])(
        "gives undefined when an img has the size %j",
        async (size) => {
            stubBrowser();
            const { revoke } = stubPage({ size });

            expect(await resizeImage({ image: new Blob([]) })).toBeUndefined();
            expect(revoke).toHaveBeenCalledOnce();
        },
    );

    it("rejects when the browser cannot write the picture", async () => {
        const { close } = stubBrowser();
        stubPage({ canWrite: false });

        await expect(resizeImage({ image: photo })).rejects.toThrow(
            "resizeImage: the browser cannot write the picture",
        );
        expect(close).toHaveBeenCalledOnce();
    });

    it("says that it needs a browser", async () => {
        await expect(resizeImage({ image: photo })).rejects.toThrow(
            "which only browsers have",
        );
    });
});
