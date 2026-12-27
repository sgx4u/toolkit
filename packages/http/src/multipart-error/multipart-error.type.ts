import type { MultipartLimitsType } from "../read-multipart/read-multipart.type.js";

/** What a {@link MultipartError} says about the body. */
export type MultipartErrorDetailsType =
    | {
          /** The body crosses one of the limits. */
          reason: "too-large";
          /** The limit that was crossed. */
          limit: keyof MultipartLimitsType;
          /** The value of that limit. */
          maximum: number;
          /**
           * The name of the field or file being read, when it is known. It is
           * text from the sender.
           */
          name?: string;
      }
    | {
          /**
           * The content type is not `multipart/form-data`, or has no boundary
           * of 1 to 70 characters.
           */
          reason: "content-type";
      }
    | {
          /** The headers of a part cannot be used. */
          reason: "malformed";
      }
    | {
          /** The body is empty or ends before its closing delimiter. */
          reason: "incomplete";
      };
