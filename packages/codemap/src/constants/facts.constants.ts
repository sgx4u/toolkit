/** The facts file format version, written as `schema` in every facts file. */
export const FACTS_SCHEMA_VERSION = 1;

/** The tool that wrote a facts file, written as `generatedBy`; no version, so upgrades do not rewrite every file. */
export const FACTS_GENERATED_BY = "@sgx4u/codemap";
