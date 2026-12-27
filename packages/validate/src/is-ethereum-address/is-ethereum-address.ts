/**
 * Reports whether text has the shape of an Ethereum address.
 *
 * The form is `0x` followed by 40 hexadecimal digits, in either letter
 * case or mixed. Empty text and any other shape give `false`. Nothing
 * throws and no input is mutated.
 *
 * @decision Only the shape is checked, not the mixed-case checksum of EIP-55.
 * @example
 * isEthereumAddress("0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed") // true
 * isEthereumAddress("0x5aaeb6053f3e94c9b9a09f33669435e7ef1beaed") // true
 * isEthereumAddress("5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed") // false
 * @see {@link isBitcoinAddress} Checks a Bitcoin mainnet address.
 * @see {@link isHexadecimal} Checks hexadecimal digits of any length.
 */
export function isEthereumAddress(text: string): boolean {
    return /^0x[\dA-Fa-f]{40}$/.test(text);
}
