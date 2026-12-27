# Function reference

Every function `@sgx4u/qr-code` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                               | What it does                                                                                        |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| [`createBarcode`](./src/create-barcode/create-barcode.ts)              | Makes a barcode for a text or a number, as one row of dark and light modules.                       |
| [`createQrCode`](./src/create-qr-code/create-qr-code.ts)               | Makes a QR code for a text, as a grid of dark and light modules.                                    |
| [`formatBarcodeSvg`](./src/format-barcode-svg/format-barcode-svg.ts)   | Makes a barcode for a text or a number, as the text of an SVG picture.                              |
| [`formatQrCodeSvg`](./src/format-qr-code-svg/format-qr-code-svg.ts)    | Makes a QR code for a text, as the text of an SVG picture.                                          |
| [`formatQrCodeText`](./src/format-qr-code-text/format-qr-code-text.ts) | Makes a QR code for a text, as lines of block characters for a terminal.                            |
| [`formatWifiQrText`](./src/format-wifi-qr-text/format-wifi-qr-text.ts) | Writes the `WIFI:` text of a network, which a phone camera reads from a QR code and offers to join. |
