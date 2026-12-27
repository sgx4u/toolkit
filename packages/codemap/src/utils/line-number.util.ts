/** The line an offset of a text is on, counted from 1. */
export function lineNumberAt(text: string, offset: number): number {
    return text.slice(0, offset).split("\n").length;
}
