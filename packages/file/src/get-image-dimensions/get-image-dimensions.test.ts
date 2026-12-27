import { describe, expect, it } from "vitest";
import { detectFileType } from "../detect-file-type/detect-file-type.js";
import { getImageDimensions } from "./get-image-dimensions.js";

/** Bytes from parts: text (one byte a character) and numbers. */
function bytes(...parts: (string | number[] | Uint8Array)[]): Uint8Array {
    return Uint8Array.from(
        parts.flatMap((part) =>
            typeof part === "string"
                ? Array.from(part, (character) => character.charCodeAt(0))
                : Array.from(part),
        ),
    );
}

const zero = (length: number): number[] => new Array<number>(length).fill(0);
const le = (value: number, length: number): number[] =>
    Array.from(
        { length },
        (_, index) => Math.floor(value / 256 ** index) % 256,
    );
const be = (value: number, length: number): number[] =>
    le(value, length).reverse();

const png = bytes(
    "\x89PNG\r\n\x1a\n",
    be(13, 4),
    "IHDR",
    be(640, 4),
    be(480, 4),
    [8, 6, 0, 0, 0],
    zero(4),
);

const chunk = (type: string, content: Uint8Array): Uint8Array =>
    bytes(be(content.length, 4), type, content, zero(4));

/** `png` with an `eXIf` chunk before or after its picture data. */
function exifPng(orientation: number, isAfterData = false): Uint8Array {
    const exif = chunk("eXIf", tiff({ orientation, isLittle: false }));
    const data = chunk("IDAT", bytes(zero(4)));

    return bytes(
        png,
        chunk("tEXt", bytes("a\0b")),
        isAfterData ? data : exif,
        isAfterData ? exif : data,
    );
}

/** TIFF data with one directory of width, height and orientation. */
function tiff({
    width = 640,
    height = 480,
    orientation = 1,
    isLittle = true,
} = {}): Uint8Array {
    const write = isLittle ? le : be;
    const entry = (tag: number, type: number, value: number): number[] => [
        ...write(tag, 2),
        ...write(type, 2),
        ...write(1, 4),
        ...write(value, type === 3 ? 2 : 4),
        ...zero(type === 3 ? 2 : 0),
    ];

    return bytes(
        isLittle ? "II*\0" : "MM\0*",
        write(8, 4),
        write(3, 2),
        entry(256, 4, width),
        entry(257, 3, height),
        entry(274, 3, orientation),
        zero(4),
    );
}

const segment = (marker: number, content: Uint8Array): number[] => [
    0xff,
    marker,
    ...be(content.length + 2, 2),
    ...content,
];

/** A JPEG whose frame is 640 by 480, with EXIF when an orientation is given. */
function jpeg(orientation?: number, marker = 0xc0): Uint8Array {
    return bytes(
        [0xff, 0xd8],
        segment(0xe0, bytes("JFIF\0", zero(9))),
        orientation === undefined
            ? []
            : segment(0xe1, bytes("Exif\0\0", tiff({ orientation }))),
        segment(0xe1, bytes("http://ns.adobe.com/xap/1.0/\0")),
        [0xff],
        segment(0xdb, bytes(zero(4))),
        [0xff, 0x01],
        segment(marker, bytes([8], be(480, 2), be(640, 2), [1, 1, 0x11, 0])),
        [0xff, 0xda, 0, 2],
    );
}

const box = (type: string, ...content: (number[] | Uint8Array)[]): number[] => {
    const all = content.flatMap((part) => Array.from(part));
    return [...be(all.length + 8, 4), ...bytes(type), ...all];
};

/** A HEIF file whose main item 2 has these properties. */
function heif(
    properties: number[][],
    { major = "avif", isWide = false, isLongId = false, lastOnly = false } = {},
): Uint8Array {
    const idLength = isLongId ? 4 : 2;
    const version = isLongId ? 1 : 0;
    // Item 1 is a thumbnail of the first property alone.
    const thumbnail = box("ispe", zero(4), be(16, 4), be(12, 4));
    const numbers = properties
        .map((_, index) => index + 2)
        .slice(lastOnly ? -1 : 0);
    const association = (id: number, list: number[]): number[] => [
        ...be(id, idLength),
        list.length,
        ...list.flatMap((number) =>
            isWide ? be(number | 0x8000, 2) : [number | 0x80],
        ),
    ];

    return bytes(
        box("ftyp", bytes(major, zero(4), "mif1miaf")),
        box("free"),
        box(
            "meta",
            zero(4),
            box("hdlr", zero(24)),
            box("pitm", [version, 0, 0, 0], be(2, idLength)),
            box(
                "iprp",
                box("ipco", thumbnail, ...properties),
                box(
                    "ipma",
                    [version, 0, 0, isWide ? 1 : 0],
                    be(2, 4),
                    association(1, [1]),
                    association(2, numbers),
                ),
            ),
        ),
        box("mdat", zero(4)),
    );
}

const ispe = box("ispe", zero(4), be(640, 4), be(480, 4));
const irot = (turns: number): number[] => box("irot", [turns]);
const imir = (axis: number): number[] => box("imir", [axis]);

const webpLossy = bytes(
    "RIFF",
    le(30, 4),
    "WEBPVP8 ",
    le(10, 4),
    [0, 0, 0, 0x9d, 0x01, 0x2a],
    le(640, 2),
    le(480, 2),
);
const webpLossless = bytes(
    "RIFF",
    le(30, 4),
    "WEBPVP8L",
    le(5, 4),
    [0x2f],
    le(639 + 479 * 0x4000, 4),
);
const webpExtended = bytes(
    "RIFF",
    le(30, 4),
    "WEBPVP8X",
    le(10, 4),
    zero(4),
    le(639, 3),
    le(479, 3),
);
const bitmap = bytes(
    "BM",
    zero(12),
    le(40, 4),
    le(640, 4),
    le(2 ** 32 - 480, 4),
);
const oldBitmap = bytes("BM", zero(12), le(12, 4), le(640, 2), le(480, 2));
// Two entries: width, height, colors, planes, bits, size and offset. A width
// or height of 0 stands for 256.
const iconEntry = (side: number): number[] => [
    side,
    side,
    ...le(0, 2),
    ...le(1, 2),
    ...le(32, 2),
    ...le(64, 4),
    ...le(38, 4),
];
const icon = bytes([0, 0, 1, 0, 2, 0], iconEntry(16), iconEntry(0));
const svg = bytes(
    '\xef\xbb\xbf<?xml version="1.0"?>\n<!-- logo -->\n',
    '<!DOCTYPE svg [<!ENTITY a "b">]>\n<!DOCTYPE svg>',
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480px">',
    "<path/></svg>",
);

const samples: [string, Uint8Array, number, number][] = [
    ["PNG", png, 640, 480],
    ["JPEG", jpeg(), 640, 480],
    ["progressive JPEG", jpeg(1, 0xc2), 640, 480],
    ["GIF", bytes("GIF89a", le(640, 2), le(480, 2), zero(3)), 640, 480],
    ["lossy WebP", webpLossy, 640, 480],
    ["lossless WebP", webpLossless, 640, 480],
    ["extended WebP", webpExtended, 640, 480],
    ["AVIF", heif([ispe]), 640, 480],
    ["HEIC", heif([ispe], { major: "heic" }), 640, 480],
    [
        "HEIF with long ids",
        heif([ispe], { isWide: true, isLongId: true }),
        640,
        480,
    ],
    ["BMP", bitmap, 640, 480],
    ["old BMP", oldBitmap, 640, 480],
    ["ICO", icon, 256, 256],
    ["TIFF", tiff(), 640, 480],
    ["big-endian TIFF", tiff({ isLittle: false }), 640, 480],
    ["SVG", svg, 640, 480],
];

const read = (text: string): ReturnType<typeof getImageDimensions> =>
    getImageDimensions(new TextEncoder().encode(text));

describe("getImageDimensions", () => {
    it.each(samples)("reads %s", (_, sample, width, height) => {
        expect(getImageDimensions(sample)).toEqual({
            width,
            height,
            orientation: 1,
        });
    });

    it.each([1, 2, 3, 4, 5, 6, 7, 8])(
        "applies EXIF orientation %i",
        (orientation) => {
            const isSideways = orientation >= 5;
            const expected = {
                width: isSideways ? 480 : 640,
                height: isSideways ? 640 : 480,
                orientation,
            };

            expect(getImageDimensions(jpeg(orientation))).toEqual(expected);
            expect(getImageDimensions(tiff({ orientation }))).toEqual(expected);
        },
    );

    it.each([1, 2, 3, 4, 5, 6, 7, 8])(
        "applies the orientation %i of a PNG",
        (orientation) => {
            const isSideways = orientation >= 5;

            expect(getImageDimensions(exifPng(orientation))).toEqual({
                width: isSideways ? 480 : 640,
                height: isSideways ? 640 : 480,
                orientation,
            });
        },
    );

    it("ignores the orientation of a PNG after its picture data", () => {
        expect(getImageDimensions(exifPng(6, true))?.orientation).toBe(1);
    });

    it("gives the stored size of a PNG cut before its orientation", () => {
        expect(getImageDimensions(exifPng(6).subarray(0, 24))).toEqual({
            width: 640,
            height: 480,
            orientation: 1,
        });
    });

    it("passes over stray bytes between the segments of a JPEG", () => {
        const whole = jpeg(6);
        const stray = bytes(
            whole.subarray(0, 20),
            [0x12, 0, 0xff, 0],
            whole.subarray(20),
        );

        expect(getImageDimensions(stray)).toEqual(getImageDimensions(whole));
    });

    it("treats an orientation outside 1 to 8 as upright", () => {
        expect(getImageDimensions(jpeg(9))?.orientation).toBe(1);
        expect(getImageDimensions(jpeg(0))?.orientation).toBe(1);
    });

    // The pairs are those that libavif writes for each EXIF orientation.
    it.each([
        [[], 1],
        [[imir(1)], 2],
        [[irot(2)], 3],
        [[imir(0)], 4],
        [[irot(1), imir(0)], 5],
        [[irot(3)], 6],
        [[irot(3), imir(0)], 7],
        [[irot(1)], 8],
        [[irot(2), imir(0)], 2],
        [[irot(2), imir(1)], 4],
        [[irot(1), imir(1)], 7],
        [[irot(3), imir(1)], 5],
    ])("turns a HEIF picture, case %#", (transforms, orientation) => {
        const isSideways = orientation >= 5;

        expect(getImageDimensions(heif([ispe, ...transforms]))).toEqual({
            width: isSideways ? 480 : 640,
            height: isSideways ? 640 : 480,
            orientation,
        });
    });

    it("reads the properties of a HEIF picture that lists over 1024", () => {
        const others = Array.from({ length: 1500 }, () => box("free"));
        // An association holds at most 255 numbers, so only the last is named.
        const file = heif([...others, ispe], { isWide: true, lastOnly: true });

        expect(getImageDimensions(file)).toMatchObject({
            width: 640,
            height: 480,
        });
    });

    it("crops a HEIF picture to its clean aperture", () => {
        const clap = box(
            "clap",
            be(638, 4),
            be(1, 4),
            be(478, 4),
            be(1, 4),
            zero(16),
        );

        expect(getImageDimensions(heif([ispe, clap]))).toMatchObject({
            width: 638,
            height: 478,
        });
    });

    it.each([
        ['<svg width="1in" height="72pt"></svg>', 96, 96],
        ["<svg width='6pc' height='25.4mm'/>", 96, 96],
        ['<svg width="2.54cm" height="101.6q"/>', 96, 96],
        ['<svg viewBox="0 0 24 12"/>', 24, 12],
        ['<svg viewBox=" 0,0,24.5,12 "/>', 24.5, 12],
        ['<svg width="100%" height="100%" viewBox="0 0 24 12"/>', 24, 12],
        ['<svg width="10em" height="10em" viewBox="0 0 24 12"/>', 24, 12],
        ['<svg width="48" viewBox="0 0 24 12"/>', 48, 24],
        ['<svg width="100%" height="50" viewBox="0 0 24 12"/>', 100, 50],
        ['<svg height="48" viewBox="0 0 24 12"/>', 96, 48],
        ['<svg data-a="x>y" width = "3" height="4" >', 3, 4],
    ])("reads the size of %s", (text, width, height) => {
        expect(read(text)).toMatchObject({ width, height });
    });

    it.each([
        "<svg/>",
        '<svg width="10"/>',
        '<svg width="10em" height="10em"/>',
        '<svg width="0" height="10"/>',
        '<svg width="0" height="0" viewBox="0 0 24 12"/>',
        '<svg width="0" height="10" viewBox="0 0 24 12"/>',
        '<svg width="10" height="0px" viewBox="0 0 24 12"/>',
        '<svg width="0" viewBox="0 0 24 12"/>',
        '<svg height="0.0" width="100%" viewBox="0 0 24 12"/>',
        '<svg width="-1" height="10"/>',
        '<svg width="1e999" height="10"/>',
        '<svg viewBox="0 0 24"/>',
        '<svg viewBox="0 0 -1 5"/>',
        '<svg width="1" height="1"',
        '<svgfoo width="1" height="1"/>',
        '<html><svg width="1" height="1"/></html>',
        "<!-- open",
        '<?xml version="1.0"',
        "plain text",
    ])("gives undefined for %s", (text) => {
        expect(read(text)).toBeUndefined();
    });

    it.each<[string, Uint8Array]>([
        ["nothing", bytes()],
        [
            "a PNG without its header chunk",
            bytes("\x89PNG\r\n\x1a\n", zero(20)),
        ],
        ["a PNG of no width", bytes(png.subarray(0, 16), zero(4), be(1, 4))],
        [
            "a JPEG that ends before a frame",
            bytes([0xff, 0xd8, 0xff, 0xd9, 0, 0]),
        ],
        [
            "a JPEG with a bad length",
            bytes([0xff, 0xd8, 0xff, 0xe0, 0, 1, 0, 0]),
        ],
        ["another WebP chunk", bytes("RIFF", zero(4), "WEBPALPH", zero(20))],
        ["an MP4 video", bytes(box("ftyp", bytes("isom")), box("moov"))],
        ["a HEIF without a size", heif([])],
        [
            "a BMP of an unknown header",
            bytes("BM", zero(12), le(16, 4), zero(8)),
        ],
        ["an empty icon", bytes([0, 0, 1, 0, 0, 0])],
        ["a BigTIFF", bytes("II+\0", zero(20))],
        ["a TIFF without a size", bytes("II*\0", le(8, 4), zero(6))],
    ])("gives undefined for %s", (_, sample) => {
        expect(getImageDimensions(sample)).toBeUndefined();
    });

    it.each(samples)("never misreads %s cut at any byte", (_, sample) => {
        const full = getImageDimensions(sample);
        for (let length = 0; length <= sample.length; length++) {
            const result = getImageDimensions(sample.subarray(0, length));

            if (result !== undefined) expect(result).toEqual(full);
        }
    });

    it.each(samples)("never throws for %s with changed bytes", (_, sample) => {
        let seed = 1;
        const random = (limit: number): number => {
            seed = (seed * 48_271) % 2_147_483_647;
            return seed % limit;
        };
        for (let round = 0; round < 600; round++) {
            const changed = Uint8Array.from(sample);
            for (let change = 0; change <= random(5); change++) {
                changed[random(changed.length)] = [0, 0xff, 1, random(256)][
                    random(4)
                ]!;
            }
            const result = getImageDimensions(changed);

            if (result !== undefined) {
                expect(result.width).toBeGreaterThan(0);
                expect(result.height).toBeGreaterThan(0);
            }
        }
    });
});

describe("ordinary text", () => {
    it.each([
        "BMW sales report 2024\nJanuary 120\n",
        "BMI,height,weight\n22,180,71\n",
        "GIF87 is the older version of the format.",
        "RIFF is a container format for audio and video.",
        "ID3,title,artist\n1,Song,Band\n",
        "PK is short for primary key.",
        "II. The second part of the report",
        "MM/DD/YYYY is a date format",
        "BZh is how a bzip2 file starts",
        "OTTO von Guericke, 1602",
        "true,false,true\n",
        "The ftyp box names the brand.",
        "FORM 16 for the year 2024",
        "OggS starts every Ogg page",
        "\ufeffname,age\n",
    ])("is no file type and has no size: %j", (text) => {
        const file = new TextEncoder().encode(text);

        expect(detectFileType(file)).toBeUndefined();
        expect(getImageDimensions(file)).toBeUndefined();
    });
});

describe("headers that detection refuses", () => {
    it.each([
        ["an icon of zeros", bytes("\0\0\x01\0\x01\0", zero(16))],
        ["a JPEG start without a marker", bytes([0xff, 0xd8, 0])],
    ])("gives nothing for %s", (_, file) => {
        expect(detectFileType(file)).toBeUndefined();
        expect(getImageDimensions(file)).toBeUndefined();
    });

    it("reads an SVG whose root tag ends within 64 KiB", () => {
        const tag = '<svg width="2" height="1">';
        const size = (length: number) =>
            getImageDimensions(
                new TextEncoder().encode(
                    `<!--${"x".repeat(length - tag.length - 7)}-->${tag}`,
                ),
            );
        expect(size(65_536)).toMatchObject({ width: 2, height: 1 });
        expect(size(65_537)).toBeUndefined();
    });

    it.each([
        '<!DOCTYPE svg [ <!ENTITY a "b"> ] ><svg width="2" height="1"/>',
        '<svg:svg xmlns:svg="http://www.w3.org/2000/svg" width="2" height="1"/>',
    ])("reads %s", (text) => {
        expect(
            getImageDimensions(new TextEncoder().encode(text)),
        ).toMatchObject({ width: 2, height: 1 });
    });
});
