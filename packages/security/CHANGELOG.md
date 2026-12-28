# @sgx4u/security

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release. The package ships ESM and CommonJS with types and needs Node 22.12 or newer.
    - Hashing, signing and encryption: hashes and HMAC, one-time passwords, signed values and tokens, webhook signatures, AES-GCM encryption with a key or a password, and PBKDF2 password hashes, all on Web Crypto.
    - JSON Web Tokens: verify one, sign one, find the key at an issuer's address, and read one without trusting it.
    - Password strength: check a password against a policy, list what the policy misses, look it up among common passwords, and estimate how many guesses it takes.
    - Roles and permissions: describe what each role may do, with inherited roles, patterns, conditions on the record and denials, and ask whether a user may do something.
    - Personal data and secrets: mask an email address, a phone number, a card number or any text, replace personal data and secrets with placeholders and put them back, for a whole text, a stream or an object, also values the app already knows, remove API keys, tokens and URL passwords before a text or a URL is logged or sent, and anonymize an IP address.
