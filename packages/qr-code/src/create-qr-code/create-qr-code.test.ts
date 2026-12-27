import { describe, expect, it } from "vitest";
import { createQrCode } from "./create-qr-code.js";
import type { QrCodeErrorCorrectionType } from "./create-qr-code.type.js";

const levels = ["low", "medium", "quartile", "high"] as const;

/** The two format bits each level is written with. */
const levelBits = { low: 1, medium: 0, quartile: 3, high: 2 };

/**
 * A digest of the modules of `"qr-code"` in each version, for the levels low,
 * medium, quartile and high. The grids behind them were matched module for
 * module against a second implementation of ISO/IEC 18004.
 */
const digests = [
    ["dd9bd11d", "a837266d", "0dba7643", "8caebd7b"],
    ["3115f2c5", "e6220f2d", "5d366961", "44395e6f"],
    ["851b2147", "d2de17a5", "9ca5f829", "36744c2e"],
    ["3554c609", "b3ddb17e", "31267412", "9a867ef7"],
    ["31f3d663", "8f21a303", "82a407df", "1044553b"],
    ["376b9eae", "00d33918", "eb41b9de", "959f8e55"],
    ["97911a79", "d3122439", "534524ff", "21116ffb"],
    ["0c86092f", "1147bed7", "da0a3c17", "91a22f31"],
    ["c344bc7b", "f867e9a9", "1862fb93", "0e2c7cba"],
    ["94414f61", "8243cb1b", "e3b2f479", "36f5555f"],
    ["49ae8ac7", "d4b6b5e7", "f62f4527", "976ded19"],
    ["79f0e6b7", "cbda10eb", "ff537f79", "ebb9f589"],
    ["8ddc91b1", "61da9005", "9f8cde45", "1922ff1b"],
    ["dca460e1", "785b5d39", "05db62a7", "990513c1"],
    ["6fed57af", "87e4ef16", "ba993324", "d3c415a2"],
    ["90cf518c", "8f1a48da", "2969e118", "64c41344"],
    ["d61c978d", "d0e47d2d", "54af09d4", "3df69ad9"],
    ["c7878396", "74125818", "6891b5a8", "8d628ba6"],
    ["42109949", "eac4de35", "1dee3dc7", "ed531d91"],
    ["8397407b", "bea91c23", "9e52ac15", "5c077055"],
    ["c1ceeb8d", "086f7339", "c50b668f", "d417f127"],
    ["1cdba3d3", "4770ad09", "fdf540db", "45a71c71"],
    ["c83bfde3", "7d534d7f", "d248ec99", "9183241f"],
    ["7cc04f97", "a0c4b56f", "8a8619d5", "bc3cf4f9"],
    ["384c7ea7", "551f853f", "cd5d62a5", "ee2df1af"],
    ["76d351e3", "f6964fe1", "22cc2113", "f1e4358f"],
    ["4a3e4511", "9110e025", "9f488d61", "fb7fae0b"],
    ["4877ecd4", "98a46c98", "1a35f01f", "eaf72954"],
    ["399c5bf9", "8ee80166", "1812b7f6", "fa652e88"],
    ["765d4d8e", "88f10bd2", "a5c385f5", "6a796084"],
    ["349793cf", "6f8ed275", "34cf0521", "b9a19ad3"],
    ["105590a3", "58c3616d", "d5f72b8b", "fb62b5ae"],
    ["bac1f0dd", "bdd2f74e", "4a8163c8", "cbc8fe20"],
    ["9df6e77a", "a150ae16", "bb3941a6", "7c345a45"],
    ["6c66bc61", "7436cf6f", "9980239f", "48ce16a3"],
    ["605ee49f", "fe665d45", "fabcfa49", "9def72c3"],
    ["9723ce67", "49239af5", "e0919467", "62093e9d"],
    ["6dc6cfbd", "496d2575", "be8bf677", "fc4a2845"],
    ["ed723779", "a9a20615", "c5230c73", "9d85e513"],
    ["9ffdaad5", "0669b4e5", "13bffe7f", "7dba6085"],
];

describe("createQrCode", () => {
    it("makes a known numeric code", () => {
        expect(draw("01234567")).toEqual([
            "#######..#.##.#######",
            "#.....#..####.#.....#",
            "#.###.#.#.....#.###.#",
            "#.###.#.##....#.###.#",
            "#.###.#.#.###.#.###.#",
            "#.....#.#...#.#.....#",
            "#######.#.#.#.#######",
            "........#..##........",
            "#.#####..#..#.#####..",
            "...#.#.##.#.#..#.##..",
            "..#...##.#.#.#..#####",
            "....#....#.....####..",
            "...######..#.#..#....",
            "........#.#####..##..",
            "#######..##.#.##.....",
            "#.....#.#.#####...#.#",
            "#.###.#.#...#..#.##..",
            "#.###.#.##..#..#.....",
            "#.###.#.#.##.#..#.#..",
            "#.....#........##.##.",
            "#######.####.#..#.#..",
        ]);
    });

    it("makes a known alphanumeric code", () => {
        expect(draw("HELLO WORLD", "quartile")).toEqual([
            "#######.##....#######",
            "#.....#.#..#..#.....#",
            "#.###.#.#..##.#.###.#",
            "#.###.#.#.....#.###.#",
            "#.###.#.#.#...#.###.#",
            "#.....#...#...#.....#",
            "#######.#.#.#.#######",
            "........#............",
            ".##.#.##....#.#.#####",
            ".#......####....#...#",
            "..##.###.##...#.##...",
            ".##.##.#..##.#.#.###.",
            "#...#.#.#.###.###.#.#",
            "........##.#..#...#.#",
            "#######.#.#....#.##..",
            "#.....#..#.##.##.#...",
            "#.###.#.#.#...#######",
            "#.###.#..#.#.#.#...#.",
            "#.###.#.#..#.###.#..#",
            "#.....#.#.####...#.##",
            "#######....#.###....#",
        ]);
    });

    it("makes every version and level exactly", () => {
        for (let version = 1; version <= 40; version += 1) {
            const actual = levels.map((errorCorrection) => {
                const code = createQrCode({
                    text: "qr-code",
                    errorCorrection,
                    minimumVersion: version,
                })!;

                expect(code.version).toBe(version);
                expect(code.size).toBe(version * 4 + 17);
                expect(code.errorCorrection).toBe(errorCorrection);
                expect(code.modules).toHaveLength(code.size);

                return digest(toRows(code.modules).join("\n"));
            });

            expect(actual, `version ${version}`).toEqual(digests[version - 1]);
        }
    }, 60_000);

    it("writes its level, mask and version with valid check bits", () => {
        for (let version = 1; version <= 40; version += 1) {
            for (const errorCorrection of levels) {
                const { modules, size } = createQrCode({
                    text: "https://example.com",
                    errorCorrection,
                    minimumVersion: version,
                })!;
                const format = readFormat(modules);

                expect(format.remainder).toBe(0);
                expect(format.copy).toBe(format.bits);
                expect(format.level).toBe(levelBits[errorCorrection]);
                if (size < 45) continue;
                expect(readVersion(modules)).toBe((size - 17) / 4);
            }
        }
    }, 60_000);

    it.each([
        ["digits", "7", [7089, 5596, 3993, 3057]],
        ["capitals", "A", [4296, 3391, 2420, 1852]],
        ["bytes", "a", [2953, 2331, 1663, 1273]],
    ] as const)(
        "holds as many %s as the standard says",
        (_kind, character, capacities) => {
            for (const [index, errorCorrection] of levels.entries()) {
                const capacity = capacities[index]!;
                const fits = createQrCode({
                    text: character.repeat(capacity),
                    errorCorrection,
                });
                const tooLong = createQrCode({
                    text: character.repeat(capacity + 1),
                    errorCorrection,
                });

                expect(fits?.version).toBe(40);
                expect(tooLong).toBeUndefined();
            }
        },
    );

    it("picks the smallest version that holds the text", () => {
        expect(createQrCode("1".repeat(34))?.version).toBe(1);
        expect(createQrCode("1".repeat(35))?.version).toBe(2);
        expect(createQrCode("A".repeat(20))?.version).toBe(1);
        expect(createQrCode("A".repeat(21))?.version).toBe(2);
        expect(createQrCode("a".repeat(14))?.version).toBe(1);
        expect(createQrCode("a".repeat(15))?.version).toBe(2);
    });

    it("counts the length of other text in UTF-8 bytes", () => {
        // 4 bytes each, so 3 fit the 14 bytes of version 1 and 4 do not.
        expect(createQrCode("😀".repeat(3))?.version).toBe(1);
        expect(createQrCode("😀".repeat(4))?.version).toBe(2);
        expect(createQrCode("é".repeat(1477))).toBeUndefined();
    });

    it("writes half of a surrogate pair as U+FFFD", () => {
        expect(createQrCode("a\uD800")).toEqual(createQrCode("a\uFFFD"));
    });

    it("uses level medium and version 1 for a bare text", () => {
        expect(createQrCode("hi")).toEqual(
            createQrCode({
                text: "hi",
                errorCorrection: "medium",
                minimumVersion: 1,
            }),
        );
    });

    it("makes a code for empty text", () => {
        expect(createQrCode("")?.version).toBe(1);
    });

    it("gives undefined for a huge text", () => {
        expect(createQrCode("1".repeat(1_000_000))).toBeUndefined();
    });

    it("leaves a larger version than the minimum when the text needs it", () => {
        const code = createQrCode({
            text: "a".repeat(100),
            minimumVersion: 2,
        });

        expect(code?.version).toBe(6);
    });

    it.each([0, 41, 1.5, Number.NaN, -1])(
        "throws for a minimumVersion of %s",
        (minimumVersion) => {
            expect(() => createQrCode({ text: "a", minimumVersion })).toThrow(
                new RangeError(
                    `createQrCode: minimumVersion must be a whole number from 1 to 40, received ${minimumVersion}`,
                ),
            );
        },
    );

    it.each(["M", "H", "", "toString", null])(
        "throws for an errorCorrection of %j",
        (value) => {
            const errorCorrection = value as QrCodeErrorCorrectionType;
            expect(() => createQrCode({ text: "a", errorCorrection })).toThrow(
                new RangeError(
                    `createQrCode: errorCorrection must be "low", "medium", "quartile" or "high", received ${JSON.stringify(value)}`,
                ),
            );
        },
    );
});

/** The modules of a text as lines of `#` and `.`. */
function draw(
    text: string,
    errorCorrection: QrCodeErrorCorrectionType = "medium",
): string[] {
    return toRows(createQrCode({ text, errorCorrection })!.modules);
}

/** Writes each row as `#` for dark and `.` for light. */
function toRows(modules: boolean[][]): string[] {
    return modules.map((row) =>
        row.map((isDark) => (isDark ? "#" : ".")).join(""),
    );
}

/** The 32 bit FNV-1a hash of a text, as hex. */
function digest(text: string): string {
    let hash = 0x811c9dc5;
    for (const character of text) {
        hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193) >>> 0;
    }

    return hash.toString(16).padStart(8, "0");
}

/** Reads both copies of the 15 format bits and checks their BCH code. */
function readFormat(modules: boolean[][]): {
    bits: number;
    copy: number;
    level: number;
    remainder: number;
} {
    const size = modules.length;
    const bit = (row: number, column: number): number =>
        modules[row]![column] ? 1 : 0;
    let bits = 0;
    let copy = 0;
    for (let index = 0; index < 15; index += 1) {
        const row = index < 6 ? index : index < 8 ? index + 1 : 8;
        const column = index < 8 ? 8 : index === 8 ? 7 : 14 - index;
        bits |= bit(row, column) << index;
        copy |=
            (index < 8
                ? bit(8, size - 1 - index)
                : bit(size - 15 + index, 8)) << index;
    }
    const value = bits ^ 0x5412;

    return {
        bits,
        copy,
        level: value >>> 13,
        remainder: divide(value, 0x537),
    };
}

/** Reads the version of a code of version 7 or above, from both blocks. */
function readVersion(modules: boolean[][]): number | undefined {
    const size = modules.length;
    let upper = 0;
    let lower = 0;
    for (let index = 0; index < 18; index += 1) {
        const near = Math.floor(index / 3);
        const far = size - 11 + (index % 3);
        if (modules[near]![far]) upper |= 1 << index;
        if (modules[far]![near]) lower |= 1 << index;
    }
    if (upper !== lower || divide(upper, 0x1f25) !== 0) return undefined;

    return upper >>> 12;
}

/** The remainder of a polynomial over GF(2). */
function divide(value: number, divisor: number): number {
    let remainder = value;
    while (Math.clz32(remainder) <= Math.clz32(divisor)) {
        remainder ^= divisor << (Math.clz32(divisor) - Math.clz32(remainder));
    }

    return remainder;
}
