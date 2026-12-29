import type { ProgramNameType } from "../data/program-rules.data.js";
import {
    indexOrEnd,
    matchAt,
    pushCharacter,
    pushEmbedded,
    pushFirstMatch,
    pushMatch,
    pushSpan,
} from "./code-cursor.util.js";
import type { CodeCursorType, CodePatternType } from "./code-cursor.util.js";
import { scanCss } from "./scan-css.util.js";
import { scanProgram } from "./scan-program.util.js";

const phpOpenPattern = /<\?(?:php\b|=)?/iy;
const contentPatterns: CodePatternType[] = [
    ["plain", /[^<&]+|<!\[CDATA\[[^]*?(?:\]\]>|$)/y],
    ["constant", /&(?:#\d+|#[xX][\da-fA-F]+|[a-zA-Z][\da-zA-Z]*);/y],
    ["comment", /<!--[^]*?(?:-->|$)/y],
    ["meta", /<[!?][^>]*>?/y],
];
const tagStartPattern = /<\/?(?=[a-zA-Z_])/y;
const tagNamePattern = /[^\s/>]+/y;
const tagSpacePattern = /[\s/]+/y;
const attributePattern = /[^\s=>/<"']+/y;
const spacePattern = /\s+/y;
const equalsPattern = /=\s*/y;
const bareValuePattern = /[^\s>"'<]+/y;

/** Scans PHP: a page with `<?php … ?>` parts, or code without any tag. */
export function scanPhp(cursor: CodeCursorType): void {
    if (cursor.code.includes("<?")) scanMarkup(cursor, true);
    else scanProgram(cursor, "php");
}

/**
 * Scans HTML or XML, with the JavaScript, JSON and CSS of its `<script>` and
 * `<style>` elements. With `hasPhp`, `<? … ?>` is PHP wherever it stands.
 */
export function scanMarkup(cursor: CodeCursorType, hasPhp = false): void {
    const { code } = cursor;
    while (cursor.index < code.length) {
        if (
            (hasPhp && scanPhpPart(cursor)) ||
            pushFirstMatch(cursor, contentPatterns)
        ) {
            continue;
        }

        scanTag(cursor, hasPhp);
    }
}

/** Scans a `<? … ?>` part. Says whether one starts here. */
function scanPhpPart(cursor: CodeCursorType): boolean {
    if (!pushMatch(cursor, "meta", phpOpenPattern)) return false;
    scanProgram(cursor, "php", "?>");
    pushSpan(cursor, "meta", cursor.index + 2);

    return true;
}

/** Scans a tag, and the content of a script or a style. */
function scanTag(cursor: CodeCursorType, hasPhp: boolean): void {
    const { code } = cursor;
    const open = matchAt(code, cursor.index, tagStartPattern);
    if (open === undefined) {
        pushCharacter(cursor);

        return;
    }

    pushSpan(cursor, "plain", cursor.index + open.length);
    const name = matchAt(code, cursor.index, tagNamePattern) ?? "";
    pushSpan(cursor, "tag", cursor.index + name.length);

    const start = cursor.index;
    while (cursor.index < code.length) {
        const { index } = cursor;
        if (code.charAt(index) === ">") {
            pushSpan(cursor, "plain", index + 1);
            if (open === "<" && code.charAt(index - 1) !== "/") {
                scanRawContent(
                    cursor,
                    name.toLowerCase(),
                    code.slice(start, index),
                );
            }

            return;
        }
        if (hasPhp && scanPhpPart(cursor)) continue;
        // The next tag starts before this one was closed.
        if (code.charAt(index) === "<") return;
        if (pushMatch(cursor, "plain", tagSpacePattern)) continue;
        if (pushMatch(cursor, "attribute", attributePattern)) {
            scanAttributeValue(cursor, hasPhp);
        } else pushCharacter(cursor);
    }
}

/** Scans the content of a script or a style up to its closing tag. */
function scanRawContent(
    cursor: CodeCursorType,
    name: string,
    attributes: string,
): void {
    if (name !== "script" && name !== "style") return;
    const closing = new RegExp(`</${name}`, "gi");
    closing.lastIndex = cursor.index;
    const end = closing.exec(cursor.code)?.index ?? cursor.code.length;
    pushEmbedded(cursor, end, (inner) => {
        if (name === "style") scanCss(inner);
        else scanProgram(inner, getScriptLanguage(attributes));
    });
}

/** Scans the `=` and the value after the name of an attribute. */
function scanAttributeValue(cursor: CodeCursorType, hasPhp: boolean): void {
    const { code } = cursor;
    pushMatch(cursor, "plain", spacePattern);
    if (!pushMatch(cursor, "plain", equalsPattern)) return;
    const quote = code.charAt(cursor.index);
    if (quote !== '"' && quote !== "'") {
        pushMatch(cursor, "string", bareValuePattern);

        return;
    }

    let end = indexOrEnd(code, quote, cursor.index + 1) + 1;
    while (hasPhp) {
        const part = code.slice(cursor.index, end).indexOf("<?");
        if (part < 0) break;
        pushSpan(cursor, "string", cursor.index + part);
        scanPhpPart(cursor);
        end = indexOrEnd(code, quote, cursor.index) + 1;
    }

    pushSpan(cursor, "string", end);
}

/** The language of a script, from its `type` or `lang` attribute. */
function getScriptLanguage(attributes: string): ProgramNameType {
    if (/json|importmap/i.test(attributes)) return "json";

    return /lang\s*=\s*["']?ts/i.test(attributes) ? "typescript" : "javascript";
}
