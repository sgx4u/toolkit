import type { GitWebProviderType } from "../create-git-web-link/create-git-web-link.type.js";

/**
 * The hosts whose software is known: the host of the web pages, with and
 * without `www.`, the one that takes SSH on port 443, and what they run.
 */
export const knownHosts: ReadonlyMap<
    string,
    { host: string; provider: GitWebProviderType }
> = /* @__PURE__ */ new Map<
    string,
    { host: string; provider: GitWebProviderType }
>(
    /* @__PURE__ */ (
        [
            ["github.com", "ssh.github.com", "github"],
            ["gitlab.com", "altssh.gitlab.com", "gitlab"],
            ["bitbucket.org", "altssh.bitbucket.org", "bitbucket"],
        ] as const
    ).flatMap(([host, sshHost, provider]) => [
        [host, { host, provider }],
        [`www.${host}`, { host, provider }],
        [sshHost, { host, provider }],
    ]),
);

/** The part of an address each provider puts before a pull request. */
export const pullRequestFolders: Record<GitWebProviderType, string> = {
    github: "pull",
    gitlab: "merge_requests",
    bitbucket: "pull-requests",
};

/** An end of an address that GitHub and GitLab read as a raw patch or diff. */
export const rawDiffSuffix: RegExp = /\.(?:patch|diff)$/;
