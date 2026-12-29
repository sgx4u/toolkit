import { fitDimensions } from "../fit-dimensions/fit-dimensions.js";
import type { FittedDimensionsType } from "../fit-dimensions/fit-dimensions.type.js";
import type {
    ResizedImageType,
    ResizeImageArgumentsType,
} from "./resize-image.type.js";

/** A decoded picture of a browser. */
type BitmapType = FittedDimensionsType & { close(): void };

/** An `<img>` that is not on the page. */
type ImageElementType = {
    src: string;
    naturalWidth: number;
    naturalHeight: number;
    decode(): Promise<void>;
};

/** What is used of a drawing on a canvas. */
type DrawingType = {
    imageSmoothingQuality: string;
    fillStyle: string;
    fillRect(x: number, y: number, width: number, height: number): void;
    drawImage(
        source: object,
        x: number,
        y: number,
        width: number,
        height: number,
    ): void;
};

/** A canvas that is not on the page: an element, or one of a web worker. */
type CanvasType = FittedDimensionsType & {
    getContext(kind: "2d"): DrawingType | null;
    toBlob?(
        callback: (blob: Blob | null) => void,
        type: string,
        quality: number,
    ): void;
    convertToBlob?(options: { type: string; quality: number }): Promise<Blob>;
};

/** The parts of a browser this needs, which other runtimes lack. */
type ImageHostType = {
    createImageBitmap?: (image: Blob) => Promise<BitmapType>;
    document?: {
        createElement(name: "canvas"): CanvasType;
        createElement(name: "img"): ImageElementType;
    };
    OffscreenCanvas?: new (width: number, height: number) => CanvasType;
};

/** A picture that can be drawn. */
type DrawableType = FittedDimensionsType & {
    source: object;
    /** Frees the memory of the picture. */
    free: () => void;
};

/** The types every browser reads and most write. */
const writableTypes = ["image/jpeg", "image/png", "image/webp"];

/**
 * Makes a picture smaller in the browser, such as a photo before its upload.
 *
 * The picture keeps its shape and stands upright, as it was shown. It is never
 * made larger: one that fits the box already keeps its size and is only written
 * again, so compare `blob.size` with the original when small pictures are
 * common. The result holds none of the hidden data of a photo, such as the
 * place it was taken. Only the first image of an animation is kept.
 *
 * The answer is `undefined` when the browser cannot read the picture, as most
 * cannot read HEIC and none a broken file: send the original or tell the user.
 * Firefox reads many camera photos on a page only, not in a web worker.
 * A browser that cannot write WebP writes PNG, which `blob.type` says;
 * PNG makes photos large, so ask for JPEG when that matters. It runs on a
 * page and in a web worker. On a server, use `sharp`.
 *
 * @throws {RangeError} When a side of the box is not a finite number above 0,
 * or `quality` is not from 0 to 1.
 * @throws {Error} When it does not run in a browser, or the browser has no
 * memory left to draw or write the picture.
 *
 * @example
 * const resized = await resizeImage({ image: file, boxWidth: 1600, boxHeight: 1600 });
 * // { blob, width: 1600, height: 1200 } for a photo of 4000 by 3000
 * await upload(resized?.blob ?? file);
 * @see {@link fitDimensions} Works out only the size.
 */
export async function resizeImage({
    image,
    boxWidth,
    boxHeight,
    mimeType,
    quality = 0.8,
    background = "white",
}: ResizeImageArgumentsType): Promise<ResizedImageType | undefined> {
    if (!(quality >= 0 && quality <= 1)) {
        throw new RangeError(
            `resizeImage: quality must be a number from 0 to 1, received ${quality}`,
        );
    }

    const box = {
        ...(boxWidth !== undefined && { boxWidth }),
        ...(boxHeight !== undefined && { boxHeight }),
    };
    // A wrong box is reported for every file, also for one that is not read.
    for (const [name, value] of Object.entries(box)) {
        if (value > 0 && value < Infinity) continue;

        throw new RangeError(
            `resizeImage: ${name} must be a finite number above 0, received ${value}`,
        );
    }

    if ((globalThis as ImageHostType).createImageBitmap === undefined) {
        throw new Error(
            "resizeImage: createImageBitmap is needed, which only browsers have",
        );
    }

    const picture = await readPicture(image);
    if (picture === undefined) return undefined;

    try {
        const { width, height } = picture;
        const size = fitDimensions({ width, height, ...box });
        const type =
            mimeType ??
            (writableTypes.includes(image.type) ? image.type : "image/jpeg");
        const canvas = drawInSteps({
            picture,
            size,
            background: type === "image/jpeg" ? background : undefined,
        });

        return { blob: await writeCanvas({ canvas, type, quality }), ...size };
    } finally {
        picture.free();
    }
}

/**
 * Decodes a picture, upright. Firefox refuses many camera photos as a bitmap
 * and reads them as an `<img>`, so on a page that is tried next.
 */
async function readPicture(image: Blob): Promise<DrawableType | undefined> {
    const { createImageBitmap, document } = globalThis as ImageHostType;
    const bitmap = await createImageBitmap?.(image).catch(() => undefined);
    if (bitmap !== undefined) {
        const { width, height } = bitmap;

        return { source: bitmap, width, height, free: () => bitmap.close() };
    }
    if (document === undefined) return undefined;

    const element = document.createElement("img");
    const url = URL.createObjectURL(image);
    const free = (): void => URL.revokeObjectURL(url);
    element.src = url;
    const isRead = await element.decode().then(
        () => true,
        () => false,
    );
    const { naturalWidth: width, naturalHeight: height } = element;
    // An SVG picture may have no size of its own.
    if (isRead && width > 0 && height > 0) {
        return { source: element, width, height, free };
    }

    free();

    return undefined;
}

/** The arguments of `drawInSteps`. */
type DrawInStepsArgumentsType = {
    picture: DrawableType;
    size: FittedDimensionsType;
    background: string | undefined;
};

/**
 * Draws the picture at its new size, at most halving it at a time. A browser
 * that shrinks a photo in one step may skip pixels, which leaves rough edges.
 *
 * @throws {Error} When the browser gives no canvas to draw on.
 */
function drawInSteps({
    picture,
    size,
    background,
}: DrawInStepsArgumentsType): CanvasType {
    let { source, width, height }: Omit<DrawableType, "free"> = picture;
    for (;;) {
        const step: FittedDimensionsType = {
            width: Math.max(size.width, Math.ceil(width / 2)),
            height: Math.max(size.height, Math.ceil(height / 2)),
        };
        const canvas = createCanvas(step);
        const drawing = canvas.getContext("2d");
        if (drawing === null) {
            throw new Error("resizeImage: the browser gives no canvas to draw");
        }
        if (background !== undefined) {
            // White first, for a color that is itself see-through or unknown.
            for (const color of ["white", background]) {
                drawing.fillStyle = color;
                drawing.fillRect(0, 0, step.width, step.height);
            }
        }

        drawing.imageSmoothingQuality = "high";
        drawing.drawImage(source, 0, 0, step.width, step.height);
        if (step.width === size.width && step.height === size.height) {
            return canvas;
        }

        source = canvas;
        ({ width, height } = step);
    }
}

/** Makes a canvas: an element on a page, which every browser has. */
function createCanvas({ width, height }: FittedDimensionsType): CanvasType {
    const { document, OffscreenCanvas } = globalThis as ImageHostType;
    if (document !== undefined) {
        return Object.assign(document.createElement("canvas"), {
            width,
            height,
        });
    }
    if (OffscreenCanvas !== undefined)
        return new OffscreenCanvas(width, height);

    throw new Error(
        "resizeImage: a canvas is needed, which only browsers have",
    );
}

/** The arguments of `writeCanvas`. */
type WriteCanvasArgumentsType = {
    canvas: CanvasType;
    type: string;
    quality: number;
};

/**
 * Writes what is on the canvas as a file.
 *
 * @throws {Error} When the browser cannot.
 */
async function writeCanvas({
    canvas,
    type,
    quality,
}: WriteCanvasArgumentsType): Promise<Blob> {
    // Asked first: the worker canvas of Firefox also has an old `toBlob` that
    // takes other arguments.
    const blob =
        canvas.convertToBlob === undefined
            ? await new Promise<Blob | null>((resolve) => {
                  canvas.toBlob?.(resolve, type, quality);
              })
            : await canvas.convertToBlob({ type, quality });
    if (blob) return blob;

    throw new Error("resizeImage: the browser cannot write the picture");
}
