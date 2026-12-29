import { getCrc32 } from "../get-crc32/get-crc32.js";
import { assertLimit } from "../utils/arguments.util.js";
import { joinBytes } from "../utils/bytes.util.js";
import { findFileFolderPath, isSafePath } from "../utils/path.util.js";
import type {
    ReadZipArgumentsType,
    ReadZipResultType,
    ZipFileType,
} from "./read-zip.type.js";

/** The characters of the bytes 128 to 255 in code page 437. */
const cp437 =
    "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■\u00a0";

/** Why an archive is refused. */
type ReasonType = Extract<ReadZipResultType, { isValid: false }>["reason"];

/** One record of the list of files at the end of an archive. */
type EntryType = {
    name: Uint8Array;
    path: string;
    flags: number;
    method: number;
    time: number;
    date: number;
    crc: number;
    compressedSize: number;
    size: number;
    offset: number;
    isSymbolicLink: boolean;
};

/** An entry and where its packed bytes are. */
type LocatedEntryType = EntryType & { start: number };

/** Carries the reason an archive is refused out of the reading functions. */
class Refusal extends Error {
    constructor(readonly reason: ReasonType) {
        super(reason);
    }
}

/**
 * Reads the files of a ZIP archive, such as an upload, and says why when it
 * will not.
 *
 * The result holds every file asked for or none. Each file is checked against
 * its size and checksum, and unpacking stops as soon as `maximumSize` is
 * passed, whatever the archive claims.
 *
 * A `\` in a name is read as `/` and a leading `./` is dropped, as Windows
 * PowerShell and `tar` write them. A path that is then absolute or has a `.`,
 * `..` or empty part, a drive letter or a null character refuses the whole
 * archive, also when the filter leaves that file out. So do two entries with
 * one path, a file that is also a folder of another entry, and overlapping
 * data. Folders are not listed.
 *
 * A name comes from the Unicode Path field when the entry has one that matches
 * its name. It is otherwise read as UTF-8, and as code page 437 when it is not
 * marked as UTF-8 and is not valid as such. A path is not checked for names a
 * system reserves, and two paths may differ in case only, though such files
 * overwrite each other on Windows and macOS.
 *
 * @returns `isValid: true` with the files, or `isValid: false` with a reason.
 * @throws {@link RangeError} When `maximumSize` or `maximumFiles` is not a
 * positive integer or `Infinity`.
 *
 * @example
 * const archive = await createZip({
 *     files: [{ path: "hello.txt", content: "Hello" }],
 * });
 * const result = await readZip({
 *     bytes: archive,
 *     maximumSize: 1_000_000,
 *     maximumFiles: 100,
 * });
 * result.isValid && result.files[0]?.path // "hello.txt"
 *
 * @example
 * await readZip({
 *     bytes: new Uint8Array([1, 2, 3]),
 *     maximumSize: 1_000_000,
 *     maximumFiles: 100,
 * }) // { isValid: false, reason: "damaged" }
 *
 * @see {@link createZip} Writes an archive.
 */
export async function readZip({
    bytes,
    maximumSize,
    maximumFiles,
    filter,
}: ReadZipArgumentsType): Promise<ReadZipResultType> {
    assertLimit("readZip: maximumSize", maximumSize);
    assertLimit("readZip: maximumFiles", maximumFiles);

    try {
        const located = readArchive(bytes);
        const wanted = selectEntries(located, filter);
        if (wanted.length > maximumFiles) throw new Refusal("tooLarge");
        wanted.forEach(assertReadable);

        const files: ZipFileType[] = [];
        let remaining = maximumSize;
        for (const entry of wanted) {
            const content = await unpack(bytes, entry, remaining);
            remaining -= content.length;
            files.push({
                path: entry.path,
                content,
                modifiedAt: toDate(entry.time, entry.date),
            });
        }

        return { isValid: true, files };
    } catch (error) {
        if (error instanceof Refusal) {
            return { isValid: false, reason: error.reason };
        }

        throw error;
    }
}

/** Reads the list of files and finds the data of each one. */
function readArchive(bytes: Uint8Array): LocatedEntryType[] {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    try {
        const { entries, listStart } = readEntries(bytes, view);

        return locateEntries(bytes, view, entries, listStart);
    } catch (error) {
        // A field points past the end of the archive.
        if (error instanceof RangeError) throw new Refusal("damaged");
        throw error;
    }
}

/** Reads the list of files that the end record of the archive points to. */
function readEntries(
    bytes: Uint8Array,
    view: DataView,
): { entries: EntryType[]; listStart: number } {
    const end = findEndRecord(view);
    // A ZIP64 archive has a locator right before the end record.
    if (end >= 20 && view.getUint32(end - 20, true) === 0x07064b50) {
        throw new Refusal("unsupported");
    }

    const count = view.getUint16(end + 10, true);
    const listSize = view.getUint32(end + 12, true);
    const listStart = view.getUint32(end + 16, true);
    if (
        view.getUint16(end + 4, true) !== 0 ||
        view.getUint16(end + 6, true) !== 0 ||
        view.getUint16(end + 8, true) !== count
    ) {
        throw new Refusal("unsupported");
    }
    if (listStart + listSize !== end) throw new Refusal("damaged");

    const entries: EntryType[] = [];
    let position = listStart;
    for (let index = 0; index < count; index += 1) {
        if (view.getUint32(position, true) !== 0x02014b50) {
            throw new Refusal("damaged");
        }

        const nameEnd = position + 46 + view.getUint16(position + 28, true);
        entries.push(readEntry(bytes, view, position, nameEnd));
        position =
            nameEnd +
            view.getUint16(position + 30, true) +
            view.getUint16(position + 32, true);
    }

    if (position !== end) throw new Refusal("damaged");

    return { entries, listStart };
}

/** The position of the end record, which only a comment may follow. */
function findEndRecord(view: DataView): number {
    const last = view.byteLength - 22;
    for (let at = last; at >= 0 && at >= last - 0xffff; at -= 1) {
        if (
            view.getUint32(at, true) === 0x06054b50 &&
            view.getUint16(at + 20, true) === last - at
        ) {
            return at;
        }
    }

    throw new Refusal("damaged");
}

/** Reads one record of the list of files. */
function readEntry(
    bytes: Uint8Array,
    view: DataView,
    position: number,
    nameEnd: number,
): EntryType {
    const flags = view.getUint16(position + 8, true);
    const compressedSize = view.getUint32(position + 20, true);
    const size = view.getUint32(position + 24, true);
    const offset = view.getUint32(position + 42, true);
    if ([compressedSize, size, offset].includes(0xffffffff)) {
        throw new Refusal("unsupported");
    }

    const name = bytes.subarray(position + 46, nameEnd);
    // The host that wrote the entry: 3 is Unix and 19 is macOS, whose file
    // mode is in the upper half of the external attributes.
    const host = view.getUint8(position + 5);
    const mode = view.getUint32(position + 38, true) >>> 16;

    const unicodeName = findUnicodeName(
        view,
        bytes,
        name,
        nameEnd,
        nameEnd + view.getUint16(position + 30, true),
    );

    return {
        name,
        path: toPath(
            unicodeName === undefined
                ? decodeName(name, (flags & 0x0800) !== 0)
                : decodeName(unicodeName, true),
        ),
        flags,
        method: view.getUint16(position + 10, true),
        time: view.getUint16(position + 12, true),
        date: view.getUint16(position + 14, true),
        crc: view.getUint32(position + 16, true),
        compressedSize,
        size,
        offset,
        isSymbolicLink:
            (host === 3 || host === 19) && (mode & 0xf000) === 0xa000,
    };
}

/**
 * The UTF-8 name in the Unicode Path field among the extra fields of an entry,
 * when that field was written for the name the entry has.
 */
function findUnicodeName(
    view: DataView,
    bytes: Uint8Array,
    name: Uint8Array,
    start: number,
    end: number,
): Uint8Array | undefined {
    let at = start;
    // Worked out once: an entry may hold thousands of these fields.
    let checksum: number | undefined;
    while (at + 4 <= end) {
        const next = at + 4 + view.getUint16(at + 2, true);
        // Version 1, then the checksum of the name the field replaces.
        if (
            view.getUint16(at, true) === 0x7075 &&
            next >= at + 9 &&
            next <= end &&
            view.getUint8(at + 4) === 1 &&
            view.getUint32(at + 5, true) === (checksum ??= getCrc32(name))
        ) {
            return bytes.subarray(at + 9, next);
        }

        at = next;
    }

    return undefined;
}

/** The text of a name, from UTF-8 or from code page 437. */
function decodeName(name: Uint8Array, isMarkedUtf8: boolean): string {
    try {
        // Many tools write UTF-8 without the mark, macOS among them, and
        // code page 437 text is very rarely also valid UTF-8.
        return new TextDecoder("utf-8", {
            fatal: true,
            ignoreBOM: true,
        }).decode(name);
    } catch {
        if (isMarkedUtf8) throw new Refusal("damaged");

        return Array.from(name, (byte) =>
            byte < 128 ? String.fromCharCode(byte) : cp437[byte - 128],
        ).join("");
    }
}

/**
 * A name as a path: `\` is read as `/` and a leading `./` is dropped. The name
 * `./` alone, the folder that was packed, is kept as it is.
 */
function toPath(name: string): string {
    return name.replaceAll("\\", "/").replace(/^\.\/(?=.)/s, "");
}

/**
 * Checks every path, finds the data of every entry through its local header
 * and refuses entries that overlap.
 */
function locateEntries(
    bytes: Uint8Array,
    view: DataView,
    entries: readonly EntryType[],
    listStart: number,
): LocatedEntryType[] {
    const paths = new Set<string>();
    for (const { path } of entries) {
        // "./" is the folder that was packed, which holds the other paths.
        const isSafe =
            path === "./" ||
            isSafePath(path.endsWith("/") ? path.slice(0, -1) : path);
        if (!isSafe) throw new Refusal("unsafePath");
        if (paths.has(path)) throw new Refusal("damaged");
        paths.add(path);
    }

    if (findFileFolderPath(paths) !== undefined) throw new Refusal("damaged");

    const located = entries.map((entry) => {
        const { offset, name } = entry;
        const nameLength = view.getUint16(offset + 26, true);
        const start =
            offset + 30 + nameLength + view.getUint16(offset + 28, true);
        // Both headers must hold one name, or two readers could see two
        // different files.
        if (
            view.getUint32(offset, true) !== 0x04034b50 ||
            nameLength !== name.length ||
            name.some((byte, index) => byte !== bytes[offset + 30 + index])
        ) {
            throw new Refusal("damaged");
        }

        return { ...entry, start };
    });

    let previousEnd = 0;
    for (const entry of [...located].sort((a, b) => a.offset - b.offset)) {
        if (entry.offset < previousEnd) throw new Refusal("damaged");
        previousEnd = entry.start + entry.compressedSize;
    }

    if (previousEnd > listStart) throw new Refusal("damaged");

    return located;
}

/** The entries that are files and that the filter asks for. */
function selectEntries(
    entries: readonly LocatedEntryType[],
    filter: ReadZipArgumentsType["filter"],
): LocatedEntryType[] {
    return entries.filter((entry) => {
        if (entry.path.endsWith("/")) {
            if (entry.size !== 0) throw new Refusal("damaged");

            return false;
        }

        return filter === undefined || filter(entry.path);
    });
}

/** Refuses an entry whose data cannot be read. */
function assertReadable({
    flags,
    method,
    isSymbolicLink,
}: LocatedEntryType): void {
    // Bit 0 marks encryption, bit 13 an encrypted list of files.
    if ((flags & 0x2001) !== 0) throw new Refusal("encrypted");
    if (isSymbolicLink || (method !== 0 && method !== 8)) {
        throw new Refusal("unsupported");
    }
}

/**
 * The bytes of one file, counted as they come out and checked against the size
 * and checksum of the entry.
 */
async function unpack(
    bytes: Uint8Array,
    { start, compressedSize, method, size, crc }: LocatedEntryType,
    remaining: number,
): Promise<Uint8Array<ArrayBuffer>> {
    const packed = bytes.subarray(start, start + compressedSize);
    let content: Uint8Array<ArrayBuffer>;
    if (method === 0) {
        if (packed.length > remaining) throw new Refusal("tooLarge");
        // A copy, so that the result does not share memory with the archive.
        content = new Uint8Array(packed);
    } else {
        content = await inflate(packed, size, remaining);
    }
    if (content.length !== size || getCrc32(content) !== crc) {
        throw new Refusal("damaged");
    }

    return content;
}

/**
 * Unpacks deflate data and stops as soon as more comes out than the limit or
 * the entry allows.
 */
async function inflate(
    packed: Uint8Array,
    size: number,
    remaining: number,
): Promise<Uint8Array<ArrayBuffer>> {
    const decompression = new DecompressionStream("deflate-raw");
    let position = 0;
    // Fed in small pieces as the output is read, because one piece of a bomb
    // can grow a thousand times before any of it is counted.
    const reader = new ReadableStream<Uint8Array<ArrayBuffer>>({
        pull(controller) {
            if (position >= packed.length) {
                controller.close();
                return;
            }

            controller.enqueue(
                new Uint8Array(packed.subarray(position, position + 4096)),
            );
            position += 4096;
        },
    })
        .pipeThrough(decompression)
        .getReader();

    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let total = 0;
    for (;;) {
        const next = await reader.read().catch(() => {
            throw new Refusal("damaged");
        });
        if (next.done) break;
        total += next.value.length;
        if (total > remaining || total > size) {
            await reader.cancel().catch(() => {});
            throw new Refusal(total > remaining ? "tooLarge" : "damaged");
        }

        chunks.push(next.value);
    }

    return joinBytes(chunks);
}

/** The date of a DOS date and time, which have no time zone, as local time. */
function toDate(time: number, date: number): Date {
    return new Date(
        1980 + (date >> 9),
        // A writer that sets no date leaves month and day 0.
        Math.max((date >> 5) & 15, 1) - 1,
        Math.max(date & 31, 1),
        time >> 11,
        (time >> 5) & 63,
        (time & 31) * 2,
    );
}
