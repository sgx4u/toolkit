import { getCrc32 } from "../get-crc32/get-crc32.js";
import { joinBytes } from "../utils/bytes.util.js";
import { findFileFolderPath, isSafePath } from "../utils/path.util.js";
import type {
    CreateZipArgumentsType,
    CreateZipFileType,
} from "./create-zip.type.js";

/** The largest size or position a ZIP archive holds without ZIP64. */
const largestSize = 0xfffffffe;
const largestFileCount = 0xffff;
/** General purpose bit 11: the name is UTF-8. */
const utf8Flag = 0x0800;
/** 1980-01-01 as a DOS date, the first day the format can hold. */
const firstDosDate = (1 << 5) | 1;

/** A file ready to be written: its bytes packed and its header fields known. */
type PackedFileType = {
    name: Uint8Array;
    data: Uint8Array;
    method: number;
    crc: number;
    size: number;
    time: number;
    date: number;
};

/**
 * Packs files into one ZIP archive, for a "download all" button or an export.
 *
 * Each file is compressed with deflate, or stored as it is when that is not
 * smaller, as with a JPEG. Names are written as UTF-8. The archive holds files
 * only: a folder in a path needs no entry of its own, and an empty folder
 * cannot be written. The same files give the same bytes on the same runtime
 * and time zone. The whole archive is built in memory, and no input is
 * changed.
 *
 * @returns The bytes of the archive.
 * @throws {@link RangeError} When a path is empty, absolute, ends in `/` or
 * has a `.`, `..` or empty part, a backslash, a drive letter or a null
 * character or half of a two-part character; when two files have one path; when
 * a file is also a folder of another, as `a` and `a/b`; when a path is longer
 * than 65,535 bytes; when `modifiedAt` is not a date from 1980 to 2107; and
 * when there are more than 65,535 files or the archive would reach 4 GB, which
 * needs ZIP64.
 *
 * @example
 * const archive = await createZip({
 *     files: [{ path: "notes/hello.txt", content: "Hello" }],
 * });
 * archive.length // 133
 *
 * @see {@link readZip} Reads the files of an archive.
 */
export async function createZip({
    files,
}: CreateZipArgumentsType): Promise<Uint8Array<ArrayBuffer>> {
    assertFiles(files);

    const locals: Uint8Array[] = [];
    const centrals: Uint8Array[] = [];
    let offset = 0;
    let centralSize = 0;
    // One file at a time, so that only one is being compressed in memory.
    for (const file of files) {
        const packed = await packFile(file);
        const local = buildLocalHeader(packed);
        const central = buildCentralHeader(packed, offset);
        locals.push(local, packed.data);
        centrals.push(central);
        offset += local.length + packed.data.length;
        centralSize += central.length;
        assertSize(offset + centralSize + 22);
    }

    return joinBytes([
        ...locals,
        ...centrals,
        buildEndRecord(files.length, centralSize, offset),
    ]);
}

/** Refuses the paths, dates and file count that would give a bad archive. */
function assertFiles(files: readonly CreateZipFileType[]): void {
    if (files.length > largestFileCount) {
        throw new RangeError(
            `createZip: files must be at most ${largestFileCount} files, received ${files.length}`,
        );
    }

    const paths = new Set<string>();
    for (const { path, modifiedAt } of files) {
        if (!isSafePath(path)) {
            throw new RangeError(
                `createZip: path must be a relative file path with "/" between folders and no "." or ".." part, received ${JSON.stringify(path)}`,
            );
        }
        if (paths.has(path)) {
            throw new RangeError(
                `createZip: path must be used by one file only, received ${JSON.stringify(path)} twice`,
            );
        }

        paths.add(path);
        if (modifiedAt === undefined) continue;

        const year = modifiedAt.getFullYear();
        if (!(year >= 1980 && year <= 2107)) {
            throw new RangeError(
                `createZip: modifiedAt must be a date from 1980 to 2107, received ${String(modifiedAt)}`,
            );
        }
    }

    const fileFolder = findFileFolderPath(paths);
    if (fileFolder !== undefined) {
        throw new RangeError(
            `createZip: path must not be both a file and a folder, received ${JSON.stringify(fileFolder)}`,
        );
    }
}

/** Reads the bytes of one file, compresses them and works out its fields. */
async function packFile({
    path,
    content,
    modifiedAt,
}: CreateZipFileType): Promise<PackedFileType> {
    const name = new TextEncoder().encode(path);
    if (name.length > 0xffff) {
        throw new RangeError(
            `createZip: path must be at most 65535 bytes, received ${name.length}`,
        );
    }

    const blob = new Blob([content as string | Blob | Uint8Array<ArrayBuffer>]);
    assertSize(blob.size);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    // An empty file cannot get smaller. A compression stream hands its work to
    // another thread several times, and on a busy machine each wait adds up.
    const compressed =
        bytes.length === 0
            ? bytes
            : new Uint8Array(
                  await new Response(
                      blob
                          .stream()
                          .pipeThrough(new CompressionStream("deflate-raw")),
                  ).arrayBuffer(),
              );
    const isSmaller = compressed.length < bytes.length;

    return {
        name,
        data: isSmaller ? compressed : bytes,
        method: isSmaller ? 8 : 0,
        crc: getCrc32(bytes),
        size: bytes.length,
        ...(modifiedAt === undefined
            ? { time: 0, date: firstDosDate }
            : toDosTime(modifiedAt)),
    };
}

/** The header written before the data of a file, with its name. */
function buildLocalHeader(file: PackedFileType): Uint8Array {
    const header = new Uint8Array(30 + file.name.length);
    const view = new DataView(header.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(4, 20, true);
    writeSharedFields(view, 6, file);
    header.set(file.name, 30);

    return header;
}

/** The entry of a file in the list at the end of the archive. */
function buildCentralHeader(file: PackedFileType, offset: number): Uint8Array {
    const header = new Uint8Array(46 + file.name.length);
    const view = new DataView(header.buffer);
    view.setUint32(0, 0x02014b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(6, 20, true);
    writeSharedFields(view, 8, file);
    view.setUint32(42, offset, true);
    header.set(file.name, 46);

    return header;
}

/** Refuses a size that only ZIP64 could hold. */
function assertSize(size: number): void {
    if (size <= largestSize) return;

    throw new RangeError(
        `createZip: files must give an archive under 4 GB, received at least ${size} bytes`,
    );
}

/** The date and time fields of a ZIP header, from the local time. */
function toDosTime(value: Date): { time: number; date: number } {
    return {
        time:
            (value.getHours() << 11) |
            (value.getMinutes() << 5) |
            (value.getSeconds() >> 1),
        date:
            ((value.getFullYear() - 1980) << 9) |
            ((value.getMonth() + 1) << 5) |
            value.getDate(),
    };
}

/** Writes the fields both headers of a file share, from the flags on. */
function writeSharedFields(
    view: DataView,
    start: number,
    file: PackedFileType,
): void {
    view.setUint16(start, utf8Flag, true);
    view.setUint16(start + 2, file.method, true);
    view.setUint16(start + 4, file.time, true);
    view.setUint16(start + 6, file.date, true);
    view.setUint32(start + 8, file.crc, true);
    view.setUint32(start + 12, file.data.length, true);
    view.setUint32(start + 16, file.size, true);
    view.setUint16(start + 20, file.name.length, true);
}

/** The record that ends an archive and says where the list of files is. */
function buildEndRecord(
    count: number,
    centralSize: number,
    centralOffset: number,
): Uint8Array {
    const record = new Uint8Array(22);
    const view = new DataView(record.buffer);
    view.setUint32(0, 0x06054b50, true);
    view.setUint16(8, count, true);
    view.setUint16(10, count, true);
    view.setUint32(12, centralSize, true);
    view.setUint32(16, centralOffset, true);

    return record;
}
