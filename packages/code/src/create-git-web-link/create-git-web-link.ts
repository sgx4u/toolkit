import {
    knownHosts,
    pullRequestFolders,
    rawDiffSuffix,
} from "../constants/known-hosts.js";
import { parseGitUrl } from "../parse-git-url/parse-git-url.js";
import type {
    CreateGitWebLinkArgumentsType,
    GitWebProviderType,
    GitWebTargetType,
} from "./create-git-web-link.type.js";

/** The end of the name of a markup file, which a site shows as a page. */
const renderedSuffix =
    /\.(?:md|mdx|markdown|mdown|mdwn|mkd|mkdn|mkdown|rst|rest|adoc|asciidoc|textile|org|rdoc|pod|creole|mediawiki|wiki)$/i;

/**
 * Returns the web address of a repository, or of a file, a folder, a commit,
 * a comparison, a pull request or an issue in it, from the URL git uses.
 *
 * It takes every URL {@link parseGitUrl} reads, such as the `origin` of a clone
 * or the `repository` of a package.json. GitHub, GitLab and Bitbucket Cloud are
 * known by their host; pass `provider` for a server of your own. The link uses
 * `https`, and it keeps the port of an `https` or `http` URL and the `http` of
 * such a URL. Every part is URL-encoded, so a `#` in a file name is safe. A
 * link to lines of a file the site shows as a page, such as Markdown,
 * reStructuredText or AsciiDoc, opens its source, because the page has no
 * lines. A file also has a `view`: `"raw"` for its content alone, without
 * lines, and `"edit"` for the provider's editor, which keeps the mark of the
 * lines in the address whether or not it shows it. A pull request is a merge
 * request on GitLab. The address of a folder on Bitbucket ends in `/`, which
 * tells it from a file.
 *
 * It gives `undefined` for a URL that is not one, for a host it does not know
 * without `provider`, for a repository without an owner, for an empty
 * `reference` or commit, for an empty `path` of a file, for a path that holds
 * `.` or `..`, for a `reference`, a commit or a side of a comparison with a
 * part that is `.` or `..`, for a commit or a `to` on GitHub or GitLab that
 * ends in `.patch` or `.diff`, which would open the raw patch, for a line that
 * is not a whole number from 1, an end before the start or an end without a
 * start, and for a `number` of a pull request or an issue that is not a whole
 * number from 1. Nothing is looked up, so the target may not exist.
 *
 * @returns The address, or `undefined`.
 * @example
 * createGitWebLink({ url: "git@github.com:sgx4u/toolkit.git" })
 * // "https://github.com/sgx4u/toolkit"
 * createGitWebLink({
 *     url: "git@github.com:sgx4u/toolkit.git",
 *     target: { kind: "file", reference: "main", path: "src/index.ts", startLine: 3, endLine: 9 },
 * })
 * // "https://github.com/sgx4u/toolkit/blob/main/src/index.ts#L3-L9"
 * createGitWebLink({
 *     url: "git@github.com:sgx4u/toolkit.git",
 *     target: { kind: "file", reference: "main", path: "README.md", view: "raw" },
 * })
 * // "https://github.com/sgx4u/toolkit/raw/main/README.md"
 * createGitWebLink({
 *     url: "https://gitlab.com/group/app.git",
 *     target: { kind: "compare", from: "v1.0.0", to: "v1.1.0" },
 * })
 * // "https://gitlab.com/group/app/-/compare/v1.0.0...v1.1.0"
 * createGitWebLink({
 *     url: "git@github.com:sgx4u/toolkit.git",
 *     target: { kind: "pullRequest", number: 12 },
 * })
 * // "https://github.com/sgx4u/toolkit/pull/12"
 * @see {@link parseGitUrl} Reads the parts of the URL.
 * @see {@link parseGitWebLink} Reads such an address back.
 */
export function createGitWebLink({
    url,
    provider: givenProvider,
    target,
}: CreateGitWebLinkArgumentsType): string | undefined {
    const parts = parseGitUrl(url);
    if (parts?.owner === undefined) return undefined;
    const known = knownHosts.get(parts.host);
    const provider = givenProvider ?? known?.provider;
    if (provider === undefined) return undefined;

    const isWebUrl = parts.protocol === "https" || parts.protocol === "http";
    const scheme = parts.protocol === "http" ? "http" : "https";
    const port = isWebUrl && parts.port !== undefined ? `:${parts.port}` : "";
    const path = parts.path.split("/").map(encodeWrittenPart).join("/");
    const root = `${scheme}://${known?.host ?? parts.host}${port}/${path}`;
    if (target === undefined) return root;

    const suffix = writeTarget(provider, target);

    return suffix === undefined ? undefined : `${root}/${suffix}`;
}

/** Encodes a part of a path that a URL may have encoded already. */
function encodeWrittenPart(part: string): string {
    try {
        return encodePart(decodeURIComponent(part));
    } catch {
        return encodePart(part);
    }
}

/** URL-encodes text. Half of a surrogate pair becomes U+FFFD. */
function encodePart(text: string): string {
    return encodeURIComponent(text.replace(/\p{Cs}/gu, "\uFFFD"));
}

/** What follows the address of the repository. */
function writeTarget(
    provider: GitWebProviderType,
    target: GitWebTargetType,
): string | undefined {
    const prefix = provider === "gitlab" ? "-/" : "";
    if (target.kind === "pullRequest" || target.kind === "issue") {
        const { number } = target;
        if (!Number.isSafeInteger(number) || number < 1) return undefined;
        const folder =
            target.kind === "issue" ? "issues" : pullRequestFolders[provider];

        return `${prefix}${folder}/${number}`;
    }

    if (target.kind === "commit") {
        const commit = writeReference(provider, target.commit);
        const folder = provider === "bitbucket" ? "commits" : "commit";

        return commit === "" || isRawDiff(provider, target.commit)
            ? undefined
            : `${prefix}${folder}/${commit}`;
    }

    if (target.kind === "compare") {
        const from = writeReference(provider, target.from);
        const to = writeReference(provider, target.to);
        if (from === "" || to === "" || isRawDiff(provider, target.to)) {
            return undefined;
        }

        // Bitbucket takes the newer side first, with a line break between.
        return provider === "bitbucket"
            ? `branches/compare/${to}%0D${from}`
            : `${prefix}compare/${from}...${to}`;
    }

    const reference = writeReference(provider, target.reference);
    const path = writePath(target.path ?? "");
    if (reference === "" || path === undefined) return undefined;
    if (target.kind === "folder") {
        const folder = provider === "bitbucket" ? "src" : `${prefix}tree`;
        const end = provider === "bitbucket" && path !== "" ? "/" : "";

        return `${[folder, reference, path].filter(Boolean).join("/")}${end}`;
    }

    if (path === "") return undefined;
    if (target.view === "raw") {
        return `${prefix}raw/${reference}/${path}`;
    }

    const lines = writeLines(provider, target);
    if (lines === undefined) return undefined;
    if (target.view === "edit") {
        return provider === "bitbucket"
            ? `src/${reference}/${path}?mode=edit${lines}`
            : `${prefix}edit/${reference}/${path}${lines}`;
    }

    const folder = provider === "bitbucket" ? "src" : `${prefix}blob`;
    const isRendered = provider !== "bitbucket" && renderedSuffix.test(path);
    const query = isRendered && lines !== "" ? "?plain=1" : "";

    return `${folder}/${reference}/${path}${query}${lines}`;
}

/**
 * Encodes a branch, a tag or a commit, and gives `""` for one with a part that
 * is `.` or `..`, which a browser resolves to another page. Bitbucket reads the
 * first part of a path as the whole name, so its `/` is encoded as well.
 */
function writeReference(
    provider: GitWebProviderType,
    reference: string,
): string {
    const parts = reference.split("/");
    if (parts.includes(".") || parts.includes("..")) return "";
    const encoded = encodePart(reference);

    return provider === "bitbucket" ? encoded : encoded.replaceAll("%2F", "/");
}

/** Reports whether an address that ends in `name` opens a raw patch. */
function isRawDiff(provider: GitWebProviderType, name: string): boolean {
    return provider !== "bitbucket" && rawDiffSuffix.test(name);
}

/** Encodes a path from the root of the repository. */
function writePath(path: string): string | undefined {
    const parts = path
        .replace(/^\.?\/+/, "")
        .split("/")
        .filter((part) => part !== "");
    if (parts.includes("..") || parts.includes(".")) return undefined;

    return parts.map(encodePart).join("/");
}

/** The part of the address that marks lines, or `""` without them. */
function writeLines(
    provider: GitWebProviderType,
    {
        startLine,
        endLine = startLine,
    }: { startLine?: number; endLine?: number },
): string | undefined {
    if (startLine === undefined) return endLine === undefined ? "" : undefined;
    if (
        !Number.isSafeInteger(startLine) ||
        !Number.isSafeInteger(endLine) ||
        startLine < 1 ||
        (endLine as number) < startLine
    ) {
        return undefined;
    }

    const isRange = endLine !== startLine;
    if (provider === "bitbucket") {
        return `#lines-${startLine}${isRange ? `:${endLine}` : ""}`;
    }

    const end = provider === "gitlab" ? endLine : `L${endLine}`;

    return `#L${startLine}${isRange ? `-${end}` : ""}`;
}
