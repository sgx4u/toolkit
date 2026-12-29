/**
 * Checks the light modules around a code.
 *
 * @throws {RangeError} When `margin` is not a whole number from 0 to 100.
 */
export function assertMargin(functionName: string, margin: number): void {
    if (Number.isInteger(margin) && margin >= 0 && margin <= 100) return;

    throw new RangeError(
        `${functionName}: margin must be a whole number from 0 to 100, received ${margin}`,
    );
}

/** What the SVG picture of a code is made of. */
type CodePictureType = {
    width: number;
    height: number;
    /** The dark modules, as the `d` of one path. */
    path: string;
    color: string;
    backgroundColor: string;
    title: string | undefined;
    /** Markup that is drawn after the modules, in the color of the code. */
    caption?: (fill: string) => string;
};

/** Writes the SVG of a code, with every text of the caller escaped. */
export function writeCodeSvg({
    width,
    height,
    path,
    color,
    backgroundColor,
    title,
    caption,
}: CodePictureType): string {
    const isNamed = title !== undefined && title.trim() !== "";
    const name = isNamed ? `<title>${escapeXml(title)}</title>` : "";
    const role = isNamed ? ' role="img"' : "";
    // A blank fill is drawn black, which would hide the code.
    const moduleFill = escapeXml(color.trim() || "#000000");
    const backgroundFill = backgroundColor.trim() || "#ffffff";
    const background =
        backgroundFill === "transparent"
            ? ""
            : `<rect width="${width}" height="${height}" fill="${escapeXml(backgroundFill)}"/>`;

    return (
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges"${role}>` +
        `${name}${background}` +
        `<path fill="${moduleFill}" d="${path}"/>${caption?.(moduleFill) ?? ""}</svg>`
    );
}

/** Writes the runs of dark modules of one row as rectangles of a path. */
export function toRowPath({
    modules,
    left,
    top,
    height,
}: {
    modules: boolean[];
    left: number;
    top: number;
    height: number;
}): string {
    let path = "";
    let start = 0;
    for (let column = 0; column <= modules.length; column += 1) {
        if (modules[column]) continue;
        const width = column - start;
        if (width > 0) {
            path += `M${start + left} ${top}h${width}v${height}h-${width}z`;
        }

        start = column + 1;
    }

    return path;
}

/**
 * Drops the characters XML 1.0 cannot hold and escapes the rest, for text and
 * for a quoted attribute.
 */
export function escapeXml(text: string): string {
    const forbidden =
        // eslint-disable-next-line no-control-regex -- These are the characters to drop.
        /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|\p{Surrogate}/gu;

    return text
        .replace(forbidden, "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}
