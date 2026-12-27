/**
 * Reports whether `digits` satisfies ISO 7064 Mod 11,10.
 *
 * The walk starts from 5. Every character must be an ASCII digit. A valid
 * number leaves 1.
 *
 * @example
 * passesMod1110("36574261809") // true
 */
export function passesMod1110(digits: string): boolean {
    let check = 5;
    for (let index = 0; index < digits.length; index += 1) {
        const digit = digits.charCodeAt(index) - 48;
        const doubled = ((check === 0 ? 10 : check) * 2) % 11;
        check = (doubled + digit) % 10;
    }

    return check === 1;
}
