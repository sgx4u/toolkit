# Function reference

Every function `@sgx4u/file` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                                   | What it does                                                                                        |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| [`FileLockError`](./src/file-lock-error/file-lock-error.ts)                | The error of `withFileLock` when the lock could not be had or was lost.                             |
| [`detectFileType`](./src/detect-file-type/detect-file-type.ts)             | Tells what a file is from its content, not from its name.                                           |
| [`findFiles`](./src/find-files/find-files.ts)                              | Lists the files below a folder that match a glob.                                                   |
| [`findUp`](./src/find-up/find-up.ts)                                       | Finds the nearest file or folder with a name, in a folder or above it.                              |
| [`fitDimensions`](./src/fit-dimensions/fit-dimensions.ts)                  | Works out the size of a picture resized to fit a box, keeping its shape.                            |
| [`getImageDimensions`](./src/get-image-dimensions/get-image-dimensions.ts) | Reads the width and height of a picture without decoding it.                                        |
| [`matchesFileAccept`](./src/matches-file-accept/matches-file-accept.ts)    | Tells whether a file fits an `accept` list, as a file input reads it.                               |
| [`resizeImage`](./src/resize-image/resize-image.ts)                        | Makes a picture smaller in the browser, such as a photo before its upload.                          |
| [`resolveInside`](./src/resolve-inside/resolve-inside.ts)                  | Turns an untrusted relative path into a path that cannot leave its folder, symbolic links included. |
| [`splitFileName`](./src/split-file-name/split-file-name.ts)                | Splits a file name before its last extension.                                                       |
| [`withFileLock`](./src/with-file-lock/with-file-lock.ts)                   | Runs work while holding a lock on a file, which one holder has at a time, also across processes.    |
| [`writeFileAtomic`](./src/write-file-atomic/write-file-atomic.ts)          | Writes a file so that a reader sees the old content or the new, never a part.                       |
