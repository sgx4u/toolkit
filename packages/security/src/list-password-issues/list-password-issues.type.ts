import type { IsStrongPasswordArgumentsType } from "../is-strong-password/is-strong-password.type.js";

/** A password-policy rule `listPasswordIssues` can report. */
export type PasswordIssueType =
    "minimum-length" | "lowercase" | "uppercase" | "number" | "symbol";

/** The same policy `isStrongPassword` takes. */
export type ListPasswordIssuesArgumentsType = IsStrongPasswordArgumentsType;
