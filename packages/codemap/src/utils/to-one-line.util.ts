/** A note text written over several lines, such as a YAML block, on one. */
export function toOneLine(text: string): string {
    return text
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line !== "")
        .join(" ");
}
