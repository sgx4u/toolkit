import { countBytes, toFilename } from "@sgx4u/string";
import { readTextArguments } from "../utils/arguments.util.js";
import type {
    FileNamePlatformType,
    IsFileNameArgumentsType,
} from "./is-file-name.type.js";

/**
 * Reports whether text can be one file name.
 *
 * The call takes the text itself or one arguments object. `platform` is
 * `"windows"`, `"macos"` or `"linux"`; without it, the name must work on all
 * three. The name is not empty, not `.` or `..`, and holds no `/`, NUL or
 * invisible direction character: U+061C, U+200E, U+200F, U+202A through U+202E
 * and U+2066 through U+2069 can make `gpj.exe` look like `exe.jpg`. No system
 * refuses those, but a name that reads as another name is unsafe to show.
 * Windows also refuses `<>:"\\|?*`, control characters, a trailing space or
 * dot, and the device names `CON`, `PRN`, `AUX`, `NUL`, `COM1` through `COM9`,
 * `LPT1` through `LPT9` and their superscript-digit forms, also with an
 * extension and spaces before it. It refuses `CONIN$` and `CONOUT$` as well,
 * which Windows opens as the console instead of a file. macOS also refuses `:`.
 * The length is at most 255 UTF-16 code units on Windows and macOS and 255
 * UTF-8 bytes on Linux. Empty text and any other shape give `false`. A slug is
 * a different kind of name: use {@link isSlug}. Nothing throws and no input is
 * mutated.
 *
 * @example
 * isFileName("report.txt") // true
 * isFileName("CON") // false
 * isFileName({ text: "a:b", platform: "linux" }) // true
 * isFileName({ text: "a:b", platform: "macos" }) // false
 * @see {@link isSafeRelativePath} Checks a relative path of file names.
 */
export function isFileName(input: string | IsFileNameArgumentsType): boolean {
    const { text, platform } =
        readTextArguments<IsFileNameArgumentsType>(input);
    if (platform === undefined) {
        return (
            matchesPlatform(text, "windows") &&
            matchesPlatform(text, "macos") &&
            matchesPlatform(text, "linux")
        );
    }
    if (
        platform === "windows" ||
        platform === "macos" ||
        platform === "linux"
    ) {
        return matchesPlatform(text, platform);
    }

    return false;
}

/** Whether `text` is one file name on `platform`. */
function matchesPlatform(
    text: string,
    platform: FileNamePlatformType,
): boolean {
    if (text.length === 0 || text === "." || text === "..") return false;
    if (/[/\0]|\p{Bidi_Control}/u.test(text)) return false;
    if (platform === "windows") return isWindowsFileName(text);
    if (platform === "macos") return isMacosFileName(text);

    return countBytes(text) <= 255;
}

/** Windows file-name rules, after the shared checks. */
function isWindowsFileName(text: string): boolean {
    if (text.length > 255) return false;
    if (text.endsWith(" ") || text.endsWith(".")) return false;
    if (/[<>:"/\\|?*\p{Cc}]/u.test(text)) return false;

    return !isReservedDeviceName(text);
}

/** macOS file-name rules, after the shared checks. */
function isMacosFileName(text: string): boolean {
    if (text.length > 255) return false;

    return !text.includes(":");
}

/** Whether Windows reserves the stem of `text`. */
function isReservedDeviceName(text: string): boolean {
    const stem = text.split(".", 1)[0]!;
    // Windows also reads "CON .txt" as the device.
    const name = stem.replace(/ +$/, "");

    // `toFilename` marks the device names, and only those, with a `_`.
    return name !== "" && toFilename(name) === `${name}_`;
}
