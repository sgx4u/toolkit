import { confusablesData } from "../data/confusables.data.js";
import { limitMarkRuns } from "../utils/normalize.util.js";

let prototypes: Map<string, string> | undefined;

/**
 * Returns the UTS #39 skeleton of a text, the form to compare look-alikes by.
 *
 * Two texts that look alike have the same skeleton. Default-ignorable
 * characters, such as the zero width space, are dropped, and every character is
 * swapped for the one it is taken for, so the Cyrillic `а` becomes the Latin
 * `a`. Plain ASCII changes too: `m` becomes `rn`, and `1` and `I` become `l`.
 * Compare skeletons; never show or store one in place of the text. Case is
 * kept. A run of more than 30 combining marks is cut at 30. The data is Unicode
 * 18.0.0.
 *
 * @example
 * toConfusableSkeleton("p\u0430ypal"); // "paypal"
 * toConfusableSkeleton("m1"); // "rnl"
 * @see {@link areConfusable}
 */
export function toConfusableSkeleton(text: string): string {
    const readable = limitMarkRuns(
        text.replace(/\p{Default_Ignorable_Code_Point}/gu, ""),
    ).normalize("NFD");

    const table = readPrototypes();
    let skeleton = "";
    for (const character of readable) {
        skeleton += table.get(character) ?? character;
    }

    // Some characters that are not marks have marks as their prototype.
    return limitMarkRuns(skeleton).normalize("NFD");
}

/** Reads the data into a map from a character to its prototype, once. */
function readPrototypes(): Map<string, string> {
    if (prototypes !== undefined) return prototypes;

    prototypes = new Map();
    for (const entry of confusablesData.split(";")) {
        const [target, sources] = entry.split(":") as [string, string];
        const prototype = String.fromCodePoint(
            ...target.split(" ").map((code) => Number.parseInt(code, 36)),
        );
        let codePoint = 0;
        for (const step of sources.split(" ")) {
            codePoint += Number.parseInt(step, 36);
            prototypes.set(String.fromCodePoint(codePoint), prototype);
        }
    }

    return prototypes;
}
