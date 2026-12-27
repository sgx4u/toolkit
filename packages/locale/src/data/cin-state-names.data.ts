/**
 * State names by the two letters in places 7 and 8 of a CIN. Some states have
 * more than one code, such as one for each Registrar of Companies or for an
 * earlier spelling. New letters can appear, so the table may not have them all.
 *
 * Read from the CINs of the Ministry of Corporate Affairs' company master data
 * on data.gov.in (data set 4dbe5667-7b6b-41d7-82af-211562424d9a), checked
 * 2026-12-23. That data lists no company under Chhattisgarh: `CT` is from the
 * CIN in the filings of Godawari Power and Ispat Limited on the BSE and NSE
 * stock exchanges, checked the same day.
 */
export const cinStateNameByCode: Readonly<Record<string, string>> = {
    AN: "Andaman and Nicobar",
    AP: "Andhra Pradesh",
    AR: "Arunachal Pradesh",
    AS: "Assam",
    BR: "Bihar",
    CH: "Chandigarh",
    CT: "Chhattisgarh",
    DC: "Delhi",
    DD: "Dadra and Nagar Haveli and Daman and Diu",
    DL: "Delhi",
    DN: "Dadra and Nagar Haveli and Daman and Diu",
    GA: "Goa",
    GJ: "Gujarat",
    HP: "Himachal Pradesh",
    HR: "Haryana",
    JH: "Jharkhand",
    JK: "Jammu and Kashmir",
    KA: "Karnataka",
    KL: "Kerala",
    LD: "Lakshadweep",
    LH: "Ladakh",
    ME: "Maharashtra",
    MH: "Maharashtra",
    ML: "Meghalaya",
    MN: "Manipur",
    MP: "Madhya Pradesh",
    MR: "Maharashtra",
    MZ: "Mizoram",
    NL: "Nagaland",
    OD: "Odisha",
    OR: "Odisha",
    PB: "Punjab",
    PN: "Maharashtra",
    PY: "Puducherry",
    RJ: "Rajasthan",
    SK: "Sikkim",
    TG: "Telangana",
    TN: "Tamil Nadu",
    TR: "Tripura",
    TS: "Telangana",
    TZ: "Tamil Nadu",
    UP: "Uttar Pradesh",
    UR: "Uttarakhand",
    UT: "Uttarakhand",
    UW: "Uttar Pradesh",
    WB: "West Bengal",
    WR: "West Bengal",
};
