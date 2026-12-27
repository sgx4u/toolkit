/**
 * GST state codes that `parseGstin` accepts.
 *
 * Checked 2026-11-30 against the e-invoice master codes
 * (https://einvoice1.gst.gov.in/Others/MasterCodes) and the e-way bill state
 * list (https://docs.ewaybillgst.gov.in/apidocs/state-code.html). Code 28 is
 * on neither list. Code 25 is only on the e-invoice list, under its name
 * before the merger into code 26; both map to the merged name. The lists
 * disagree on 96 and 99 for other countries, so neither is accepted. `isTaxId`
 * of `@sgx4u/validate` accepts the same codes.
 */
export const gstinStateNameByCode: Readonly<Record<string, string>> = {
    "01": "Jammu and Kashmir",
    "02": "Himachal Pradesh",
    "03": "Punjab",
    "04": "Chandigarh",
    "05": "Uttarakhand",
    "06": "Haryana",
    "07": "Delhi",
    "08": "Rajasthan",
    "09": "Uttar Pradesh",
    "10": "Bihar",
    "11": "Sikkim",
    "12": "Arunachal Pradesh",
    "13": "Nagaland",
    "14": "Manipur",
    "15": "Mizoram",
    "16": "Tripura",
    "17": "Meghalaya",
    "18": "Assam",
    "19": "West Bengal",
    "20": "Jharkhand",
    "21": "Odisha",
    "22": "Chhattisgarh",
    "23": "Madhya Pradesh",
    "24": "Gujarat",
    "25": "Dadra and Nagar Haveli and Daman and Diu",
    "26": "Dadra and Nagar Haveli and Daman and Diu",
    "27": "Maharashtra",
    "29": "Karnataka",
    "30": "Goa",
    "31": "Lakshadweep",
    "32": "Kerala",
    "33": "Tamil Nadu",
    "34": "Puducherry",
    "35": "Andaman and Nicobar",
    "36": "Telangana",
    "37": "Andhra Pradesh",
    "38": "Ladakh",
    "97": "Other Territory",
};
