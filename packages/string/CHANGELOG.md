# @sgx4u/string

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release. The package ships ESM and CommonJS with types and needs Node 22.12 or newer.
    - Text: 137 functions for case, slicing, search, comparison, wrapping, escaping, slugs, links, terminal colors, SMS parts and text that arrives in chunks, built on `Intl`. By default they count what a reader sees as one character.
    - Hidden characters: 9 functions that find, remove, mark and reveal hidden characters, compare look-alike texts, and name the scripts of a text.
    - Emoji: 9 functions that find, remove, name, list and search emoji, set their skin tone, and turn `:smile:` into 😄 and back.
    - Encodings: 14 functions that write text or bytes as Base64, URL-safe Base64, Base32, hex or Punycode and read them back, and read a text file whose encoding is not known.
