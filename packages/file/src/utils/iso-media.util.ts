import { readBigEndian } from "./bytes.util.js";

/** Brands of an ISO media file that hold a HEVC picture. */
const heicBrands = ["heic", "heix", "heim", "heis", "hevc", "hevx"];

/** Brands of an ISO media file that is an MP4 video. */
const mp4Brands = [
    "isom",
    "iso2",
    "iso3",
    "iso4",
    "iso5",
    "iso6",
    "mp41",
    "mp42",
    "mp71",
    "avc1",
    "dash",
    "mmp4",
    "MSNV",
    "XAVC",
    "M4V ",
    "M4VH",
    "M4VP",
    "f4v ",
    "F4V ",
];

/** The type of an ISO media file, by the brands of its first box. */
export function readIsoMediaType(bytes: Uint8Array): string | undefined {
    const size = readBigEndian(bytes, 0, 4);
    if (size < 12 || size > 4096 || size > bytes.length) return undefined;

    const major = readBrand(bytes, 8);
    const compatible: string[] = [];
    for (let offset = 16; offset + 4 <= size; offset += 4) {
        compatible.push(readBrand(bytes, offset));
    }

    if (major === "avif" || major === "avis") return "image/avif";
    if (heicBrands.includes(major)) return "image/heic";
    if (major === "mif1" || major === "msf1") {
        if (compatible.includes("avif") || compatible.includes("avis")) {
            return "image/avif";
        }

        const isHeic = compatible.some((brand) => heicBrands.includes(brand));
        return isHeic ? "image/heic" : "image/heif";
    }
    if (major === "qt  ") return "video/quicktime";
    if (["M4A ", "M4B ", "M4P "].includes(major)) return "audio/mp4";
    if (major.startsWith("3g2")) return "video/3gpp2";
    if (major.startsWith("3g")) return "video/3gpp";
    // Canon raw photos list an MP4 brand as compatible.
    if (major === "crx ") return undefined;

    const isMp4 = [major, ...compatible].some((brand) =>
        mp4Brands.includes(brand),
    );

    return isMp4 ? "video/mp4" : undefined;
}

/** The four characters of a brand. */
function readBrand(bytes: Uint8Array, offset: number): string {
    return String.fromCharCode(...bytes.subarray(offset, offset + 4));
}
