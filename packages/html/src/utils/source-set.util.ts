/** One address inside an attribute value, and where its item ends. */
export type SourceItemType = { url: string; start: number; end: number };

/**
 * The candidates of a `srcset`, split as the HTML standard says: a comma ends
 * one only after its descriptors or at the end of its address, so the commas
 * inside a `data:` address or a CDN path stay.
 *
 * @example
 * readSourceSet("a.png 1x, b.png 2x").map(({ url }) => url) // ["a.png", "b.png"]
 */
export function readSourceSet(value: string): SourceItemType[] {
    const gap = /[\t\n\f\r ,]*/y;
    const address = /[^\t\n\f\r ]*/y;
    const descriptors = /(?:[^,(]+|\([^)]*\)?)*,?/y;
    const items: SourceItemType[] = [];
    let index = 0;
    for (;;) {
        gap.lastIndex = index;
        gap.exec(value);
        const start = gap.lastIndex;
        if (start === value.length) return items;

        address.lastIndex = start;
        let url = address.exec(value)![0];
        index = address.lastIndex;
        if (url.endsWith(",")) {
            let length = url.length;
            while (url.charAt(length - 1) === ",") length -= 1;
            url = url.slice(0, length);
        } else {
            descriptors.lastIndex = index;
            descriptors.exec(value);
            index = descriptors.lastIndex;
        }

        items.push({ url, start, end: index });
    }
}
