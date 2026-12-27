import type {
    GitWebProviderType,
    GitWebTargetType,
} from "../create-git-web-link/create-git-web-link.type.js";

/** Arguments for `parseGitWebLink`. */
export type ParseGitWebLinkArgumentsType = {
    /** An `https` or `http` address, such as one copied from the browser. */
    url: string;
    /**
     * What runs on the host. By default it is read from github.com,
     * gitlab.com and bitbucket.org, with or without `www.`.
     */
    provider?: GitWebProviderType;
    /**
     * Branches and tags of the repository that the caller knows. An address
     * does not show where a name with a `/` ends, so the longest of these
     * that starts the rest of the address is the reference. When none does,
     * the reference is the first part.
     *
     * @defaultValue []
     */
    references?: readonly string[];
};

/** What a web address of a repository opens. */
export type GitWebLinkType = {
    /**
     * The address of the repository page, which {@link parseGitUrl} and
     * {@link createGitWebLink} take. It holds no user name or password.
     */
    url: string;
    /** What runs on the host. */
    provider: GitWebProviderType;
    /**
     * What is open, or `undefined` for the repository page itself. A file has
     * no `view`, also when the address is its raw or edit page.
     */
    target: GitWebTargetType | undefined;
};
