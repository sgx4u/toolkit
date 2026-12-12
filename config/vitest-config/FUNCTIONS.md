# Function reference

Every export of `@sgx4u/vitest-config`. The package is workspace tooling. It is not published.

| Function                                                                                          | Parameters                                          | Returns          | Description                                                        |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ---------------- | ------------------------------------------------------------------ |
| [`assertOptionsContract`](./src/assert-options-contract/assert-options-contract.md)               | `entries: readonly OptionsContractEntryType[]`      | `Promise<void>`  | Asserts that each function rejects options that are not an object. |
| [`definePackageVitestConfig`](./src/define-package-vitest-config/define-package-vitest-config.md) | `options?: ViteUserConfig` (optional, default `{}`) | `ViteUserConfig` | Returns a Vitest config for package tests run on Node.             |
