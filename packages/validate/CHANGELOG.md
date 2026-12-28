# @sgx4u/validate

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release. The package ships ESM and CommonJS with types and needs Node 22.12 or newer.
    - Format checks: whether a text is in a format, such as email, URL, UUID, IP address, IBAN, card number, UPI ID, tax number, postal code and others. Where Zod has the format, the check gives the answer the Zod schema gives.
    - Email addresses: names and addresses from a recipient list, the header form of an address, the new part of a reply, the recipients, subject and threading headers of an answer, a subject without its reply and forward marks, whether a program sent the mail, the web inbox of an address, the address someone meant, one form for all spellings of a mailbox, and whether the address is throwaway, free or shared.
    - Phone numbers: check a number against the numbering plan of its country, read its country and line type, write it in a standard form, group it and tell its country while it is typed, find numbers in a text, and list the countries the package knows.
