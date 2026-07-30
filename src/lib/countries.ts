/**
 * Country-aware onboarding + KYC configuration.
 * Drives which identity fields, document types and validation rules apply.
 */

export type DocumentOption = {
  value: string;
  label: string;
  /** Loose shape check for the document number. */
  pattern?: string;
  hint?: string;
};

export type CountryConfig = {
  code: string;
  name: string;
  dial: string;
  currency: string;
  /** Label used for the national tax / fiscal identifier. */
  taxLabel: string;
  taxPattern?: string;
  taxRequired: boolean;
  postalLabel: string;
  postalPattern?: string;
  phonePattern: string;
  documents: DocumentOption[];
  /** Corporate registration number label. */
  companyRegLabel: string;
  requiresProofOfAddress: boolean;
};

const PASSPORT: DocumentOption = {
  value: "passport",
  label: "International Passport",
  pattern: "^[A-Z0-9]{6,12}$",
  hint: "6–12 letters/numbers as printed on the data page",
};

export const COUNTRIES: CountryConfig[] = [
  {
    code: "US",
    name: "United States",
    dial: "+1",
    currency: "USD",
    taxLabel: "Social Security Number (SSN)",
    taxPattern: "^\\d{3}-?\\d{2}-?\\d{4}$",
    taxRequired: true,
    postalLabel: "ZIP Code",
    postalPattern: "^\\d{5}(-\\d{4})?$",
    phonePattern: "^\\d{10}$",
    documents: [
      PASSPORT,
      { value: "drivers_license", label: "Driver's License", pattern: "^[A-Z0-9]{5,20}$" },
      { value: "state_id", label: "State ID Card", pattern: "^[A-Z0-9]{5,20}$" },
    ],
    companyRegLabel: "EIN (Employer Identification Number)",
    requiresProofOfAddress: true,
  },
  {
    code: "GB",
    name: "United Kingdom",
    dial: "+44",
    currency: "GBP",
    taxLabel: "National Insurance Number",
    taxPattern: "^[A-Z]{2}\\d{6}[A-D]$",
    taxRequired: true,
    postalLabel: "Postcode",
    postalPattern: "^[A-Z]{1,2}\\d[A-Z\\d]? ?\\d[A-Z]{2}$",
    phonePattern: "^\\d{10,11}$",
    documents: [
      PASSPORT,
      { value: "drivers_license", label: "UK Driving Licence", pattern: "^[A-Z0-9]{16}$" },
      { value: "brp", label: "Biometric Residence Permit" },
    ],
    companyRegLabel: "Companies House Number",
    requiresProofOfAddress: true,
  },
  {
    code: "IN",
    name: "India",
    dial: "+91",
    currency: "INR",
    taxLabel: "PAN Number",
    taxPattern: "^[A-Z]{5}\\d{4}[A-Z]$",
    taxRequired: true,
    postalLabel: "PIN Code",
    postalPattern: "^\\d{6}$",
    phonePattern: "^[6-9]\\d{9}$",
    documents: [
      { value: "aadhaar", label: "Aadhaar Card", pattern: "^\\d{12}$", hint: "12-digit Aadhaar number" },
      PASSPORT,
      { value: "voter_id", label: "Voter ID (EPIC)", pattern: "^[A-Z]{3}\\d{7}$" },
      { value: "drivers_license", label: "Driving Licence" },
    ],
    companyRegLabel: "CIN (Corporate Identity Number)",
    requiresProofOfAddress: true,
  },
  {
    code: "NG",
    name: "Nigeria",
    dial: "+234",
    currency: "NGN",
    taxLabel: "Bank Verification Number (BVN)",
    taxPattern: "^\\d{11}$",
    taxRequired: true,
    postalLabel: "Postal Code",
    phonePattern: "^\\d{10,11}$",
    documents: [
      { value: "nin", label: "National Identity Number (NIN)", pattern: "^\\d{11}$" },
      PASSPORT,
      { value: "drivers_license", label: "Driver's Licence" },
    ],
    companyRegLabel: "CAC Registration Number",
    requiresProofOfAddress: true,
  },
  {
    code: "AE",
    name: "United Arab Emirates",
    dial: "+971",
    currency: "AED",
    taxLabel: "Tax Registration Number (TRN)",
    taxPattern: "^\\d{15}$",
    taxRequired: false,
    postalLabel: "P.O. Box",
    phonePattern: "^\\d{8,9}$",
    documents: [
      { value: "emirates_id", label: "Emirates ID", pattern: "^784-?\\d{4}-?\\d{7}-?\\d$" },
      PASSPORT,
    ],
    companyRegLabel: "Trade Licence Number",
    requiresProofOfAddress: true,
  },
  {
    code: "SG",
    name: "Singapore",
    dial: "+65",
    currency: "SGD",
    taxLabel: "NRIC / FIN",
    taxPattern: "^[STFG]\\d{7}[A-Z]$",
    taxRequired: true,
    postalLabel: "Postal Code",
    postalPattern: "^\\d{6}$",
    phonePattern: "^[689]\\d{7}$",
    documents: [{ value: "nric", label: "NRIC / FIN Card", pattern: "^[STFG]\\d{7}[A-Z]$" }, PASSPORT],
    companyRegLabel: "UEN (Unique Entity Number)",
    requiresProofOfAddress: false,
  },
  {
    code: "DE",
    name: "Germany",
    dial: "+49",
    currency: "EUR",
    taxLabel: "Steuer-ID",
    taxPattern: "^\\d{11}$",
    taxRequired: true,
    postalLabel: "Postleitzahl",
    postalPattern: "^\\d{5}$",
    phonePattern: "^\\d{9,11}$",
    documents: [
      { value: "personalausweis", label: "Personalausweis", pattern: "^[A-Z0-9]{9,10}$" },
      PASSPORT,
    ],
    companyRegLabel: "Handelsregisternummer",
    requiresProofOfAddress: true,
  },
  {
    code: "ZA",
    name: "South Africa",
    dial: "+27",
    currency: "ZAR",
    taxLabel: "SARS Tax Number",
    taxPattern: "^\\d{10}$",
    taxRequired: false,
    postalLabel: "Postal Code",
    postalPattern: "^\\d{4}$",
    phonePattern: "^\\d{9}$",
    documents: [
      { value: "sa_id", label: "South African ID", pattern: "^\\d{13}$" },
      PASSPORT,
    ],
    companyRegLabel: "CIPC Registration Number",
    requiresProofOfAddress: true,
  },
  {
    code: "VN",
    name: "Vietnam",
    dial: "+84",
    currency: "VND",
    taxLabel: "Mã số thuế (Tax Code)",
    taxPattern: "^\\d{10}(\\d{3})?$",
    taxRequired: false,
    postalLabel: "Postal Code",
    phonePattern: "^\\d{9,10}$",
    documents: [
      { value: "citizen_id", label: "Citizen Identity Card", pattern: "^\\d{9,12}$" },
      PASSPORT,
    ],
    companyRegLabel: "Enterprise Registration Number",
    requiresProofOfAddress: false,
  },
  {
    code: "BR",
    name: "Brazil",
    dial: "+55",
    currency: "BRL",
    taxLabel: "CPF",
    taxPattern: "^\\d{3}\\.?\\d{3}\\.?\\d{3}-?\\d{2}$",
    taxRequired: true,
    postalLabel: "CEP",
    postalPattern: "^\\d{5}-?\\d{3}$",
    phonePattern: "^\\d{10,11}$",
    documents: [
      { value: "rg", label: "RG (Registro Geral)" },
      { value: "cnh", label: "CNH (Driver's Licence)" },
      PASSPORT,
    ],
    companyRegLabel: "CNPJ",
    requiresProofOfAddress: true,
  },
];

export const OTHER_COUNTRY: CountryConfig = {
  code: "XX",
  name: "Other country",
  dial: "+",
  currency: "USD",
  taxLabel: "National Tax / ID Number",
  taxRequired: false,
  postalLabel: "Postal Code",
  phonePattern: "^\\d{6,14}$",
  documents: [PASSPORT, { value: "national_id", label: "National ID Card" }],
  companyRegLabel: "Company Registration Number",
  requiresProofOfAddress: true,
};

export const ALL_COUNTRIES = [...COUNTRIES, OTHER_COUNTRY];

export function getCountry(code?: string | null): CountryConfig {
  return ALL_COUNTRIES.find((c) => c.code === code) ?? OTHER_COUNTRY;
}
