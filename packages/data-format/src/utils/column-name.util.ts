/** The letters of a column counted from 0, such as `A` or `AB`. */
export function toColumnName(column: number): string {
    let name = "";
    for (let rest = column; rest >= 0; rest = Math.floor(rest / 26) - 1) {
        name = String.fromCharCode(65 + (rest % 26)) + name;
    }

    return name;
}
