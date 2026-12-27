# Function reference

Every function `@sgx4u/id` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                                               | What it does                                                                         |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| [`ID_ALPHABETS`](./src/constants/id-alphabets.constant.ts)                             | Named alphabets for ids, such as URL-safe, Base58 and no look-alikes.                |
| [`UUID_NAMESPACES`](./src/constants/uuid-namespaces.constant.ts)                       | The standard namespaces of name-based UUIDs: DNS, URL, OID and X.500.                |
| [`createNanoId`](./src/create-nano-id/create-nano-id.ts)                               | Creates a short random id that is safe in a URL.                                     |
| [`createNumericCode`](./src/create-numeric-code/create-numeric-code.ts)                | Creates a random code of digits, such as the one sent by text message.               |
| [`createObjectId`](./src/create-object-id/create-object-id.ts)                         | Creates a 24-character hexadecimal id in the layout of a MongoDB ObjectId.           |
| [`createPrefixedId`](./src/create-prefixed-id/create-prefixed-id.ts)                   | Creates an id that says what it is for, such as `user_…`.                            |
| [`createReadableCode`](./src/create-readable-code/create-readable-code.ts)             | Creates a code a person can read out and type, such as `7KQ4-M9XT`.                  |
| [`createSnowflakeFactory`](./src/create-snowflake-factory/create-snowflake-factory.ts) | Makes a function that creates 64-bit snowflake ids.                                  |
| [`createToken`](./src/create-token/create-token.ts)                                    | Creates a random token nobody can guess, such as for a password reset link.          |
| [`createUlid`](./src/create-ulid/create-ulid.ts)                                       | Creates a ULID: 26 characters that start with the creation time.                     |
| [`createUlidFactory`](./src/create-ulid-factory/create-ulid-factory.ts)                | Makes a function whose ULIDs always increase.                                        |
| [`createUuidV5`](./src/create-uuid-v5/create-uuid-v5.ts)                               | Creates the version 5 UUID of a name: the same name always gives the same id.        |
| [`createUuidV7`](./src/create-uuid-v7/create-uuid-v7.ts)                               | Creates a version 7 UUID, which starts with its creation time.                       |
| [`createUuidV7Factory`](./src/create-uuid-v7-factory/create-uuid-v7-factory.ts)        | Makes a function whose version 7 UUIDs always increase.                              |
| [`decodeBase62`](./src/decode-base62/decode-base62.ts)                                 | Decodes Base62 text to a number, or to bytes of a given length.                      |
| [`decodeNumericId`](./src/decode-numeric-id/decode-numeric-id.ts)                      | Reads the number back from a text of `encodeNumericId`.                              |
| [`encodeBase62`](./src/encode-base62/encode-base62.ts)                                 | Encodes a number or bytes in Base62: digits, then uppercase, then lowercase letters. |
| [`encodeNumericId`](./src/encode-numeric-id/encode-numeric-id.ts)                      | Writes a database number as a short text whose neighbours look unrelated.            |
| [`expandUuid`](./src/expand-uuid/expand-uuid.ts)                                       | Turns the 22-character form of a UUID back into the UUID.                            |
| [`getObjectIdTimestamp`](./src/get-object-id-timestamp/get-object-id-timestamp.ts)     | Reads the creation time of a MongoDB ObjectId.                                       |
| [`getUlidTimestamp`](./src/get-ulid-timestamp/get-ulid-timestamp.ts)                   | Reads the creation time of a ULID.                                                   |
| [`getUuidTimestamp`](./src/get-uuid-timestamp/get-uuid-timestamp.ts)                   | Reads the creation time of a version 1, 6 or 7 UUID.                                 |
| [`parsePrefixedId`](./src/parse-prefixed-id/parse-prefixed-id.ts)                      | Splits an id such as `user_…` into its prefix and body.                              |
| [`parseReadableCode`](./src/parse-readable-code/parse-readable-code.ts)                | Reads a code a person typed and gives it in its plain form.                          |
| [`parseSnowflake`](./src/parse-snowflake/parse-snowflake.ts)                           | Reads the time, worker and counter of a snowflake id.                                |
| [`shortenUuid`](./src/shorten-uuid/shorten-uuid.ts)                                    | Writes a UUID as 22 Base62 characters, for a shorter address.                        |
