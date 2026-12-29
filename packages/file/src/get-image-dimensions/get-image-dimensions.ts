import {
    hasText,
    readBigEndian,
    readLittleEndian,
} from "../utils/bytes.util.js";
import { readIsoMediaType } from "../utils/iso-media.util.js";
import { isBitmap, isIcon } from "../utils/picture-header.util.js";
import type { ImageDimensionsType } from "./get-image-dimensions.type.js";

/** A box of an ISO media file: where its content starts and ends. */
type BoxType = {
    type: string;
    start: number;
    end: number;
};

/** The EXIF orientation for a quarter turn count, per kind of mirroring. */
const orientations = {
    none: [1, 8, 3, 6],
    topToBottom: [4, 5, 2, 7],
    leftToRight: [2, 7, 4, 5],
} as const;

/** CSS pixels in one unit of an SVG length. */
const pixelsPerUnit: Readonly<Record<string, number>> = {
    "": 1,
    px: 1,
    pt: 96 / 72,
    pc: 16,
    in: 96,
    cm: 96 / 2.54,
    mm: 96 / 25.4,
    q: 96 / 101.6,
};

/**
 * The most boxes read on one level, so a hostile file cannot make a huge list.
 * No property has a higher number.
 */
const maximumBoxes = 0x7fff;

/** How much of a file is searched for the root tag of an SVG. */
const svgSearchLength = 65_536;

/**
 * Reads the width and height of a picture without decoding it.
 *
 * It reads PNG, JPEG, GIF, WebP, AVIF, HEIC, BMP, ICO, TIFF and SVG. Give the
 * first bytes of the file, or all of it. The size is in the header, but a
 * camera can put tens of kilobytes of data in front of it, and an AVIF, HEIC
 * or TIFF file can keep it near the end.
 *
 * The result is the size as shown. A phone often stores a photo on its side
 * and marks it: the sides are then swapped, and `orientation` says how to turn
 * the stored pixels. The mark is read from JPEG, PNG, TIFF, AVIF and HEIC. It
 * is not read from WebP, whose mark comes after the picture data, where
 * browsers ignore it. In a PNG it counts only in front of the picture data,
 * and bytes cut before the mark give the stored size. A GIF gives the size of
 * its screen, and an ICO file its largest picture. A TIFF file gives the size
 * of its first picture.
 *
 * An SVG gives the `width` and `height` of its root tag, in CSS pixels. A
 * length in `%` or `em` is not usable. With only one usable length, the other
 * follows from the `viewBox`; with none, the size of the `viewBox` is
 * returned. The numbers of an SVG may have a fraction. Only the first 64 KiB
 * of the file is read, so an SVG whose root tag does not end within them gives
 * `undefined`.
 *
 * Anything else gives `undefined`: another format, a header that ends before
 * the size, a size of 0, or bytes that are broken. So does a BigTIFF file, the
 * TIFF variant with eight-byte offsets, although {@link detectFileType} reports
 * it as `image/tiff`. It never throws.
 *
 * @example
 * getImageDimensions(new TextEncoder().encode('<svg viewBox="0 0 24 12"/>'))
 * // { width: 24, height: 12, orientation: 1 }
 * getImageDimensions(new TextEncoder().encode("hello")) // undefined
 * @see {@link detectFileType} Tells what a file is from its content.
 */
export function getImageDimensions(
    bytes: Uint8Array,
): ImageDimensionsType | undefined {
    if (hasText(bytes, 0, "\x89PNG\r\n\x1a\n")) return readPng(bytes);
    if (hasText(bytes, 0, "\xff\xd8\xff")) return readJpeg(bytes);
    if (hasText(bytes, 0, "GIF87a") || hasText(bytes, 0, "GIF89a")) {
        return toDimensions(
            readLittleEndian(bytes, 6, 2),
            readLittleEndian(bytes, 8, 2),
        );
    }
    if (hasText(bytes, 0, "RIFF") && hasText(bytes, 8, "WEBP")) {
        return readWebp(bytes);
    }
    if (hasText(bytes, 4, "ftyp")) return readHeif(bytes);
    if (isBitmap(bytes)) return readBitmap(bytes);
    if (isIcon(bytes)) return readIcon(bytes);
    if (hasText(bytes, 0, "II*\0") || hasText(bytes, 0, "MM\0*")) {
        return readTiff(bytes);
    }

    return readSvg(bytes);
}

/** The size in the header chunk of a PNG. */
function readPng(bytes: Uint8Array): ImageDimensionsType | undefined {
    if (!hasText(bytes, 12, "IHDR")) return undefined;

    return toDimensions(
        readBigEndian(bytes, 16, 4),
        readBigEndian(bytes, 20, 4),
        readPngOrientation(bytes),
    );
}

/** The size in the frame header of a JPEG, turned by its EXIF orientation. */
function readJpeg(bytes: Uint8Array): ImageDimensionsType | undefined {
    let orientation: number | undefined;
    let position = 2;
    while (position + 4 <= bytes.length) {
        const marker = bytes[position + 1]!;
        // Pass over fill bytes and stray bytes before a marker, as decoders do.
        if (bytes[position] !== 0xff || marker === 0xff || marker === 0) {
            position += 1;
            continue;
        }
        // These markers have no length.
        if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
            position += 2;
            continue;
        }

        const length = readBigEndian(bytes, position + 2, 2);
        if (marker === 0xd9 || marker === 0xda || length < 2) return undefined;
        const isFrame =
            marker >= 0xc0 &&
            marker <= 0xcf &&
            marker !== 0xc4 &&
            marker !== 0xc8 &&
            marker !== 0xcc;
        if (isFrame) {
            return toDimensions(
                readBigEndian(bytes, position + 7, 2),
                readBigEndian(bytes, position + 5, 2),
                orientation,
            );
        }
        if (marker === 0xe1 && hasText(bytes, position + 4, "Exif\0\0")) {
            const exif = bytes.subarray(position + 10, position + 2 + length);
            orientation ??= readTiffTags(exif)?.get(274);
        }

        position += 2 + length;
    }

    return undefined;
}

/**
 * The result for a stored size: sides swapped for a picture on its side, and
 * `undefined` when a side is missing or 0.
 */
function toDimensions(
    width: number,
    height: number,
    orientation = 1,
): ImageDimensionsType | undefined {
    if (!(width > 0 && height > 0 && Number.isFinite(width * height))) {
        return undefined;
    }

    const turned = orientation >= 1 && orientation <= 8 ? orientation : 1;
    const isSideways = turned >= 5;

    return {
        width: isSideways ? height : width,
        height: isSideways ? width : height,
        orientation: turned,
    };
}

/** The size of a lossy, lossless or extended WebP. */
function readWebp(bytes: Uint8Array): ImageDimensionsType | undefined {
    if (hasText(bytes, 12, "VP8 ") && hasText(bytes, 23, "\x9d\x01\x2a")) {
        return toDimensions(
            readLittleEndian(bytes, 26, 2) & 0x3fff,
            readLittleEndian(bytes, 28, 2) & 0x3fff,
        );
    }
    if (hasText(bytes, 12, "VP8L") && bytes[20] === 0x2f) {
        const bits = readLittleEndian(bytes, 21, 4);
        return toDimensions(
            (bits % 0x4000) + 1,
            (Math.floor(bits / 0x4000) % 0x4000) + 1,
        );
    }
    if (hasText(bytes, 12, "VP8X")) {
        return toDimensions(
            readLittleEndian(bytes, 24, 3) + 1,
            readLittleEndian(bytes, 27, 3) + 1,
        );
    }

    return undefined;
}

/**
 * The size of the main picture of an AVIF or HEIC file, from the properties
 * of that picture, turned as they say.
 */
function readHeif(bytes: Uint8Array): ImageDimensionsType | undefined {
    if (!readIsoMediaType(bytes)?.startsWith("image/")) return undefined;

    const meta = readBoxes(bytes, 0, bytes.length).find(
        (box) => box.type === "meta",
    );
    if (meta === undefined) return undefined;

    // The meta box has a version and flags before its boxes.
    const boxes = readBoxes(bytes, meta.start + 4, meta.end);
    const primary = boxes.find((box) => box.type === "pitm");
    const properties = boxes.find((box) => box.type === "iprp");
    if (primary === undefined || properties === undefined) return undefined;

    const isShortId = bytes[primary.start] === 0;
    const item = readBigEndian(bytes, primary.start + 4, isShortId ? 2 : 4);
    const children = readBoxes(bytes, properties.start, properties.end);
    const container = children.find((box) => box.type === "ipco");
    if (container === undefined) return undefined;

    const wanted = children
        .filter((box) => box.type === "ipma")
        .flatMap((box) => readItemProperties(bytes, box, item));

    // A property is named by its place in the container, counted from 1.
    const all = readBoxes(bytes, container.start, container.end);

    return readPictureProperties(
        bytes,
        wanted.flatMap((number) => all[number - 1] ?? []),
    );
}

/** The size in the information header of a BMP. */
function readBitmap(bytes: Uint8Array): ImageDimensionsType | undefined {
    const headerSize = readLittleEndian(bytes, 14, 4);
    // The oldest header has two-byte sizes.
    if (headerSize === 12) {
        return toDimensions(
            readLittleEndian(bytes, 18, 2),
            readLittleEndian(bytes, 20, 2),
        );
    }

    // A negative height means that the rows are stored from the top.
    return toDimensions(
        readLittleEndian(bytes, 18, 4) | 0,
        Math.abs(readLittleEndian(bytes, 22, 4) | 0),
    );
}

/** The largest picture of an icon file. */
function readIcon(bytes: Uint8Array): ImageDimensionsType | undefined {
    const count = readLittleEndian(bytes, 4, 2);
    if (!(6 + 16 * count <= bytes.length)) return undefined;

    let width = 0;
    let height = 0;
    for (let entry = 0; entry < count; entry++) {
        const offset = 6 + 16 * entry;
        // A size of 0 stands for 256.
        const entryWidth = bytes[offset] || 256;
        const entryHeight = bytes[offset + 1] || 256;
        if (entryWidth * entryHeight > width * height) {
            width = entryWidth;
            height = entryHeight;
        }
    }

    return toDimensions(width, height);
}

/** The size of the first picture of a TIFF file. */
function readTiff(bytes: Uint8Array): ImageDimensionsType | undefined {
    const tags = readTiffTags(bytes);
    if (tags === undefined) return undefined;

    return toDimensions(tags.get(256) ?? 0, tags.get(257) ?? 0, tags.get(274));
}

/** The size that the root tag of an SVG gives. */
function readSvg(bytes: Uint8Array): ImageDimensionsType | undefined {
    const attributes = readSvgAttributes(
        new TextDecoder().decode(bytes.subarray(0, svgSearchLength)),
    );
    if (attributes === undefined) return undefined;

    let width = readSvgLength(attributes.get("width"));
    let height = readSvgLength(attributes.get("height"));
    // A size of 0 turns the picture off: the viewBox does not replace it.
    if (width === 0 || height === 0) return undefined;
    const box = readViewBox(attributes.get("viewBox"));
    if (box !== undefined) {
        const [boxWidth, boxHeight] = box;
        if (width === undefined && height === undefined) {
            width = boxWidth;
            height = boxHeight;
        }

        width ??= (height! * boxWidth) / boxHeight;
        height ??= (width * boxHeight) / boxWidth;
    }

    return toDimensions(width ?? 0, height ?? 0);
}

/** The EXIF orientation of a PNG, from a chunk before its picture data. */
function readPngOrientation(bytes: Uint8Array): number | undefined {
    let position = 8;
    while (
        position + 8 <= bytes.length &&
        !hasText(bytes, position + 4, "IDAT")
    ) {
        const length = readBigEndian(bytes, position, 4);
        if (hasText(bytes, position + 4, "eXIf")) {
            const exif = bytes.subarray(position + 8, position + 8 + length);
            return readTiffTags(exif)?.get(274);
        }

        // A chunk has its length, its type, its content and a checksum.
        position += 12 + length;
    }

    return undefined;
}

/**
 * The width, height and orientation tags of the first directory of TIFF data,
 * which is also how EXIF is stored.
 */
function readTiffTags(bytes: Uint8Array): Map<number, number> | undefined {
    const isLittle = hasText(bytes, 0, "II*\0");
    if (!isLittle && !hasText(bytes, 0, "MM\0*")) return undefined;

    const read = isLittle ? readLittleEndian : readBigEndian;
    const directory = read(bytes, 4, 4);
    const count = read(bytes, directory, 2);
    if (!(directory + 2 + 12 * count <= bytes.length)) return undefined;

    const tags = new Map<number, number>();
    for (let entry = 0; entry < count; entry++) {
        const offset = directory + 2 + 12 * entry;
        const tag = read(bytes, offset, 2);
        // Type 3 is a two-byte number and type 4 a four-byte one.
        const type = read(bytes, offset + 2, 2);
        if (
            (tag === 256 || tag === 257 || tag === 274) &&
            (type === 3 || type === 4)
        ) {
            tags.set(tag, read(bytes, offset + 8, type === 3 ? 2 : 4));
        }
    }

    return tags;
}

/**
 * The boxes that lie whole between `start` and `end`. The list stops at the
 * first one that does not.
 */
function readBoxes(bytes: Uint8Array, start: number, end: number): BoxType[] {
    const boxes: BoxType[] = [];
    let position = start;
    while (position + 8 <= end && boxes.length < maximumBoxes) {
        let size = readBigEndian(bytes, position, 4);
        let header = 8;
        if (size === 1) {
            size = readBigEndian(bytes, position + 8, 8);
            header = 16;
        }
        if (!(size >= header && position + size <= end)) break;

        const type = String.fromCharCode(
            ...bytes.subarray(position + 4, position + 8),
        );
        boxes.push({ type, start: position + header, end: position + size });
        position += size;
    }

    return boxes;
}

/** The property numbers that an association box gives to one item. */
function readItemProperties(
    bytes: Uint8Array,
    box: BoxType,
    item: number,
): number[] {
    const idLength = bytes[box.start] === 0 ? 2 : 4;
    const isWide = (bytes[box.start + 3]! & 1) !== 0;
    const count = readBigEndian(bytes, box.start + 4, 4);
    let position = box.start + 8;
    for (let entry = 0; entry < count && position < box.end; entry++) {
        const id = readBigEndian(bytes, position, idLength);
        position += idLength;
        const length = bytes[position] ?? 0;
        position += 1;
        if (id !== item) {
            position += length * (isWide ? 2 : 1);
            continue;
        }

        const numbers: number[] = [];
        for (let index = 0; index < length; index++) {
            // The top bit says whether a reader must understand the property.
            const number = isWide
                ? readBigEndian(bytes, position, 2) & 0x7fff
                : (bytes[position] ?? 0) & 0x7f;
            if (position < box.end) numbers.push(number);
            position += isWide ? 2 : 1;
        }

        return numbers;
    }

    return [];
}

/** Size, crop, turn and mirroring from the properties of a picture. */
function readPictureProperties(
    bytes: Uint8Array,
    properties: BoxType[],
): ImageDimensionsType | undefined {
    let width = 0;
    let height = 0;
    let turns = 0;
    let mirroring: keyof typeof orientations = "none";
    for (const { type, start, end } of properties) {
        if (type === "ispe" && start + 12 <= end) {
            width = readBigEndian(bytes, start + 4, 4);
            height = readBigEndian(bytes, start + 8, 4);
        } else if (type === "clap" && start + 16 <= end) {
            width = Math.round(
                readBigEndian(bytes, start, 4) /
                    readBigEndian(bytes, start + 4, 4),
            );
            height = Math.round(
                readBigEndian(bytes, start + 8, 4) /
                    readBigEndian(bytes, start + 12, 4),
            );
        } else if (type === "irot" && start < end) {
            turns = bytes[start]! & 3;
        } else if (type === "imir" && start < end) {
            mirroring =
                (bytes[start]! & 1) === 0 ? "topToBottom" : "leftToRight";
        }
    }

    return toDimensions(width, height, orientations[mirroring][turns]);
}

/**
 * The attributes of the root tag when the text is an SVG whose root tag is
 * whole. Only comments, declarations and spaces may come before it.
 */
function readSvgAttributes(text: string): Map<string, string> | undefined {
    const start = findRootTag(text);
    if (start === undefined) return undefined;

    // A tool may write the root as `<svg:svg>`.
    const tagName = /<(?:[\w-]+:)?svg(?=[\s/>])/y;
    tagName.lastIndex = start;
    if (!tagName.test(text)) return undefined;

    const attribute = /\s*([^\s=/>"']+)\s*=\s*(?:"([^"]*)"|'([^']*)')/y;
    attribute.lastIndex = tagName.lastIndex;
    const attributes = new Map<string, string>();
    let end = attribute.lastIndex;
    let match = attribute.exec(text);
    while (match !== null) {
        attributes.set(match[1]!, match[2] ?? match[3]!);
        end = attribute.lastIndex;
        match = attribute.exec(text);
    }

    const close = /\s*\/?>/y;
    close.lastIndex = end;

    return close.test(text) ? attributes : undefined;
}

/** A length in CSS pixels, or `undefined` for `%`, `em` or other text. */
function readSvgLength(value: string | undefined): number | undefined {
    const match = /^([+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)([a-z]*)$/i.exec(
        value?.trim() ?? "",
    );
    if (match === null) return undefined;

    const pixels =
        Number(match[1]) *
        (pixelsPerUnit[match[2]!.toLowerCase()] ?? Number.NaN);

    return Number.isFinite(pixels) ? pixels : undefined;
}

/** The width and height of a `viewBox`. */
function readViewBox(value: string | undefined): [number, number] | undefined {
    const parts = value?.trim().split(/[\s,]+/) ?? [];
    const width = Number(parts[2]);
    const height = Number(parts[3]);
    const isValid =
        parts.length === 4 &&
        width > 0 &&
        height > 0 &&
        Number.isFinite(width) &&
        Number.isFinite(height);

    return isValid ? [width, height] : undefined;
}

/** Where the first tag that is not a declaration or a comment starts. */
function findRootTag(text: string): number | undefined {
    let position = 0;
    for (;;) {
        while (/\s/.test(text.charAt(position))) position += 1;
        if (text.charAt(position) !== "<") return undefined;

        let closing: RegExp;
        if (text.startsWith("<!--", position)) {
            closing = /-->/g;
        } else if (text.startsWith("<?", position)) {
            closing = /\?>/g;
        } else if (text.startsWith("<!", position)) {
            // A document type may list entities between square brackets.
            const tagEnd = text.indexOf(">", position);
            const tag = text.slice(position, tagEnd);
            closing = tag.includes("[") ? /\]\s*>/g : />/g;
        } else {
            return position;
        }

        closing.lastIndex = position + 2;
        if (!closing.test(text)) return undefined;
        position = closing.lastIndex;
    }
}
