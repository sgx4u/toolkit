import { isIpInRange, isPublicIp } from "@sgx4u/validate";

/**
 * Azure's platform endpoint, `168.63.129.16`, which is a public address by
 * number but answers inside a virtual network, with every IPv6 form that
 * carries it.
 */
const platformRanges = [
    "168.63.129.16/32",
    "::ffff:168.63.129.16/128",
    "::168.63.129.16/128",
    "64:ff9b::168.63.129.16/128",
    "2002:a83f:8110::/48",
];

/** Whether an IP address may be connected to. */
export function isPublicAddress(address: string): boolean {
    return (
        isPublicIp(address) &&
        !isIpInRange({ text: address, range: platformRanges })
    );
}
