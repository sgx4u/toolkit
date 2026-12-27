import { describe, expect, it } from "vitest";
import { parseBytes } from "./parse-bytes.js";

describe("parseBytes", () => {
    it.each([
        ["500B", 500],
        ["1 byte", 1],
        ["2 bytes", 2],
        ["1.34 kB", 1340],
        ["1.5 MB", 1_500_000],
        ["16.15 mb", 16_150_000],
        ["1 KiB", 1024],
        [".5 GiB", 536_870_912],
        [" 3 TB ", 3e12],
        ["1,024 KB", 1_024_000],
        ["1,234,567.5 kB", 1_234_567_500],
        ["1.5G", 1_610_612_736],
        ["10M", 10_485_760],
        ["1k", 1024],
        ["2Gi", 2_147_483_648],
        ["100 megabytes", 100_000_000],
        ["1 Kilobyte", 1000],
        ["1 mebibyte", 1_048_576],
        ["100 Mb", 100_000_000],
        ["1 Gb", 1_000_000_000],
    ])("reads %j", (text, bytes) => {
        expect(parseBytes(text)).toBe(bytes);
    });

    it("counts in 1024 when asked", () => {
        expect(parseBytes({ text: "4GB", binary: true })).toBe(4294967296);
    });

    it.each([
        "",
        "5",
        "MB",
        "-1 kB",
        "1 XB",
        "1,5 MB",
        "1 kbit",
        "512",
        "0,500 KB",
        "1,02 KB",
        "1 i",
        "1 KB/s",
    ])("refuses %j", (text) => {
        expect(parseBytes(text)).toBeUndefined();
    });

    it("has no answer past the number range", () => {
        expect(parseBytes(`${"9".repeat(400)} EB`)).toBeUndefined();
    });

    it("reads a unit word in capitals", () => {
        expect(parseBytes("2 MEBIBYTES")).toBe(2 * 1024 ** 2);
        expect(parseBytes("2 MEGABYTES")).toBe(2e6);
    });
});
