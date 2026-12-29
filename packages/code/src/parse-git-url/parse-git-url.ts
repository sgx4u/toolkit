import type { GitUrlType } from "./parse-git-url.type.js";

/** The protocol each accepted URL scheme stands for. */
const protocols = new Map<string, GitUrlType["protocol"]>([
    ["https:", "https"],
    ["http:", "http"],
    ["ssh:", "ssh"],
    ["git:", "git"],
    ["git+https:", "https"],
    ["git+http:", "http"],
    ["git+ssh:", "ssh"],
]);

/** The port that each protocol leaves out, as `new URL` writes it. */
const defaultPorts: Partial<Record<GitUrlType["protocol"], string>> = {
    https: "443",
    http: "80",
};

/**
 * Reads the URL of a remote git repository into its host, owner and name.
 *
 * It reads `https`, `http`, `ssh` and `git` URLs, the same with `git+` in front
 * of `https`, `http` or `ssh`, and the scp form `git@host:owner/name.git`, also
 * as npm writes it, `git+ssh://git@host:owner/name.git`. Spaces around the
 * text, a `/` at the end and `.git` are dropped, and so are the query and the
 * `#` part of a URL with a scheme. The scp form has neither: git reads a `?` or
 * a `#` there as part of the path.
 * A path is kept as the URL encodes it, so a space in a URL is `%20`.
 *
 * A password is never returned. A URL with a scheme is read as `new URL` reads
 * it, so a `/` in a password has to be written `%2F`. A token written as the
 * user name, as in `https://token@host/owner/name`, is returned as `user`. The
 * scp form needs a user name or a `.` in the host, so a Windows path such as
 * `C:\code` and a package.json value such as `github:owner/name` or
 * `workspace:*` are not read as a host. With no user name, text with an `@` in
 * the first part of its path is `undefined` too. A local path, a `file` URL,
 * another scheme and a URL with no host or no path give `undefined`. So does a
 * host or a user that starts with `-`, which `ssh` could read as an option, and
 * a host of only dots, such as `..`.
 *
 * So that `name` and `path` do not lead out of the folder you join them to,
 * also on Windows, these give `undefined` too:
 *
 * - a part of the path that holds `\`, `:` or a control character
 * - a part that ends in a `.` or a space, such as `.` and `..`
 * - a name that is `.git`, in either case, as in `git@host:a/.git.git`
 *
 * Other names Windows refuses for a folder, such as `nul` or one with `*`, `?`
 * or `|`, are returned as written. A URL with a scheme has most `.` and `..`
 * parts resolved first, as `new URL` does. Nothing throws.
 *
 * @returns The parts, or `undefined` when the text is not such a URL.
 * @decision The scp form keeps a `#` in its path, because git reads it as part of the path.
 * @example
 * parseGitUrl("git@github.com:sgx4u/toolkit.git")
 * // { protocol: "ssh", host: "github.com", port: undefined, user: "git", owner: "sgx4u", name: "toolkit", path: "sgx4u/toolkit" }
 * parseGitUrl("https://gitlab.com/group/subgroup/app")?.owner // "group/subgroup"
 * parseGitUrl("../toolkit") // undefined
 * @see {@link createGitWebLink} Returns the web address of the repository or of a file in it.
 * @see {@link parseGitWebLink} Reads a web address of a file, a commit or a pull request.
 */
export function parseGitUrl(url: string): GitUrlType | undefined {
    const text = url.trim();

    if (!text.includes("://")) return readScpUrl(text);
    // npm writes `git+ssh://` in front of the scp form. Digits are a port.
    const isNpmForm =
        /^git\+ssh:\/\/[^\s/:@\\]+@(?:\[[^\]]*\]|[^\s/:@\\[\]]+):(?!\d*(?:[/?#]|$))/iu.test(
            text,
        );

    return isNpmForm
        ? readScpUrl(
              text.slice(text.indexOf("://") + 3).replace(/[?#].*/su, ""),
          )
        : readSchemeUrl(text);
}

/** The parts of the scp form, `user@host:path`. */
function readScpUrl(text: string): GitUrlType | undefined {
    const match =
        /^(?:([^\s/:@\\]+)@)?(\[[\dA-Fa-f:.]+\]|[^\s/:@\\[\]]+):([^\s\\][^\\]*)$/u.exec(
            text,
        );
    if (match === null) return undefined;
    const [, user, host = "", path = ""] = match;
    // Without a user, an `@` in the first part is most likely a password.
    const [first = ""] = path.split("/", 1);
    if (user === undefined && (!host.includes(".") || first.includes("@"))) {
        return undefined;
    }

    return buildGitUrl({
        protocol: "ssh",
        host,
        port: undefined,
        user,
        path,
    });
}

/** The parts of a URL that starts with a scheme. */
function readSchemeUrl(text: string): GitUrlType | undefined {
    // `new URL` skips extra slashes and would read the path as the host.
    const afterScheme = text.charAt(text.indexOf("://") + 3);
    if (afterScheme === "/" || afterScheme === "\\") return undefined;
    let url: URL;
    try {
        url = new URL(text);
    } catch {
        return undefined;
    }

    const protocol = protocols.get(url.protocol);
    if (protocol === undefined) return undefined;

    return buildGitUrl({
        protocol,
        host: url.hostname,
        port:
            url.port === "" || url.port === defaultPorts[protocol]
                ? undefined
                : Number(url.port),
        user: url.username === "" ? undefined : url.username,
        path: url.pathname,
    });
}

/** The result for the parts of a URL, when it has a host and a path. */
function buildGitUrl({
    protocol,
    host,
    port,
    user,
    path,
}: Omit<GitUrlType, "owner" | "name">): GitUrlType | undefined {
    const parts = path.split("/").filter((part) => part !== "");
    const last = parts.pop();
    const hostName = readHost(host);
    if (!hostName || last === undefined) return undefined;
    // A host of only dots is a folder step, not a name.
    if (/^\.+$/u.test(hostName)) return undefined;
    // `ssh` reads an argument that starts with `-` as an option.
    if (hostName.startsWith("-") || user?.startsWith("-")) return undefined;
    const name = last.endsWith(".git") ? last.slice(0, -4) : last;
    // `owner/repository/.git` names the folder before `.git`.
    const repository = name === "" ? parts.pop() : name;
    if (repository === undefined) return undefined;
    const folders = [...parts, repository];
    // Windows reads `\` and `:` as a path, and drops a `.` or space at the end.
    const isUnsafe = folders.some((part) => /[\\:\p{Cc}]|[. ]$/u.test(part));
    if (isUnsafe || repository.toLowerCase() === ".git") return undefined;

    return {
        protocol,
        host: hostName,
        port,
        user,
        owner: parts.length === 0 ? undefined : parts.join("/"),
        name: repository,
        path: folders.join("/"),
    };
}

/**
 * The host in lower case, with a name outside ASCII in its `xn--` form, or
 * `undefined` when it is not a host name.
 */
function readHost(host: string): string | undefined {
    // `new URL` writes this form for `http`, and `%` codes for `ssh`.
    if (!/[^ -~]|%/u.test(host)) return host.toLowerCase();
    try {
        return new URL(`http://${host}`).hostname;
    } catch {
        return undefined;
    }
}
