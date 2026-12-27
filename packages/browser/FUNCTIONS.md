# Function reference

Every function `@sgx4u/browser` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                                   | What it does                                                                        |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [`formatShortcut`](./src/format-shortcut/format-shortcut.ts)               | Writes a shortcut as the computer of the reader shows it, such as `⌘K` or `Ctrl+K`. |
| [`listenForShortcuts`](./src/listen-for-shortcuts/listen-for-shortcuts.ts) | Runs a function for each keyboard shortcut, until the returned function is called.  |
| [`matchesShortcut`](./src/matches-shortcut/matches-shortcut.ts)            | Tells whether a pressed key is a shortcut, for a handler you already have.          |
| [`parseShortcut`](./src/parse-shortcut/parse-shortcut.ts)                  | Reads the text of a keyboard shortcut into its presses.                             |
| [`saveFile`](./src/save-file/save-file.ts)                                 | Saves data the page has made as a file on the computer of the user.                 |
