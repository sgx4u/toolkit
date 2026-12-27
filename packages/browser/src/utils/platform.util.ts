/**
 * Whether the page is shown on a Mac, an iPhone or an iPad. Without a page, as
 * on a server, the answer is `false`: the computer there is not the reader's.
 */
export function isApplePage(): boolean {
    return (
        typeof document !== "undefined" &&
        /mac|iphone|ipad|ipod/i.test(navigator.platform)
    );
}
