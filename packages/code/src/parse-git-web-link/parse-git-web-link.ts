import {
    knownHosts,
    pullRequestFolders,
    rawDiffSuffix,
} from "../constants/known-hosts.js";
import { createGitWebLink } from "../create-git-web-link/create-git-web-link.js";
import type {
    GitWebProviderType,
    GitWebTargetType,
} from "../create-git-web-link/create-git-web-link.type.js";
import type {
    GitWebLinkType,
    ParseGitWebLinkArgumentsType,
} from "./parse-git-web-link.type.js";

/** The host that serves the raw files of github.com. */
const rawHost = "raw.githubusercontent.com";

/** First parts of an address that are pages of the site, not an owner. */
const sitePages: Record<GitWebProviderType, ReadonlySet<string>> = {
    github: /* @__PURE__ */ new Set(
        /* @__PURE__ */ (
            "about account advisories apps codespaces collections contact " +
            "customer-stories edu education enterprise enterprises events " +
            "explore features git-guides github-copilot join login logos " +
            "marketplace mcp mobile new newsroom nonprofit notifications " +
            "open-source organizations orgs partners password_reset " +
            "premium-support pricing readme resources search security " +
            "sessions settings signup site solutions sponsors stars team " +
            "topics trending trust-center users why-github"
        ).split(" "),
    ),
    // The names GitLab reserves for a top-level group.
    gitlab: /* @__PURE__ */ new Set(
        /* @__PURE__ */ (
            "- .well-known admin api assets dashboard explore files groups " +
            "health_check help import jwt login oauth profile projects " +
            "public s search snippets unsubscribes uploads users v2"
        ).split(" "),
    ),
    bitbucket: /* @__PURE__ */ new Set([
        "account",
        "dashboard",
        "product",
        "repo",
        "site",
    ]),
};

/** Parts that GitLab does not allow as the name of a project. */
const gitlabSourceViews = new Set(["blame", "blob", "edit", "raw", "tree"]);

/**
 * Parts that open a page in an address without `/-/`, and that a group or a
 * project may also be named.
 */
const gitlabOtherViews = new Set([
    "commit",
    "commits",
    "compare",
    "issues",
    "merge_requests",
]);

/**
 * Reads the web address of a repository, or of a file, a folder, a commit, a
 * comparison, a pull request or an issue in it, on GitHub, GitLab or
 * Bitbucket Cloud.
 *
 * It is the inverse of {@link createGitWebLink}. GitHub, GitLab and Bitbucket
 * Cloud are known by their host; pass `provider` for a server of your own,
 * installed at the root of its host. The address starts with `https://` or
 * `http://`. Parts are URL-decoded once, and the query is ignored. The names of
 * the site's own pages, such as `settings` or `security` on GitHub, apply to a
 * server of your own too: an address whose first part is one gives `undefined`,
 * also when it is an owner there.
 *
 * - A file is a `blob`, `blame`, `edit` or `raw` page, an `annotate` page on
 *   Bitbucket, or an address on `raw.githubusercontent.com`. The result does
 *   not say which of these pages it was. Lines are read from the `#` part,
 *   without columns, with the smaller one first.
 * - A folder is a `tree` page. Bitbucket has `src` pages for both: one is a
 *   folder when it names no path or ends in `/`, and otherwise a file.
 * - A comparison is written `from...to`, or as Bitbucket writes it. A side
 *   that names a fork, such as `user:branch`, is returned as written.
 * - A pull request or a merge request stays one on its sub-pages, such as
 *   `/pull/12/files`, and so does an issue. A GitLab work item is an issue.
 * - `refs/heads/` and `refs/tags/` are dropped from a GitHub file or folder.
 * - A GitLab address without `/-/` is read when it names a `tree`, `blob`,
 *   `blame`, `edit` or `raw` page, or no page. One with a `commit`, `commits`,
 *   `compare`, `issues` or `merge_requests` part after the second part, and
 *   more after it, could be a page or a subgroup, so it gives `undefined`.
 *
 * A branch or a tag may hold a `/`, and the address does not show where it
 * ends. Without `references` the first part is the reference, so
 * `/tree/feature/login/src` gives the reference `feature` and the path
 * `login/src`.
 *
 * It gives `undefined` for text that is not such an address, for a host it does
 * not know without `provider`, for a repository without an owner, for a page
 * that is none of the above, such as `/settings/tokens` or `/actions`, for the
 * raw `.patch` or `.diff` form of a GitHub or GitLab commit or comparison, and
 * for a part that decodes to hold `\`, a control character or, outside a
 * Bitbucket branch name, a `/`. Nothing is looked up, and nothing throws.
 *
 * @returns The repository and what is open in it, or `undefined`.
 * @example
 * parseGitWebLink({ url: "https://github.com/sgx4u/toolkit/blob/main/src/index.ts#L3-L9" })
 * // {
 * //     url: "https://github.com/sgx4u/toolkit",
 * //     provider: "github",
 * //     target: { kind: "file", reference: "main", path: "src/index.ts", startLine: 3, endLine: 9 },
 * // }
 * parseGitWebLink({
 *     url: "https://gitlab.com/group/sub/app/-/tree/feature/login/src",
 *     references: ["main", "feature/login"],
 * })?.target
 * // { kind: "folder", reference: "feature/login", path: "src" }
 * parseGitWebLink({ url: "https://github.com/settings/tokens" }) // undefined
 * @see {@link createGitWebLink} Writes such an address.
 * @see {@link parseGitUrl} Reads the URL git uses.
 */
export function parseGitWebLink({
    url,
    provider: givenProvider,
    references = [],
}: ParseGitWebLinkArgumentsType): GitWebLinkType | undefined {
    const address = readAddress(url);
    if (address === undefined) return undefined;
    const isRaw = address.hostname === rawHost;
    const known = knownHosts.get(isRaw ? "github.com" : address.hostname);
    const provider = isRaw ? "github" : (givenProvider ?? known?.provider);
    if (provider === undefined) return undefined;

    const parts = address.pathname.split("/").filter((part) => part !== "");
    const length = countRepositoryParts(provider, parts);
    if (length === undefined) return undefined;
    const repository = parts.slice(0, length);
    const page = parts.slice(length).map(decodePart);
    const hasSlash = [...repository.map(decodePart), ...page].some(
        (part, index) =>
            part.includes("/") && (provider !== "bitbucket" || index < length),
    );
    if (hasSlash) return undefined;

    const origin = `${address.protocol}//${known?.host ?? address.host}`;
    const root = createGitWebLink({
        url: `${origin}/${repository.join("/")}`,
        provider,
    });
    if (root === undefined) return undefined;
    if (page.length === 0) {
        return isRaw ? undefined : { url: root, provider, target: undefined };
    }

    const target = readTarget({
        provider,
        page: isRaw ? ["raw", ...page] : page,
        references,
        hash: address.hash,
        isFolderAddress: address.pathname.endsWith("/"),
    });

    return target && { url: root, provider, target };
}

/** The parsed address, when it is an `https` or `http` one. */
function readAddress(text: string): URL | undefined {
    try {
        const url = new URL(text.trim());

        return url.protocol === "https:" || url.protocol === "http:"
            ? url
            : undefined;
    } catch {
        return undefined;
    }
}

/**
 * How many parts of the path name the repository, or `undefined` when the
 * address is not one of a repository.
 */
function countRepositoryParts(
    provider: GitWebProviderType,
    parts: string[],
): number | undefined {
    const [first] = parts;
    if (first === undefined || parts.length < 2) return undefined;
    if (sitePages[provider].has(first.toLowerCase())) return undefined;
    if (provider !== "gitlab") return 2;

    const dash = parts.indexOf("-");
    if (dash !== -1) return dash;
    const source = parts.findIndex(
        (part, index) => index >= 2 && gitlabSourceViews.has(part),
    );
    if (source !== -1) return source;
    const isAmbiguous = parts
        .slice(2, -1)
        .some((part) => gitlabOtherViews.has(part));

    return isAmbiguous ? undefined : parts.length;
}

/** Decodes a part of a path, and keeps one with a bad `%` as written. */
function decodePart(part: string): string {
    try {
        return decodeURIComponent(part);
    } catch {
        return part;
    }
}

/** What the decoded parts after the repository open. */
function readTarget({
    provider,
    page,
    references,
    hash,
    isFolderAddress,
}: {
    provider: GitWebProviderType;
    page: string[];
    references: readonly string[];
    hash: string;
    isFolderAddress: boolean;
}): GitWebTargetType | undefined {
    // GitLab writes `-` between the repository and the page.
    const [view = "", ...rest] = page[0] === "-" ? page.slice(1) : page;
    const isBitbucket = provider === "bitbucket";

    if (view === pullRequestFolders[provider]) {
        return readNumbered("pullRequest", rest);
    }
    if (view === "issues" || (view === "work_items" && provider === "gitlab")) {
        return readNumbered("issue", rest);
    }
    if (view === (isBitbucket ? "commits" : "commit")) {
        const [commit = ""] = rest;

        return rest.length === 1 &&
            isReference(commit) &&
            (isBitbucket || !rawDiffSuffix.test(commit))
            ? { kind: "commit", commit }
            : undefined;
    }
    if (isBitbucket && view === "branches" && rest[0] === "compare") {
        // The newer side is first, with a line break between.
        const [to, from, ...others] = rest.slice(1).join("/").split("\r");

        return others.length === 0 ? readComparison(from, to) : undefined;
    }
    if (!isBitbucket && view === "compare") {
        const [from, to, ...others] = rest.join("/").split("...");

        return others.length === 0 && !rawDiffSuffix.test(to ?? "")
            ? readComparison(from, to)
            : undefined;
    }

    const kind = readSourceKind(provider, view, rest, isFolderAddress);
    if (kind === undefined) return undefined;
    const isQualified =
        provider === "github" &&
        rest[0] === "refs" &&
        (rest[1] === "heads" || rest[1] === "tags");
    const parts = isQualified ? rest.slice(2) : rest;
    const length = countReferenceParts(parts, references);
    const reference = parts.slice(0, length).join("/");
    const pathParts = parts.slice(length);
    const path = pathParts.join("/");
    const isPath = pathParts.every((part) => !/[\\/\p{Cc}]/u.test(part));
    if (!isReference(reference) || !isPath) return undefined;
    // A `src` page of Bitbucket that names no path is the root folder.
    if (kind === "folder" || (view === "src" && path === "")) {
        return { kind: "folder", reference, ...(path !== "" && { path }) };
    }

    return path === ""
        ? undefined
        : { kind: "file", reference, path, ...readLines(provider, hash) };
}

/** A pull request or an issue, from the parts that follow its folder. */
function readNumbered(
    kind: "pullRequest" | "issue",
    [text = ""]: string[],
): GitWebTargetType | undefined {
    const number = Number(text);

    return /^[1-9]\d*$/.test(text) && Number.isSafeInteger(number)
        ? { kind, number }
        : undefined;
}

/** Reports whether a decoded name can stand for a branch, a tag or a commit. */
function isReference(name: string): boolean {
    return (
        name !== "" &&
        !/[\\\p{Cc}]/u.test(name) &&
        !name.split("/").includes("..")
    );
}

/** A comparison, when both sides are there. */
function readComparison(from = "", to = ""): GitWebTargetType | undefined {
    return isReference(from) && isReference(to)
        ? { kind: "compare", from, to }
        : undefined;
}

/** Whether a page shows a file or a folder, or `undefined` for other pages. */
function readSourceKind(
    provider: GitWebProviderType,
    view: string,
    rest: string[],
    isFolderAddress: boolean,
): "file" | "folder" | undefined {
    if (view === "raw") return "file";
    if (provider === "bitbucket") {
        if (view === "annotate") return "file";
        if (view !== "src" || rest.length === 0) return undefined;

        return isFolderAddress ? "folder" : "file";
    }
    if (view === "tree") return "folder";

    return ["blob", "blame", "edit"].includes(view) ? "file" : undefined;
}

/** How many of the parts make the branch or the tag. */
function countReferenceParts(
    parts: string[],
    references: readonly string[],
): number {
    const text = parts.join("/");
    // The number of parts that end at each length of `text`.
    const counts = new Map<number, number>();
    let end = -1;
    for (const [index, part] of parts.entries()) {
        end += part.length + 1;
        counts.set(end, index + 1);
    }

    let length = 1;
    for (const reference of references) {
        const count = counts.get(reference.length);
        if (
            count !== undefined &&
            count > length &&
            text.startsWith(reference)
        ) {
            length = count;
        }
    }

    return length;
}

/** The lines the `#` part of an address marks. */
function readLines(
    provider: GitWebProviderType,
    hash: string,
): { startLine?: number; endLine?: number } {
    const match = (
        provider === "bitbucket"
            ? /^#lines-(\d+)(?::(\d+))?$/
            : /^#L(\d+)(?:C\d+)?(?:-L?(\d+)(?:C\d+)?)?$/
    ).exec(hash);
    if (match === null) return {};
    const first = Number(match[1]);
    const second = Number(match[2] ?? match[1]);
    const startLine = Math.min(first, second);
    const endLine = Math.max(first, second);
    if (startLine < 1 || !Number.isSafeInteger(endLine)) return {};

    return startLine === endLine ? { startLine } : { startLine, endLine };
}
