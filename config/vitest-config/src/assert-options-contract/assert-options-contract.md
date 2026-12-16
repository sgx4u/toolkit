# `assertOptionsContract`

Asserts that each function rejects options that are not an object.

## Import

```ts
import { assertOptionsContract } from "@sgx4u/vitest-config";
```

## Signature

```ts
function assertOptionsContract(
    entries: readonly OptionsContractEntryType[],
): Promise<void>;

type OptionsContractEntryType = {
    name: string;
    parameter: string;
    call: (options: never) => unknown;
};
```

## Parameters

### `entries`

- **Type:** `readonly OptionsContractEntryType[]`
- **Required:** yes
- **Meaning:** The functions to check. `name` and `parameter` are the two names in the error message. `call` is the function, or a wrapper when the options are not its first argument.

## Examples

```ts
it("rejects options that are not an object", async () => {
    await assertOptionsContract([
        { name: "formatBoolean", parameter: "input", call: formatBoolean },
        { name: "createBoolean", parameter: "config", call: createBoolean },
    ]);
});
```

## Edge cases

Each function is called with four arrays, `null`, two strings, three numbers, `true` and a function. It must throw a `TypeError`, or return a promise that rejects with one, with this exact text:

```text
formatBoolean: expected "input" to be an object, but received an array of length 0.
```

The promise rejects on the first function that accepts a value or words its error differently, and the message says which. An empty list rejects with `RangeError`. Missing options are not checked, because some functions allow them.
