/** What a {@link ResponseBodyError} says about the body. */
export type ResponseBodyErrorDetailsType =
    | {
          /** The body holds more bytes than the limit. */
          reason: "too-large";
          /** The limit in decoded bytes. */
          maximumSize: number;
      }
    | {
          /** The body was asked for as JSON and is not JSON. */
          reason: "invalid-json";
          /** The status of the response. */
          status: number;
          /**
           * The first 200 characters of the body, which tell an HTML sign-in
           * page from a broken answer. It can hold private data.
           */
          preview: string;
      };
