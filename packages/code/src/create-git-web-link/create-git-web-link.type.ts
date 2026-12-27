/** The software a repository is hosted on. */
export type GitWebProviderType = "github" | "gitlab" | "bitbucket";

/** What a link to a repository opens. */
export type GitWebTargetType =
    | ({
          /** One file, as a page, as its raw content or in the editor. */
          kind: "file";
          /** A branch, a tag or a commit. */
          reference: string;
          /** The path from the root of the repository, with `/`. */
          path: string;
      } & (
          | {
                /**
                 * `"edit"` opens the provider's editor, which needs a branch
                 * as `reference`. By default the page that shows the file.
                 */
                view?: "edit";
                /** The first line to mark, counted from 1. */
                startLine?: number;
                /** The last line to mark. By default the first one. */
                endLine?: number;
            }
          | {
                /** `"raw"` opens the content of the file alone. */
                view: "raw";
                startLine?: never;
                endLine?: never;
            }
      ))
    | {
          /** A folder, or the root of the repository. */
          kind: "folder";
          /** A branch, a tag or a commit. */
          reference: string;
          /** The path from the root of the repository. By default the root. */
          path?: string;
      }
    | {
          /** One commit. */
          kind: "commit";
          /** The hash of the commit. */
          commit: string;
      }
    | {
          /** What changed between two branches, tags or commits. */
          kind: "compare";
          /** The older branch, tag or commit. */
          from: string;
          /** The newer branch, tag or commit. */
          to: string;
      }
    | {
          /** A pull request, which GitLab calls a merge request. */
          kind: "pullRequest";
          /** The number in the repository, counted from 1. */
          number: number;
      }
    | {
          /** An issue. */
          kind: "issue";
          /** The number in the repository, counted from 1. */
          number: number;
      };

/** Arguments for `createGitWebLink`. */
export type CreateGitWebLinkArgumentsType = {
    /** The URL git uses, as {@link parseGitUrl} reads it. */
    url: string;
    /**
     * What runs on the host. By default it is read from github.com,
     * gitlab.com and bitbucket.org, with or without `www.`.
     */
    provider?: GitWebProviderType;
    /** What the link opens. By default the page of the repository. */
    target?: GitWebTargetType;
};
