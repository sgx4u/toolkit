import {
    hasText,
    readBigEndian,
    readLittleEndian,
} from "../utils/bytes.util.js";
import { readIsoMediaType } from "../utils/iso-media.util.js";
import { isBitmap, isIcon } from "../utils/picture-header.util.js";
import type { DetectedFileType } from "./detect-file-type.type.js";

/** The usual extension of each media type that can be detected. */
const extensionsByMimeType: Readonly<Record<string, string>> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/gif": "gif",
    "image/webp": "webp",
    "image/avif": "avif",
    "image/heic": "heic",
    "image/heif": "heif",
    "image/jxl": "jxl",
    "image/tiff": "tif",
    "image/bmp": "bmp",
    "image/vnd.microsoft.icon": "ico",
    "image/vnd.adobe.photoshop": "psd",
    "application/pdf": "pdf",
    "application/msword": "doc",
    "application/vnd.ms-excel": "xls",
    "application/vnd.ms-powerpoint": "ppt",
    "application/vnd.ms-outlook": "msg",
    "application/rtf": "rtf",
    "application/postscript": "ps",
    "application/zip": "zip",
    "application/gzip": "gz",
    "application/x-bzip2": "bz2",
    "application/x-xz": "xz",
    "application/zstd": "zst",
    "application/x-7z-compressed": "7z",
    "application/vnd.rar": "rar",
    "application/x-tar": "tar",
    "application/wasm": "wasm",
    "application/epub+zip": "epub",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        "docx",
    "application/vnd.ms-word.document.macroenabled.12": "docm",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
    "application/vnd.ms-excel.sheet.macroenabled.12": "xlsm",
    "application/vnd.ms-excel.sheet.binary.macroenabled.12": "xlsb",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation":
        "pptx",
    "application/vnd.ms-powerpoint.presentation.macroenabled.12": "pptm",
    "application/vnd.oasis.opendocument.text": "odt",
    "application/vnd.oasis.opendocument.spreadsheet": "ods",
    "application/vnd.oasis.opendocument.presentation": "odp",
    "audio/mpeg": "mp3",
    "audio/aac": "aac",
    "audio/mp4": "m4a",
    "audio/ogg": "ogg",
    "audio/wav": "wav",
    "audio/flac": "flac",
    "audio/midi": "mid",
    "audio/amr": "amr",
    "audio/aiff": "aif",
    "video/mp4": "mp4",
    "video/quicktime": "mov",
    "video/3gpp": "3gp",
    "video/3gpp2": "3g2",
    "video/webm": "webm",
    "video/x-matroska": "mkv",
    "video/ogg": "ogv",
    "video/mpeg": "mpeg",
    "video/x-msvideo": "avi",
    "video/x-flv": "flv",
    "font/woff": "woff",
    "font/woff2": "woff2",
    "font/ttf": "ttf",
    "font/otf": "otf",
    "font/collection": "ttc",
    "application/vnd.ms-fontobject": "eot",
};

/** Formats that the first bytes name on their own: bytes, then type. */
const signatures: readonly (readonly [string, string])[] = [
    ["\x89PNG\r\n\x1a\n", "image/png"],
    ["\xff\xd8\xff", "image/jpeg"],
    ["GIF87a", "image/gif"],
    ["GIF89a", "image/gif"],
    ["II*\0", "image/tiff"],
    ["MM\0*", "image/tiff"],
    ["II+\0", "image/tiff"],
    ["MM\0+", "image/tiff"],
    ["\0\0\0\x0cJXL \r\n\x87\n", "image/jxl"],
    ["8BPS\0", "image/vnd.adobe.photoshop"],
    ["%PDF-", "application/pdf"],
    ["{\\rtf", "application/rtf"],
    ["%!PS", "application/postscript"],
    ["\x1f\x8b\x08", "application/gzip"],
    ["\xfd7zXZ\0", "application/x-xz"],
    ["\x28\xb5\x2f\xfd", "application/zstd"],
    ["7z\xbc\xaf\x27\x1c", "application/x-7z-compressed"],
    ["Rar!\x1a\x07", "application/vnd.rar"],
    ["\0asm", "application/wasm"],
    ["wOFF", "font/woff"],
    ["wOF2", "font/woff2"],
    ["fLaC", "audio/flac"],
    ["MThd\0\0\0\x06", "audio/midi"],
    ["#!AMR", "audio/amr"],
    ["FLV\x01", "video/x-flv"],
    ["\0\0\x01\xba", "video/mpeg"],
    ["\0\0\x01\xb3", "video/mpeg"],
];

/** The streams of an old Office file that name its program. */
const compoundStreams: readonly (readonly [string, string])[] = [
    ["WordDocument", "application/msword"],
    ["Workbook", "application/vnd.ms-excel"],
    ["Book", "application/vnd.ms-excel"],
    ["PowerPoint Document", "application/vnd.ms-powerpoint"],
    ["__properties_version1.0", "application/vnd.ms-outlook"],
];

/** How the first packet of an Ogg stream starts, for each kind of sound. */
const oggAudioCodecs = ["\x01vorbis", "OpusHead", "\x7fFLAC", "Speex   "];

/** The `mimetype` entries of a ZIP file that name a format. */
const zipMimeTypes = [
    "application/epub+zip",
    "application/vnd.oasis.opendocument.text",
    "application/vnd.oasis.opendocument.spreadsheet",
    "application/vnd.oasis.opendocument.presentation",
];

/**
 * Tells what a file is from its content, not from its name.
 *
 * Give the first few kilobytes of the file, or all of it. A ZIP or Office file
 * can need all of it. It knows these:
 *
 * - images: PNG, JPEG, GIF, WebP, AVIF, HEIC, HEIF, JPEG XL, TIFF, BMP, ICO
 *   and PSD
 * - documents: PDF, RTF, PostScript, DOCX, DOCM, XLSX, XLSM, XLSB, PPTX,
 *   PPTM, ODT, ODS, ODP, EPUB, DOC, XLS, PPT and Outlook MSG
 * - archives: ZIP, gzip, bzip2, xz, Zstandard, 7z, RAR and tar
 * - audio: MP3, AAC, M4A, Ogg, WAV, FLAC, MIDI, AMR and AIFF
 * - video: MP4, MOV, 3GP, 3G2, WebM, MKV, Ogg, MPEG, AVI and FLV
 * - fonts: WOFF, WOFF2, TTF, OTF, TTC and EOT
 * - WebAssembly
 *
 * Anything else gives `undefined`, and so do too few bytes. Plain text, CSV,
 * JSON, HTML and SVG have no signature. Two kinds of file give a broader type
 * when the bytes end too early: a ZIP or Office file, as described below, and a
 * file whose ID3 tag is longer than the bytes given. The sound after the tag
 * cannot be seen then, so the answer is `audio/mpeg`, also for a tagged FLAC or
 * AAC file.
 *
 * Office files from DOCX on, and ODT, ODS, ODP and EPUB files, are ZIP files.
 * They are told apart by the names inside, so a ZIP file whose names do not
 * show which one it is gives `application/zip`. Give the whole file to be sure
 * of this: the start of a file may not yet hold the name that shows a macro. A
 * template is reported as its document: an `.ott` file as ODT, a `.dotx` file
 * as DOCX.
 *
 * DOC, XLS, PPT and MSG files share one container, and the names in its
 * directory tell them apart. The directory is often near the end, so give the
 * whole file. A container whose names say none of these, such as a Windows
 * installer or a password-protected Office file, gives `undefined`.
 *
 * A WebM or MP4 file is reported as video even when it holds only sound, unless
 * an MP4 file says it is audio. An animated PNG is `image/png`, and a camera
 * raw file built on TIFF is `image/tiff`. JPEG XL is known in its boxed form
 * only.
 *
 * A signature is not a proof that the file is whole or safe: check the content
 * with the reader that will use it.
 *
 * @decision The extensions come from a list of its own, which a test compares with `@sgx4u/http`, because importing `getExtension` brings the whole table of media types and makes this function 1.4 kB larger.
 * @example
 * detectFileType(new TextEncoder().encode("%PDF-1.7"))
 * // { mimeType: "application/pdf", extension: "pdf" }
 * detectFileType(new TextEncoder().encode("name,age")) // undefined
 * @see {@link getImageDimensions} Reads the size of a picture.
 * @see {@link matchesFileAccept} Checks a file against an `accept` list.
 */
export function detectFileType(
    bytes: Uint8Array,
): DetectedFileType | undefined {
    const mimeType = readMimeType(bytes);
    if (mimeType === undefined) return undefined;

    return { mimeType, extension: extensionsByMimeType[mimeType]! };
}

/** The media type of the content. The stronger signatures are tried first. */
function readMimeType(bytes: Uint8Array): string | undefined {
    // A tar file starts with a file name, which can look like any signature.
    if (hasText(bytes, 257, "ustar\0") || hasText(bytes, 257, "ustar  ")) {
        return "application/x-tar";
    }

    const signature = signatures.find(([text]) => hasText(bytes, 0, text));
    if (signature !== undefined) return signature[1];
    if (hasText(bytes, 0, "PK")) return readZipType(bytes);
    if (hasText(bytes, 4, "ftyp")) return readIsoMediaType(bytes);
    if (hasText(bytes, 0, "RIFF")) return readRiffType(bytes);
    if (hasText(bytes, 0, "OggS")) return readOggType(bytes);
    if (hasText(bytes, 0, "\x1a\x45\xdf\xa3")) return readMatroskaType(bytes);
    if (hasText(bytes, 0, "ID3")) return readTaggedAudioType(bytes);
    if (hasText(bytes, 0, "FORM")) {
        const isAiff = hasText(bytes, 8, "AIFF") || hasText(bytes, 8, "AIFC");
        return isAiff ? "audio/aiff" : undefined;
    }
    if (hasText(bytes, 0, "\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1")) {
        return readCompoundType(bytes);
    }

    return readShortSignatureType(bytes);
}

/** The type of a ZIP file, by the names of the files inside. */
function readZipType(bytes: Uint8Array): string | undefined {
    const isZip =
        hasText(bytes, 2, "\x03\x04") ||
        hasText(bytes, 2, "\x05\x06") ||
        hasText(bytes, 2, "\x07\x08");
    if (!isZip) return undefined;

    return (
        readZipMimeTypeEntry(bytes) ??
        readOfficeType(readZipMarks(bytes)) ??
        "application/zip"
    );
}

/** The type of a RIFF file: WebP, WAV or AVI. */
function readRiffType(bytes: Uint8Array): string | undefined {
    if (hasText(bytes, 8, "WEBP")) return "image/webp";
    if (hasText(bytes, 8, "WAVE")) return "audio/wav";

    return hasText(bytes, 8, "AVI ") ? "video/x-msvideo" : undefined;
}

/**
 * The type of an Ogg file, by the codecs that its first pages name. Each
 * stream has one such page, and all of them come before the data. The first
 * one may hold only an index of the file (a skeleton).
 */
function readOggType(bytes: Uint8Array): string | undefined {
    let isAudio = false;
    let page = 0;
    do {
        // The page header is 27 bytes and one length byte for each segment.
        const start = page + 27 + (bytes[page + 26] ?? 0);
        if (hasText(bytes, start, "\x80theora")) return "video/ogg";
        isAudio ||= oggAudioCodecs.some((codec) =>
            hasText(bytes, start, codec),
        );
        page = bytes
            .subarray(page + 27, start)
            .reduce((end, length) => end + length, start);
        // Flag 2 marks the first page of a stream.
    } while (hasText(bytes, page, "OggS") && (bytes[page + 5]! & 2) !== 0);

    return isAudio ? "audio/ogg" : undefined;
}

/** WebM or Matroska, by the document type in the header. */
function readMatroskaType(bytes: Uint8Array): string | undefined {
    const end = Math.min(bytes.length, 256);
    for (let offset = 4; offset + 3 < end; offset++) {
        // The document type element, then its length in one or eight bytes.
        if (bytes[offset] !== 0x42 || bytes[offset + 1] !== 0x82) continue;
        const isLong = hasText(bytes, offset + 2, "\x01\0\0\0\0\0\0");
        const length = offset + (isLong ? 9 : 2);
        if (hasText(bytes, length, isLong ? "\x04webm" : "\x84webm")) {
            return "video/webm";
        }
        if (hasText(bytes, length, isLong ? "\x08matroska" : "\x88matroska")) {
            return "video/x-matroska";
        }
    }

    return undefined;
}

/** The type of the sound after an ID3 tag, which is nearly always MP3. */
function readTaggedAudioType(bytes: Uint8Array): string | undefined {
    // Versions 2.2 to 2.4 exist. Text that starts with `ID3` has neither byte.
    const isTag =
        bytes.length >= 10 &&
        bytes[3]! >= 2 &&
        bytes[3]! <= 4 &&
        bytes[4] === 0;
    if (!isTag) return undefined;

    let size = 0;
    for (let offset = 6; offset < 10; offset++) {
        if (bytes[offset]! > 0x7f) return undefined;
        size = size * 128 + bytes[offset]!;
    }

    const footer = (bytes[5]! & 0x10) === 0 ? 0 : 10;
    const start = 10 + size + footer;
    if (hasText(bytes, start, "fLaC")) return "audio/flac";

    return isAacFrame(bytes, start) ? "audio/aac" : "audio/mpeg";
}

/** The type of an old Office file, by the streams at the top of its container. */
function readCompoundType(bytes: Uint8Array): string | undefined {
    const shift = readLittleEndian(bytes, 30, 2);
    if (shift !== 9 && shift !== 12) return undefined;

    const names = readTopNames(bytes, 2 ** shift);

    return compoundStreams.find(([name]) => names.has(name))?.[1];
}

/** The formats with a short signature, each checked further. */
function readShortSignatureType(bytes: Uint8Array): string | undefined {
    if (isBitmap(bytes)) return "image/bmp";
    if (isIcon(bytes)) return "image/vnd.microsoft.icon";
    if (isBzip2(bytes)) return "application/x-bzip2";
    if (hasText(bytes, 0, "OTTO") && isFontDirectory(bytes)) return "font/otf";
    if (
        (hasText(bytes, 0, "\0\x01\0\0") || hasText(bytes, 0, "true")) &&
        isFontDirectory(bytes)
    ) {
        return "font/ttf";
    }
    if (
        hasText(bytes, 0, "ttcf\0\x01\0\0") ||
        hasText(bytes, 0, "ttcf\0\x02\0\0")
    ) {
        return "font/collection";
    }
    if (isEmbeddedFont(bytes)) return "application/vnd.ms-fontobject";
    if (isAacFrame(bytes, 0)) return "audio/aac";

    return isMpegAudioFrame(bytes) ? "audio/mpeg" : undefined;
}

/** The type that an OpenDocument or EPUB file stores as its first file. */
function readZipMimeTypeEntry(bytes: Uint8Array): string | undefined {
    const isStored = readLittleEndian(bytes, 8, 2) === 0;
    const nameLength = readLittleEndian(bytes, 26, 2);
    if (!isStored || nameLength !== 8 || !hasText(bytes, 30, "mimetype")) {
        return undefined;
    }

    const start = 38 + readLittleEndian(bytes, 28, 2);
    const size = readLittleEndian(bytes, 18, 4);

    return zipMimeTypes.find((mimeType) =>
        // A template stores the type of its document with `-template` after it.
        [mimeType, `${mimeType}-template`].some(
            (stored) => stored.length === size && hasText(bytes, start, stored),
        ),
    );
}

/**
 * The type of an Office file, from the marks of its names. It needs the list of
 * content types or the main part of a document: a folder name alone is not
 * enough.
 */
function readOfficeType(marks: ReadonlySet<string>): string | undefined {
    const isPackage = [
        "[Content_Types].xml",
        "word/document.xml",
        "xl/workbook.xml",
        "ppt/presentation.xml",
        "xl/workbook.bin",
    ].some((name) => marks.has(name));
    if (!isPackage) return undefined;

    const prefix = "application/vnd.openxmlformats-officedocument.";
    if (marks.has("word/")) {
        return marks.has("word/vbaProject.bin")
            ? "application/vnd.ms-word.document.macroenabled.12"
            : `${prefix}wordprocessingml.document`;
    }
    if (marks.has("xl/")) {
        if (marks.has("xl/workbook.bin")) {
            return "application/vnd.ms-excel.sheet.binary.macroenabled.12";
        }

        return marks.has("xl/vbaProject.bin")
            ? "application/vnd.ms-excel.sheet.macroenabled.12"
            : `${prefix}spreadsheetml.sheet`;
    }
    if (marks.has("ppt/")) {
        return marks.has("ppt/vbaProject.bin")
            ? "application/vnd.ms-powerpoint.presentation.macroenabled.12"
            : `${prefix}presentationml.presentation`;
    }

    return undefined;
}

/**
 * The names and folders of a ZIP file that tell Office files apart. The names
 * come from the list at the end of the file when the bytes reach it, and
 * otherwise from the headers in front of each file.
 */
function readZipMarks(bytes: Uint8Array): Set<string> {
    const marks = new Set<string>();
    const end = findZipDirectoryEnd(bytes);
    if (end === undefined) {
        addLocalHeaderMarks(bytes, marks);
        return marks;
    }

    let position = readLittleEndian(bytes, end + 16, 4);
    while (position + 46 <= end && hasText(bytes, position, "PK\x01\x02")) {
        const nameLength = readLittleEndian(bytes, position + 28, 2);
        addZipMark(bytes, position + 46, nameLength, marks);
        position +=
            46 +
            nameLength +
            readLittleEndian(bytes, position + 30, 2) +
            readLittleEndian(bytes, position + 32, 2);
    }

    return marks;
}

/** An AAC frame header (ADTS) with a real sample rate and length. */
function isAacFrame(bytes: Uint8Array, offset: number): boolean {
    if (offset + 7 > bytes.length || bytes[offset] !== 0xff) return false;

    const length = (readBigEndian(bytes, offset + 3, 3) >> 5) & 0x1fff;

    return (
        (bytes[offset + 1]! & 0xf6) === 0xf0 &&
        ((bytes[offset + 2]! >> 2) & 0x0f) <= 12 &&
        length >= 7
    );
}

/**
 * The names at the top level of an OLE2 container. The directory is a tree, so
 * the names inside an embedded document are not taken for the file's own.
 */
function readTopNames(bytes: Uint8Array, sectorSize: number): Set<string> {
    const sectors = readDirectorySectors(bytes, sectorSize);
    const perSector = sectorSize / 128;
    const findEntry = (id: number): number | undefined => {
        const sector = sectors[Math.floor(id / perSector)];

        return sector === undefined
            ? undefined
            : (sector + 1) * sectorSize + (id % perSector) * 128;
    };
    const decoder = new TextDecoder("utf-16le");
    const names = new Set<string>();
    const seen = new Set<number>();
    // The first entry is the root, and it points at the tree of its names.
    const waiting = [
        readLittleEndian(bytes, (findEntry(0) ?? bytes.length) + 76, 4),
    ];
    while (waiting.length > 0) {
        const id = waiting.pop()!;
        const start = findEntry(id);
        if (start === undefined || seen.has(id)) continue;

        seen.add(id);
        // The length counts the closing zero, two bytes.
        const length = Math.min(readLittleEndian(bytes, start + 64, 2), 64);
        if (!(length >= 2)) continue;
        names.add(decoder.decode(bytes.subarray(start, start + length - 2)));
        waiting.push(
            readLittleEndian(bytes, start + 68, 4),
            readLittleEndian(bytes, start + 72, 4),
        );
    }

    return names;
}

/** `BZh`, the block size and the mark of the first or the last block. */
function isBzip2(bytes: Uint8Array): boolean {
    return (
        hasText(bytes, 0, "BZh") &&
        bytes[3]! >= 0x31 &&
        bytes[3]! <= 0x39 &&
        (hasText(bytes, 4, "1AY&SY") || hasText(bytes, 4, "\x17rE8P\x90"))
    );
}

/** Whether the table count and the search range of a font agree. */
function isFontDirectory(bytes: Uint8Array): boolean {
    const tables = readBigEndian(bytes, 4, 2);

    return (
        tables > 0 &&
        readBigEndian(bytes, 6, 2) === 16 * 2 ** Math.floor(Math.log2(tables))
    );
}

/** The version and the magic number of an Embedded OpenType font. */
function isEmbeddedFont(bytes: Uint8Array): boolean {
    return (
        hasText(bytes, 34, "LP") &&
        [0x10000, 0x20001, 0x20002].includes(readLittleEndian(bytes, 8, 4))
    );
}

/** An MPEG audio frame header of layer II or III with real values. */
function isMpegAudioFrame(bytes: Uint8Array): boolean {
    if (bytes.length < 4 || bytes[0] !== 0xff) return false;

    const second = bytes[1]!;
    const third = bytes[2]!;
    const layer = (second >> 1) & 3;

    return (
        (second & 0xe0) === 0xe0 &&
        ((second >> 3) & 3) !== 1 &&
        // Layer I is left out: the byte order mark of UTF-16 text looks like it.
        (layer === 1 || layer === 2) &&
        third >> 4 !== 0 &&
        third >> 4 !== 0x0f &&
        ((third >> 2) & 3) !== 3 &&
        (bytes[3]! & 3) !== 2
    );
}

/**
 * Where the record that closes a ZIP file starts. It counts only when it ends
 * the bytes and points at a list that stops right before it.
 */
function findZipDirectoryEnd(bytes: Uint8Array): number | undefined {
    const last = bytes.length - 22;
    for (let end = last; end >= 0 && end >= last - 0xffff; end--) {
        if (
            bytes[end] === 0x50 &&
            hasText(bytes, end, "PK\x05\x06") &&
            readLittleEndian(bytes, end + 20, 2) === last - end &&
            readLittleEndian(bytes, end + 12, 4) +
                readLittleEndian(bytes, end + 16, 4) ===
                end
        ) {
            return end;
        }
    }

    return undefined;
}

/** Adds the marks of the names in front of each file of a ZIP file. */
function addLocalHeaderMarks(bytes: Uint8Array, marks: Set<string>): void {
    let position = 0;
    while (position + 30 <= bytes.length) {
        if (!hasText(bytes, position, "PK\x03\x04")) return;

        const nameLength = readLittleEndian(bytes, position + 26, 2);
        addZipMark(bytes, position + 30, nameLength, marks);
        const start =
            position +
            30 +
            nameLength +
            readLittleEndian(bytes, position + 28, 2);
        const size = readLittleEndian(bytes, position + 18, 4);
        // A writer that streams puts the size after the file, so look for the
        // next header instead.
        const isSizeUnknown =
            (bytes[position + 6]! & 8) !== 0 || size === 0xffffffff;
        position = isSizeUnknown ? findLocalHeader(bytes, start) : start + size;
    }
}

/** Adds the mark of one name of a ZIP file, when it is one that counts. */
function addZipMark(
    bytes: Uint8Array,
    start: number,
    length: number,
    marks: Set<string>,
): void {
    if (start + length > bytes.length) return;

    for (const name of [
        "[Content_Types].xml",
        "word/document.xml",
        "word/vbaProject.bin",
        "xl/workbook.xml",
        "xl/vbaProject.bin",
        "xl/workbook.bin",
        "ppt/presentation.xml",
        "ppt/vbaProject.bin",
    ]) {
        if (length === name.length && hasText(bytes, start, name)) {
            marks.add(name);
        }
    }
    for (const folder of ["word/", "xl/", "ppt/"]) {
        if (length >= folder.length && hasText(bytes, start, folder)) {
            marks.add(folder);
        }
    }
}

/** The sectors that hold the directory of an OLE2 container, in order. */
function readDirectorySectors(bytes: Uint8Array, sectorSize: number): number[] {
    const perSector = sectorSize / 4;
    const lists = readTableLists(bytes, sectorSize);
    const sectors: number[] = [];
    let sector = readLittleEndian(bytes, 48, 4);
    // The numbers from 0xfffffffa end a chain. A real directory is short.
    while (sector < 0xfffffffa && sectors.length < 1024) {
        sectors.push(sector);
        const index = Math.floor(sector / perSector);
        const table = findTableSector(bytes, sectorSize, lists, index);
        const offset = (table + 1) * sectorSize + 4 * (sector % perSector);
        sector = readLittleEndian(bytes, offset, 4);
    }

    return sectors;
}

/** Where the next file header of a ZIP file starts, or the end of the bytes. */
function findLocalHeader(bytes: Uint8Array, from: number): number {
    let position = bytes.indexOf(0x50, from);
    while (position !== -1 && !hasText(bytes, position, "PK\x03\x04")) {
        position = bytes.indexOf(0x50, position + 1);
    }

    return position === -1 ? bytes.length : position;
}

/**
 * The sectors that go on with the list of the allocation table, for a file too
 * large for the list in its header (from about 7 MB).
 */
function readTableLists(bytes: Uint8Array, sectorSize: number): number[] {
    const lists = new Set<number>();
    let sector = readLittleEndian(bytes, 68, 4);
    // A broken file can loop. 1024 lists already cover gigabytes.
    while (sector < 0xfffffffa && !lists.has(sector) && lists.size < 1024) {
        lists.add(sector);
        // The last number of a list is the sector of the next one.
        sector = readLittleEndian(bytes, (sector + 2) * sectorSize - 4, 4);
    }

    return [...lists];
}

/**
 * The sector that holds one part of the allocation table, or `NaN` when no list
 * names it.
 */
function findTableSector(
    bytes: Uint8Array,
    sectorSize: number,
    lists: number[],
    index: number,
): number {
    // The header lists the first 109 parts.
    if (index < 109) return readLittleEndian(bytes, 76 + 4 * index, 4);

    const perList = sectorSize / 4 - 1;
    const list = lists[Math.floor((index - 109) / perList)];
    if (list === undefined) return Number.NaN;
    const entry = 4 * ((index - 109) % perList);

    return readLittleEndian(bytes, (list + 1) * sectorSize + entry, 4);
}
