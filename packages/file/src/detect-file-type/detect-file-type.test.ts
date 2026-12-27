import { getExtension, getMimeType } from "@sgx4u/http";
import { describe, expect, it } from "vitest";
import { detectFileType } from "./detect-file-type.js";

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
    Array.from({ length }, (_, index) => (value >>> (8 * index)) & 0xff);
const be = (value: number, length: number): number[] =>
    le(value, length).reverse();

/** An ISO media file that starts with an `ftyp` box. */
function ftyp(major: string, ...compatible: string[]): Uint8Array {
    const brands = compatible.join("");

    return bytes(
        be(16 + brands.length, 4),
        "ftyp",
        major,
        be(0, 4),
        brands,
        zero(8),
    );
}

/** A ZIP file of stored entries. A `streamed` one puts no sizes up front. */
function zip(
    entries: [string, string][],
    { isStreamed = false, hasDirectory = true } = {},
): Uint8Array {
    const local: number[] = [];
    const directory: number[] = [];
    for (const [name, content] of entries) {
        const size = isStreamed ? 0 : content.length;
        const offset = local.length;
        local.push(
            ...bytes(
                "PK\x03\x04",
                le(20, 2),
                le(isStreamed ? 8 : 0, 2),
                zero(6),
                zero(4),
                le(size, 4),
                le(size, 4),
                le(name.length, 2),
                le(0, 2),
                name,
                content,
            ),
        );
        if (isStreamed) local.push(...bytes("PK\x07\x08", zero(12)));
        directory.push(
            ...bytes(
                "PK\x01\x02",
                zero(16),
                le(content.length, 4),
                le(content.length, 4),
                le(name.length, 2),
                zero(12),
                le(offset, 4),
                name,
            ),
        );
    }
    if (!hasDirectory) return Uint8Array.from(local);

    return bytes(
        local,
        directory,
        "PK\x05\x06",
        zero(4),
        le(entries.length, 2),
        le(entries.length, 2),
        le(directory.length, 4),
        le(local.length, 4),
        le(0, 2),
    );
}

/** An Office file with these names. */
function office(...names: string[]): Uint8Array {
    return zip(
        ["[Content_Types].xml", ...names].map((name) => [name, "<xml/>"]),
    );
}

/** An Ogg page whose first packet starts with `codec`. */
function ogg(codec: string): Uint8Array {
    return bytes("OggS", zero(22), [1], [30], codec, zero(20));
}

/** A whole first page of one stream, whose packet starts with `codec`. */
function oggStart(codec: string): Uint8Array {
    return bytes("OggS", [0, 2], zero(20), [1], [30], codec.padEnd(30, "\0"));
}

/**
 * An old Office container: one table sector, then one directory sector whose
 * root points at the first name, and each name at the next.
 */
function compound(names: string[], nested: string[] = []): Uint8Array {
    const entry = (name: string, child: number, right: number): number[] => [
        ...Array.from(name, (c) => [c.charCodeAt(0), 0]).flat(),
        ...zero(64 - 2 * name.length),
        ...le(2 * name.length + 2, 2),
        1,
        0,
        ...le(0xffffffff, 4),
        ...le(right, 4),
        ...le(child, 4),
        ...zero(48),
    ];
    const none = 0xffffffff;
    const all = [...names, ...nested];
    const entries = [
        entry("Root Entry", names.length > 0 ? 1 : none, none),
        ...all.map((name, index) =>
            entry(
                name,
                // The first top name is a storage that holds the nested ones.
                index === 0 && nested.length > 0 ? names.length + 1 : none,
                index + 1 === names.length || index + 1 === all.length
                    ? none
                    : index + 2,
            ),
        ),
    ];
    const directory = entries.flat();

    return bytes(
        "\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1",
        zero(22),
        le(9, 2),
        zero(16),
        le(1, 4),
        zero(24),
        le(0, 4),
        zero(432),
        le(0xfffffffd, 4),
        // The directory goes on in the next sector when it needs one.
        le(directory.length > 512 ? 2 : 0xfffffffe, 4),
        le(0xfffffffe, 4),
        zero(500),
        directory,
        zero(512 - (directory.length % 512)),
    );
}

/**
 * An OLE2 container too large for the table list in its header: the directory
 * needs the second extra list, and `WordDocument` is in its second sector.
 */
function largeCompound({ isLooping = false } = {}): Uint8Array {
    const directory = (109 + 127) * 128 + 5;
    const file = new Uint8Array((directory + 3) * 512);
    const put = (offset: number, ...parts: (string | number[])[]): void =>
        file.set(bytes(...parts), offset);
    const sector = (id: number): number => (id + 1) * 512;
    const entry = (name: string, child: number, right: number): number[] => [
        ...Array.from(name, (c) => [c.charCodeAt(0), 0]).flat(),
        ...zero(64 - 2 * name.length),
        ...le(2 * name.length + 2, 2),
        1,
        0,
        ...le(0xffffffff, 4),
        ...le(right, 4),
        ...le(child, 4),
        ...zero(48),
    ];
    const none = 0xffffffff;

    put(0, "\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1", zero(22), le(9, 2));
    put(48, le(directory, 4));
    put(68, le(0, 4), le(2, 4));
    // Extra lists in sectors 0 and 1, the part of the table in sector 2.
    put(sector(0) + 508, le(isLooping ? 0 : 1, 4));
    put(sector(1), le(2, 4));
    put(sector(1) + 508, le(0xfffffffe, 4));
    put(sector(2) + 4 * 5, le(directory + 1, 4), le(0xfffffffe, 4));
    put(
        sector(directory),
        entry("Root Entry", 1, none),
        entry("1Table", none, 2),
        entry("Data", none, 3),
        entry("CompObj", none, 4),
    );
    put(sector(directory + 1), entry("WordDocument", none, none));

    return file;
}

const openDocument = "application/vnd.oasis.opendocument.";

const samples: [string, Uint8Array, string][] = [
    ["PNG", bytes("\x89PNG\r\n\x1a\n", zero(8)), "image/png"],
    ["JPEG", bytes([0xff, 0xd8, 0xff, 0xe0], zero(8)), "image/jpeg"],
    ["GIF87a", bytes("GIF87a", zero(7)), "image/gif"],
    ["GIF89a", bytes("GIF89a", zero(7)), "image/gif"],
    ["WebP", bytes("RIFF", le(20, 4), "WEBPVP8 ", zero(10)), "image/webp"],
    ["AVIF", ftyp("avif", "mif1", "miaf"), "image/avif"],
    ["AVIF of mif1", ftyp("mif1", "miaf", "avif"), "image/avif"],
    ["AVIF sequence", ftyp("avis", "avif"), "image/avif"],
    ["HEIC sequence of msf1", ftyp("msf1", "hevc"), "image/heic"],
    ["HEIC", ftyp("heic", "mif1"), "image/heic"],
    ["HEIC of mif1", ftyp("mif1", "heic"), "image/heic"],
    ["HEIF", ftyp("mif1", "miaf"), "image/heif"],
    ["JPEG XL", bytes("\0\0\0\x0cJXL \r\n\x87\n", zero(4)), "image/jxl"],
    ["TIFF", bytes("II*\0", le(8, 4)), "image/tiff"],
    ["big-endian TIFF", bytes("MM\0*", be(8, 4)), "image/tiff"],
    ["BigTIFF", bytes("II+\0", le(8, 4)), "image/tiff"],
    ["big-endian BigTIFF", bytes("MM\0+", be(8, 4)), "image/tiff"],
    ["BMP", bytes("BM", le(70, 4), zero(4), le(54, 4), le(40, 4)), "image/bmp"],
    [
        "ICO",
        bytes(
            [0, 0, 1, 0, 1, 0, 16, 16, 0, 0, 1, 0, 32, 0],
            le(8, 4),
            le(22, 4),
        ),
        "image/vnd.microsoft.icon",
    ],
    ["PSD", bytes("8BPS", be(1, 2), zero(8)), "image/vnd.adobe.photoshop"],
    ["PDF", bytes("%PDF-1.7\n"), "application/pdf"],
    ["DOC", compound(["1Table", "WordDocument"]), "application/msword"],
    ["XLS", compound(["Workbook"]), "application/vnd.ms-excel"],
    ["XLS of Excel 5", compound(["Book"]), "application/vnd.ms-excel"],
    [
        "PPT",
        compound(["Current User", "PowerPoint Document"]),
        "application/vnd.ms-powerpoint",
    ],
    [
        "MSG in a second directory sector",
        compound([
            "__nameid_version1.0",
            "a",
            "b",
            "c",
            "__properties_version1.0",
        ]),
        "application/vnd.ms-outlook",
    ],
    ["RTF", bytes("{\\rtf1\\ansi}"), "application/rtf"],
    ["PostScript", bytes("%!PS-Adobe-3.0"), "application/postscript"],
    ["ZIP", zip([["a.txt", "hello"]]), "application/zip"],
    ["spanned ZIP", bytes("PK\x07\x08", zero(18)), "application/zip"],
    ["empty ZIP", bytes("PK\x05\x06", zero(18)), "application/zip"],
    [
        "DOCX",
        office("_rels/.rels", "word/document.xml"),
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    [
        "XLSX",
        office("xl/workbook.xml"),
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ],
    [
        "XLSM",
        office("xl/workbook.xml", "xl/vbaProject.bin"),
        "application/vnd.ms-excel.sheet.macroenabled.12",
    ],
    [
        "PPTX",
        office("ppt/presentation.xml"),
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ],
    [
        "DOCM",
        office("word/document.xml", "word/vbaProject.bin"),
        "application/vnd.ms-word.document.macroenabled.12",
    ],
    [
        "PPTM",
        office("ppt/presentation.xml", "ppt/vbaProject.bin"),
        "application/vnd.ms-powerpoint.presentation.macroenabled.12",
    ],
    [
        "XLSB",
        office("xl/workbook.bin"),
        "application/vnd.ms-excel.sheet.binary.macroenabled.12",
    ],
    ["other OOXML", office("visio/document.xml"), "application/zip"],
    [
        "a ZIP with a word folder",
        zip([["word/list.txt", "a"]]),
        "application/zip",
    ],
    ["ODT", zip([["mimetype", `${openDocument}text`]]), `${openDocument}text`],
    [
        "ODS",
        zip([["mimetype", `${openDocument}spreadsheet`]]),
        `${openDocument}spreadsheet`,
    ],
    [
        "ODP",
        zip([["mimetype", `${openDocument}presentation`]]),
        `${openDocument}presentation`,
    ],
    [
        "EPUB",
        zip([["mimetype", "application/epub+zip"]]),
        "application/epub+zip",
    ],
    ["gzip", bytes([0x1f, 0x8b, 8, 0], zero(6)), "application/gzip"],
    ["bzip2", bytes("BZh91AY&SY", zero(6)), "application/x-bzip2"],
    ["empty bzip2", bytes("BZh9\x17rE8P\x90", zero(4)), "application/x-bzip2"],
    ["xz", bytes("\xfd7zXZ\0", zero(6)), "application/x-xz"],
    ["Zstandard", bytes([0x28, 0xb5, 0x2f, 0xfd], zero(4)), "application/zstd"],
    ["7z", bytes("7z\xbc\xaf\x27\x1c", zero(4)), "application/x-7z-compressed"],
    ["RAR", bytes("Rar!\x1a\x07\x01\0"), "application/vnd.rar"],
    [
        "tar",
        bytes("file.txt", zero(249), "ustar\x0000", zero(8)),
        "application/x-tar",
    ],
    [
        "GNU tar",
        bytes("file.txt", zero(249), "ustar  \0", zero(8)),
        "application/x-tar",
    ],
    ["WebAssembly", bytes("\0asm", le(1, 4)), "application/wasm"],
    [
        "MP3 with a tag",
        bytes("ID3", [4, 0, 0, 0, 0, 0, 2], zero(2)),
        "audio/mpeg",
    ],
    ["MP3 frame", bytes([0xff, 0xfb, 0x90, 0x64], zero(8)), "audio/mpeg"],
    ["MP2 frame", bytes([0xff, 0xfd, 0x90, 0x04], zero(8)), "audio/mpeg"],
    ["AAC", bytes([0xff, 0xf1, 0x50, 0x80, 0x10, 0x1f, 0xfc]), "audio/aac"],
    ["M4B", ftyp("M4B ", "isom"), "audio/mp4"],
    ["M4A", ftyp("M4A ", "isom"), "audio/mp4"],
    ["Ogg Vorbis", ogg("\x01vorbis"), "audio/ogg"],
    ["Opus", ogg("OpusHead"), "audio/ogg"],
    ["Ogg Theora", ogg("\x80theora"), "video/ogg"],
    [
        "Ogg video that starts with a skeleton",
        bytes(
            oggStart("fishead\0"),
            oggStart("\x80theora"),
            oggStart("\x01vorbis"),
        ),
        "video/ogg",
    ],
    [
        "Ogg sound that starts with a skeleton",
        bytes(oggStart("fishead\0"), oggStart("\x01vorbis")),
        "audio/ogg",
    ],
    ["WAV", bytes("RIFF", le(36, 4), "WAVEfmt "), "audio/wav"],
    ["FLAC", bytes("fLaC", zero(8)), "audio/flac"],
    [
        "FLAC with a tag",
        bytes("ID3", [4, 0, 0, 0, 0, 0, 0], "fLaC"),
        "audio/flac",
    ],
    [
        "AAC with a tag",
        bytes(
            "ID3",
            [4, 0, 0, 0, 0, 0, 0],
            [0xff, 0xf1, 0x50, 0x80, 0x10, 0x1f, 0xfc],
        ),
        "audio/aac",
    ],
    ["MIDI", bytes("MThd", be(6, 4), zero(6)), "audio/midi"],
    ["AMR", bytes("#!AMR\n"), "audio/amr"],
    ["AIFF", bytes("FORM", be(20, 4), "AIFF", zero(8)), "audio/aiff"],
    ["AIFF-C", bytes("FORM", be(20, 4), "AIFC", zero(8)), "audio/aiff"],
    ["MP4", ftyp("isom", "avc1"), "video/mp4"],
    ["MP4 by a compatible brand", ftyp("zzzz", "mp42"), "video/mp4"],
    ["MOV", ftyp("qt  "), "video/quicktime"],
    ["3GP", ftyp("3gp5"), "video/3gpp"],
    ["3G2", ftyp("3g2a"), "video/3gpp2"],
    [
        "WebM",
        bytes([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x82, 0x84], "webm"),
        "video/webm",
    ],
    [
        "Matroska",
        bytes([0x1a, 0x45, 0xdf, 0xa3, 0xa3, 0x42, 0x82, 0x88], "matroska"),
        "video/x-matroska",
    ],
    ["MPEG", bytes([0, 0, 1, 0xba], zero(8)), "video/mpeg"],
    ["MPEG without a system layer", bytes([0, 0, 1, 0xb3]), "video/mpeg"],
    ["AVI", bytes("RIFF", le(36, 4), "AVI LIST"), "video/x-msvideo"],
    ["FLV", bytes("FLV\x01\x05", zero(4)), "video/x-flv"],
    ["WOFF", bytes("wOFF", zero(8)), "font/woff"],
    ["WOFF2", bytes("wOF2", zero(8)), "font/woff2"],
    ["TTF", bytes([0, 1, 0, 0], be(17, 2), be(256, 2), zero(4)), "font/ttf"],
    ["Apple TTF", bytes("true", be(17, 2), be(256, 2), zero(4)), "font/ttf"],
    ["OTF", bytes("OTTO", be(3, 2), be(32, 2), zero(4)), "font/otf"],
    ["TTC 1.0", bytes("ttcf", [0, 1, 0, 0], be(2, 4)), "font/collection"],
    ["TTC", bytes("ttcf", [0, 2, 0, 0], be(2, 4)), "font/collection"],
    [
        "EOT",
        bytes(zero(8), le(0x20002, 4), zero(22), "LP", zero(4)),
        "application/vnd.ms-fontobject",
    ],
];

const unknown: [string, Uint8Array][] = [
    ["nothing", bytes()],
    ["text", bytes("name,age\nann,3\n")],
    ["SVG", bytes('<svg xmlns="http://www.w3.org/2000/svg"/>')],
    ["UTF-16 text", bytes([0xff, 0xfe, 0x41, 0x00, 0x42, 0x00])],
    ["a cut old Office file", bytes([0xd0, 0xcf, 0x11, 0xe0], zero(8))],
    ["another OLE2 container", compound(["SummaryInformation"])],
    ["an empty OLE2 container", compound([])],
    ["a Canon raw photo", ftyp("crx ", "isom")],
    ["an unknown brand", ftyp("zzzz")],
    ["text that starts with BM", bytes("BMW models and their prices")],
    ["text that starts with PK", bytes("PKG_CONFIG=1")],
    ["text that starts with OTTO", bytes("OTTO was here")],
    ["another RIFF file", bytes("RIFF", le(8, 4), "ACON")],
    ["another FORM file", bytes("FORM", be(8, 4), "ILBM")],
    ["an unknown Ogg codec", ogg("fishead")],
    ["another EBML file", bytes([0x1a, 0x45, 0xdf, 0xa3], zero(20))],
    ["a broken ID3 tag", bytes("ID3", [0xff, 0, 0, 0, 0, 0, 0])],
    ["a bad ID3 size", bytes("ID3", [4, 0, 0, 0x80, 0, 0, 0])],
    ["an ID3 version that does not exist", bytes("ID3", [5, 0], zero(5))],
    ["an ID3 revision that does not exist", bytes("ID3", [4, 1], zero(5))],
];

describe("detectFileType", () => {
    it.each(samples)("detects %s", (_, sample, mimeType) => {
        expect(detectFileType(sample)?.mimeType).toBe(mimeType);
    });

    it.each(samples)("names %s as http does", (_, sample) => {
        const { mimeType, extension } = detectFileType(sample)!;

        expect(getExtension(mimeType)).toBe(extension);
        expect(getMimeType(extension)).toBe(mimeType);
    });

    it.each(unknown)("gives undefined for %s", (_, sample) => {
        expect(detectFileType(sample)).toBeUndefined();
    });

    it.each([
        "PKG-INFO",
        "PKGBUILD",
        "FORMAT.md",
        "RIFF.md",
        "OggS.txt",
        "ID3-notes.txt",
        "%PDF-notes",
        "GIF89a.txt",
    ])("reads a tar file whose first entry is %s", (name) => {
        const tar = bytes(name, zero(257 - name.length), "ustar\x0000");

        expect(detectFileType(tar)?.extension).toBe("tar");
    });

    it("follows the table of a large old Office file", () => {
        expect(detectFileType(largeCompound())?.mimeType).toBe(
            "application/msword",
        );
    });

    it("stops at extra table lists that loop", () => {
        expect(detectFileType(largeCompound({ isLooping: true }))).toBe(
            undefined,
        );
    });

    it.each(["text", "spreadsheet", "presentation"])(
        "reports an OpenDocument %s template as its document",
        (kind) => {
            const mimeType = `${openDocument}${kind}`;
            const file = zip([["mimetype", `${mimeType}-template`]]);

            expect(detectFileType(file)?.mimeType).toBe(mimeType);
        },
    );

    it("does not take the names inside an embedded document", () => {
        const word = compound(["ObjectPool", "WordDocument"], ["Workbook"]);

        expect(detectFileType(word)?.extension).toBe("doc");
    });

    it.each([
        ["webm", "video/webm"],
        ["matroska", "video/x-matroska"],
    ])("reads a %s length of eight bytes", (type, mimeType) => {
        const sample = bytes(
            [0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x82],
            [1, 0, 0, 0, 0, 0, 0, type.length],
            type,
        );

        expect(detectFileType(sample)?.mimeType).toBe(mimeType);
    });

    it("reads the names of a ZIP file without its closing list", () => {
        const names: [string, string][] = [
            ["[Content_Types].xml", "PK"],
            ["xl/workbook.xml", "x"],
        ];
        const xlsx = "spreadsheetml.sheet";

        for (const isStreamed of [false, true]) {
            const sample = zip(names, { isStreamed, hasDirectory: false });
            expect(detectFileType(sample)?.mimeType).toContain(xlsx);
        }
        expect(
            detectFileType(zip(names, { isStreamed: true }))?.mimeType,
        ).toContain(xlsx);
    });

    it("knows an Office file by its main part before its content types", () => {
        const start = zip([["word/document.xml", "x"]], {
            hasDirectory: false,
        });

        expect(detectFileType(start)?.extension).toBe("docx");
    });

    it("does not take the names of a ZIP file stored inside another", () => {
        const inner = String.fromCharCode(...office("word/document.xml"));

        expect(detectFileType(zip([["a.docx", inner]]))?.extension).toBe("zip");
    });

    it("takes a Buffer and a view into a larger buffer", () => {
        expect(detectFileType(Buffer.from("%PDF-1.4"))?.extension).toBe("pdf");
        expect(
            detectFileType(bytes("xxxx%PDF-1.4").subarray(4))?.extension,
        ).toBe("pdf");
    });

    it.each(samples)("never misreads %s cut at any byte", (name, sample) => {
        // A cut file gives nothing, its type, or a plainer one: ZIP, the type
        // without the macro that the cut left out, or MP3 for a tagged file.
        const plainer: Record<string, string> = {
            DOCM: "DOCX",
            PPTM: "PPTX",
            XLSM: "XLSX",
        };
        const other = samples.find(([label]) => label === plainer[name]);
        const allowed = [
            undefined,
            detectFileType(sample)!.mimeType,
            other?.[2],
            "application/zip",
            "audio/mpeg",
        ];

        for (let length = 0; length <= sample.length; length++) {
            const result = detectFileType(sample.subarray(0, length));

            expect(allowed).toContain(result?.mimeType);
        }
    });

    it.each(samples)("never throws for %s with changed bytes", (_, sample) => {
        let seed = 1;
        const random = (limit: number): number => {
            seed = (seed * 48_271) % 2_147_483_647;
            return seed % limit;
        };
        for (let round = 0; round < 300; round++) {
            const changed = Uint8Array.from(sample);
            for (let change = 0; change <= random(4); change++) {
                changed[random(changed.length)] = [0, 0xff, 1, random(256)][
                    random(4)
                ]!;
            }

            expect(() => detectFileType(changed)).not.toThrow();
        }
    });
});
