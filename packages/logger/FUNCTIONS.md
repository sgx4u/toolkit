# Function reference

Every function `@sgx4u/logger` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                    | What it does                                                                                                              |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| [`LOG_LEVELS`](./src/constants/log-levels.constant.ts)      | The names of the levels, from the least to the most serious.                                                              |
| [`createLogger`](./src/create-logger/create-logger.ts)      | Makes a logger that writes one line for each event, as JSON or as text, with its values as fields and its secrets hidden. |
| [`formatLogJson`](./src/format-log-json/format-log-json.ts) | Writes a log entry as one line of JSON, which log services read.                                                          |
| [`formatLogText`](./src/format-log-text/format-log-text.ts) | Writes a log entry as text for a person, such as in a terminal while you develop.                                         |
