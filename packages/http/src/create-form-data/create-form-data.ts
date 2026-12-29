import type {
    CreateFormDataArgumentsType,
    FormInputValueType,
} from "./create-form-data.type.js";

/** The settings that hold for every name of one call. */
type WriteSettingsType = Omit<CreateFormDataArgumentsType, "values"> & {
    formData: FormData;
};

/**
 * Puts an object into a new `FormData`, to send fields and files together.
 *
 * Numbers and booleans are written as text and a `File` or `Blob` as a file. A
 * `Blob` without a name is sent as `blob`. `null`, `undefined` and an empty
 * list are left out. With `nested`, an object is written as `address[city]`,
 * and a list that holds objects or lists by index, such as `items[0][price]`;
 * a `null` in such a list leaves a gap in the indexes.
 *
 * @throws {@link RangeError} When `values` holds an object, or a list inside a
 * list, and `nested` is not set.
 * @example
 * [...createFormData({ values: { name: "Ada", tag: ["x", "y"], note: null } })] // [["name", "Ada"], ["tag", "x"], ["tag", "y"]]
 * createFormData({ values: { address: { city: "Pune" } }, nested: "bracket" }).get("address[city]") // "Pune"
 * @see {@link parseFormData} Reads a form back into an object.
 * @see {@link formatQueryString} Writes an object as a query string.
 */
export function createFormData({
    values,
    ...options
}: CreateFormDataArgumentsType): FormData {
    const settings: WriteSettingsType = {
        ...options,
        formData: new FormData(),
    };
    for (const [name, value] of Object.entries(values)) {
        addValue({ name, value, settings });
    }

    return settings.formData;
}

/** Adds the entries of one value under its name. */
function addValue({
    name,
    value,
    settings,
}: {
    name: string;
    value: FormInputValueType;
    settings: WriteSettingsType;
}): void {
    if (value === null || value === undefined) return;
    if (value instanceof Blob) {
        settings.formData.append(name, value);
        return;
    }
    if (typeof value !== "object") {
        settings.formData.append(name, String(value));
        return;
    }
    if (Array.isArray(value) && value.every(isPlainValue)) {
        const written = settings.arrayFormat === "bracket" ? `${name}[]` : name;
        for (const item of value) {
            addValue({ name: written, value: item, settings });
        }

        return;
    }
    if (settings.nested !== "bracket") {
        throw new RangeError(
            `createFormData: values must be flat unless nested is set, received a nested value for ${name}`,
        );
    }

    for (const [key, item] of Object.entries(value)) {
        addValue({ name: `${name}[${key}]`, value: item, settings });
    }
}

/** Whether a value is written as one entry. */
function isPlainValue(value: unknown): boolean {
    return value === null || typeof value !== "object" || value instanceof Blob;
}
