/** The values collected for one name. */
type LeafType<Value> = { values: Value[]; isList: boolean };

/** The names collected so far. A map has no prototype to reach. */
export type NameTreeType<Value> = Map<
    string,
    LeafType<Value> | NameTreeType<Value>
>;

/** What the values become: one, a list, or an object of them. */
type NameTreeValueType<Value> =
    Value | NameTreeValueType<Value>[] | NameTreeObjectType<Value>;

/** An object of the values under one name. */
type NameTreeObjectType<Value> = {
    [name: string]: NameTreeValueType<Value>;
};

/** How the names of a query string or a form are read. */
type NameSettingsType = {
    arrayFormat: string;
    nested: "bracket" | undefined;
    maximumDepth: number;
};

/** Adds the values of one name, or gives `false` when the name is too deep. */
export function addToNameTree<Value>({
    tree,
    name,
    values,
    settings,
}: {
    tree: NameTreeType<Value>;
    name: string;
    values: Value[];
    settings: NameSettingsType;
}): boolean {
    const { path, isList } = readName({ name, settings });

    // Deeper names would overflow the stack when the object is built.
    if (path.length - 1 > Math.min(settings.maximumDepth, 1000)) return false;
    const isUnsafe = path.some(
        (key) =>
            key === "__proto__" ||
            (path.length > 1 && (key === "constructor" || key === "prototype")),
    );
    if (!isUnsafe) {
        addValues({
            tree,
            path,
            values,
            isList: isList || values.length > 1,
        });
    }

    return true;
}

/** Splits a name into its keys and tells whether it ends in `[]`. */
function readName({
    name,
    settings,
}: {
    name: string;
    settings: NameSettingsType;
}): { path: string[]; isList: boolean } {
    const whole = { path: [name], isList: false };
    if (settings.nested !== "bracket") {
        return settings.arrayFormat === "bracket" && name.endsWith("[]")
            ? { path: [name.slice(0, -2)], isList: true }
            : whole;
    }

    let position = name.indexOf("[");
    if (position <= 0 || !name.endsWith("]")) return whole;

    const path = [name.slice(0, position)];
    while (position < name.length) {
        const close = name.indexOf("]", position);
        const key = name.slice(position + 1, close);
        if (name[position] !== "[" || key.includes("[")) return whole;
        position = close + 1;
        if (key === "") {
            return position === name.length ? { path, isList: true } : whole;
        }

        path.push(key);
    }

    return { path, isList: false };
}

/** Puts the values under their keys, making the objects on the way. */
function addValues<Value>({
    tree,
    path,
    values,
    isList,
}: {
    tree: NameTreeType<Value>;
    path: string[];
    values: Value[];
    isList: boolean;
}): void {
    let branch = tree;
    for (const key of path.slice(0, -1)) {
        let next = branch.get(key);
        if (!(next instanceof Map)) {
            next = new Map();
            branch.set(key, next);
        }

        branch = next;
    }

    const last = path.at(-1)!;
    const leaf = branch.get(last);
    if (leaf === undefined || leaf instanceof Map) {
        branch.set(last, { values, isList });
        return;
    }

    for (const value of values) leaf.values.push(value);
    leaf.isList = true;
}

/** Turns the tree into a plain object. */
export function buildNameObject<Value>(
    tree: NameTreeType<Value>,
): NameTreeObjectType<Value> {
    return Object.fromEntries(
        [...tree].map(([key, node]) => [key, buildValue(node)]),
    );
}

/** Turns one branch or leaf into its value. */
function buildValue<Value>(
    node: LeafType<Value> | NameTreeType<Value>,
): NameTreeValueType<Value> {
    if (!(node instanceof Map)) {
        return node.isList ? node.values : node.values[0]!;
    }

    const object = buildNameObject(node);
    const isIndexed = [...node.keys()].every(
        (key) => /^(?:0|[1-9]\d*)$/.test(key) && Number(key) < node.size,
    );

    // Index keys of an object are listed in number order.
    return isIndexed ? Object.values(object) : object;
}
