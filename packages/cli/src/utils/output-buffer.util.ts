/** The size of the pieces output is copied into. */
const blockSize = 65_536;

/** Keeps a bounded part of what is added to it. */
export type OutputBufferType = {
    add: (chunk: Buffer) => void;
    isTruncated: () => boolean;
    /** The kept text; a truncated text says how much is left out. */
    readText: () => string;
    /** A copy of the kept start. */
    readBytes: () => Uint8Array;
};

/** How much to keep. */
type OutputBufferOptionsType = {
    /** The most bytes kept. */
    limit: number;
    /** Keeps the start and the end instead of the start alone. */
    keepsEnd: boolean;
};

/** Makes a buffer whose memory is bounded by its limit, however much is added. */
export function createOutputBuffer({
    limit,
    keepsEnd,
}: OutputBufferOptionsType): OutputBufferType {
    const startSize = keepsEnd ? Math.ceil(limit / 2) : limit;
    const start = createBlockList(startSize);
    const end = createBlockList(limit - startSize);
    let total = 0;

    return {
        add(chunk) {
            const room = Math.max(startSize - total, 0);
            total += chunk.length;
            if (room > 0) start.add(chunk.subarray(0, room));
            if (chunk.length > room) end.add(chunk.subarray(room));
        },
        isTruncated: () => total > limit,
        readText() {
            const head = start.read();
            const tail = end.read();
            if (total <= limit) {
                return Buffer.concat([head, tail]).toString("utf8");
            }

            const wholeHead = head.subarray(0, findBoundary(head));
            const wholeTail = tail.subarray(countContinuationBytes(tail));
            const leftOut = total - wholeHead.length - wholeTail.length;

            return `${wholeHead.toString("utf8")}\n[... ${leftOut} bytes left out ...]\n${wholeTail.toString("utf8")}`;
        },
        readBytes: () => new Uint8Array(start.read()),
    };
}

/** Keeps the last `capacity` bytes added, in a list of blocks. */
function createBlockList(capacity: number): {
    add: (bytes: Buffer) => void;
    read: () => Buffer;
} {
    const blocks: Buffer[] = [];
    let used = blockSize;

    return {
        add(bytes) {
            if (capacity === 0) return;
            for (let offset = 0; offset < bytes.length;) {
                if (used === blockSize) {
                    blocks.push(Buffer.allocUnsafe(blockSize));
                    used = 0;
                }

                const copied = bytes.copy(
                    blocks.at(-1) as Buffer,
                    used,
                    offset,
                );
                offset += copied;
                used += copied;
                while ((blocks.length - 2) * blockSize + used >= capacity) {
                    blocks.shift();
                }
            }
        },
        read() {
            const length = (blocks.length - 1) * blockSize + used;

            return Buffer.concat(blocks, length).subarray(
                Math.max(length - capacity, 0),
            );
        },
    };
}

/** Gives the length of `bytes` without a UTF-8 character that is cut at its end. */
function findBoundary(bytes: Buffer): number {
    for (let back = 1; back <= Math.min(3, bytes.length); back += 1) {
        const byte = bytes[bytes.length - back] as number;
        if ((byte & 0xc0) === 0x80) continue;
        const size = byte >= 0xf0 ? 4 : byte >= 0xe0 ? 3 : byte >= 0xc0 ? 2 : 1;
        return size > back ? bytes.length - back : bytes.length;
    }

    return bytes.length;
}

/** Counts the bytes at the start that belong to a character begun before. */
function countContinuationBytes(bytes: Buffer): number {
    let count = 0;
    while (count < 3 && ((bytes[count] ?? 0) & 0xc0) === 0x80) count += 1;

    return count;
}
