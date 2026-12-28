# @sgx4u/data-format

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release, with 40 functions that read and write the files apps exchange. The package ships ESM and CommonJS with types and needs Node 22.12 or newer.
    - CSV and other text formats: read CSV, `.env`, INI, logfmt, subtitle and vCard text into plain values and write the values back, with CSV streams, header matching and a CSV problem list.
    - XML: `parseXml` reads an XML 1.0 document into a tree, `findXmlElements` finds the elements at a path of names, `getXmlText` reads the text of one, `findXmlError` says where and why a text cannot be read, `createXmlElement` builds a tree from plain values, and `formatXml` writes a tree as XML. No entity declared in a DOCTYPE is expanded or loaded.
    - YAML: `parseYaml` and `parseYamlDocuments` read YAML 1.2 exactly or refuse it with a reason and a line number, and `formatYaml` writes YAML that 1.1 and 1.2 readers read the same.
    - TOML: `parseToml` reads TOML 1.1, and so every TOML 1.0 file, or refuses it with a reason and a line number, and `formatToml` writes TOML that 1.0 and 1.1 readers read the same.
    - Spreadsheets: `readSpreadsheet` reads the worksheets of an `.xlsx` file into rows of typed values or says why it refuses the file, `createSpreadsheet` writes rows or records as an `.xlsx` file, `convertRowsToRecords` turns rows into records by a header row, `createSheetNames` turns any texts into sheet names, `formatCellReference` names a cell from its position, and `parseCellReference` reads that name back.
    - ZIP archives: `createZip` writes a ZIP archive and `readZip` reads one, with limits on what comes out and a reason when it refuses.
