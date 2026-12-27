/** Public entry. Re-exports only. */
export { detectFileType } from "./detect-file-type/detect-file-type.js";
export type { DetectedFileType } from "./detect-file-type/detect-file-type.type.js";
export { fitDimensions } from "./fit-dimensions/fit-dimensions.js";
export type {
    FitDimensionsArgumentsType,
    FittedDimensionsType,
} from "./fit-dimensions/fit-dimensions.type.js";
export { getImageDimensions } from "./get-image-dimensions/get-image-dimensions.js";
export type { ImageDimensionsType } from "./get-image-dimensions/get-image-dimensions.type.js";
export { matchesFileAccept } from "./matches-file-accept/matches-file-accept.js";
export type { MatchesFileAcceptArgumentsType } from "./matches-file-accept/matches-file-accept.type.js";
export { resizeImage } from "./resize-image/resize-image.js";
export type {
    ResizedImageType,
    ResizeImageArgumentsType,
} from "./resize-image/resize-image.type.js";
export { splitFileName } from "./split-file-name/split-file-name.js";
export type { FileNamePartsType } from "./split-file-name/split-file-name.type.js";
