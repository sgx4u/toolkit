/** Data a function reads: text, taken as UTF-8, or raw bytes. */
export type CryptoDataType = string | Uint8Array | ArrayBuffer;

/** A SHA-2 hash algorithm. */
export type HashAlgorithmType = "SHA-256" | "SHA-384" | "SHA-512";

/** The text form of a digest or a signature. */
export type DigestEncodingType = "hex" | "base64" | "base64url";

/** The HMAC algorithm of a one-time code. */
export type OneTimePasswordAlgorithmType = "SHA-1" | "SHA-256" | "SHA-512";

/** What encrypts: a key, or a password a person types. Exactly one of them. */
export type EncryptionSecretType =
    | {
          /**
           * A 32-byte key as URL-safe or standard Base64, such as
           * `generateEncryptionKey` returns. A password is not a key: pass it
           * as `password`.
           */
          key: string;
          password?: never;
          iterations?: never;
      }
    | {
          /**
           * A password of at most 4096 characters, normalised to Unicode NFC.
           * Check its length and strength before; an empty password is taken
           * like any other.
           */
          password: string;
          key?: never;
          /**
           * The PBKDF2-SHA-256 iteration count of a password, a whole number
           * from 1000 to 10000000. It is stored in the result. Lower it only
           * for a runtime that refuses the default, or in tests.
           *
           * @defaultValue 600000
           */
          iterations?: number;
      };

/** What decrypts: a key, or a password. Exactly one of them. */
export type DecryptionSecretType =
    | {
          /** The key that encrypts now, as 32 bytes of Base64. */
          key: string;
          /**
           * Earlier keys that older data is encrypted with, tried after `key`.
           *
           * @defaultValue []
           */
          oldKeys?: readonly string[];
          password?: never;
      }
    | {
          /**
           * The password the data was encrypted with. It may come from anyone:
           * one that is not text, or has more than 4096 characters, is wrong.
           * One that is `undefined` counts as not given.
           */
          password: string;
          key?: never;
          oldKeys?: never;
      };
