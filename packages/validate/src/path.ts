/**
 * Public entry for the checks of file names and paths, which loads neither Zod
 * nor the data tables. Re-exports only.
 */
export { isFileName } from "./is-file-name/is-file-name.js";
export type {
    FileNamePlatformType,
    IsFileNameArgumentsType,
} from "./is-file-name/is-file-name.type.js";
export { isSafeRelativePath } from "./is-safe-relative-path/is-safe-relative-path.js";
