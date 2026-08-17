export interface Country {
  name: string;
  iso2: string;
  dialCode: string;
}

function flagEmoji(iso2: string): string {
  return iso2
    .toUpperCase()
    .replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
}

export const COUNTRIES: Country[] = [
  { name: "Egypt", iso2: "EG", dialCode: "20" },
  { name: "Saudi Arabia", iso2: "SA", dialCode: "966" },
  { name: "United Arab Emirates", iso2: "AE", dialCode: "971" },
  { name: "Kuwait", iso2: "KW", dialCode: "965" },
  { name: "Qatar", iso2: "QA", dialCode: "974" },
  { name: "Bahrain", iso2: "BH", dialCode: "973" },
  { name: "Oman", iso2: "OM", dialCode: "968" },
  { name: "Jordan", iso2: "JO", dialCode: "962" },
  { name: "Lebanon", iso2: "LB", dialCode: "961" },
  { name: "Iraq", iso2: "IQ", dialCode: "964" },
  { name: "Syria", iso2: "SY", dialCode: "963" },
  { name: "Palestine", iso2: "PS", dialCode: "970" },
  { name: "Yemen", iso2: "YE", dialCode: "967" },
  { name: "Libya", iso2: "LY", dialCode: "218" },
  { name: "Tunisia", iso2: "TN", dialCode: "216" },
  { name: "Algeria", iso2: "DZ", dialCode: "213" },
  { name: "Morocco", iso2: "MA", dialCode: "212" },
  { name: "Sudan", iso2: "SD", dialCode: "249" },
  { name: "United States", iso2: "US", dialCode: "1" },
  { name: "Canada", iso2: "CA", dialCode: "1" },
  { name: "United Kingdom", iso2: "GB", dialCode: "44" },
  { name: "Ireland", iso2: "IE", dialCode: "353" },
  { name: "Germany", iso2: "DE", dialCode: "49" },
  { name: "France", iso2: "FR", dialCode: "33" },
  { name: "Spain", iso2: "ES", dialCode: "34" },
  { name: "Italy", iso2: "IT", dialCode: "39" },
  { name: "Portugal", iso2: "PT", dialCode: "351" },
  { name: "Netherlands", iso2: "NL", dialCode: "31" },
  { name: "Belgium", iso2: "BE", dialCode: "32" },
  { name: "Switzerland", iso2: "CH", dialCode: "41" },
  { name: "Austria", iso2: "AT", dialCode: "43" },
  { name: "Sweden", iso2: "SE", dialCode: "46" },
  { name: "Norway", iso2: "NO", dialCode: "47" },
  { name: "Denmark", iso2: "DK", dialCode: "45" },
  { name: "Finland", iso2: "FI", dialCode: "358" },
  { name: "Poland", iso2: "PL", dialCode: "48" },
  { name: "Greece", iso2: "GR", dialCode: "30" },
  { name: "Turkey", iso2: "TR", dialCode: "90" },
  { name: "Russia", iso2: "RU", dialCode: "7" },
  { name: "Ukraine", iso2: "UA", dialCode: "380" },
  { name: "India", iso2: "IN", dialCode: "91" },
  { name: "Pakistan", iso2: "PK", dialCode: "92" },
  { name: "Bangladesh", iso2: "BD", dialCode: "880" },
  { name: "Sri Lanka", iso2: "LK", dialCode: "94" },
  { name: "Philippines", iso2: "PH", dialCode: "63" },
  { name: "Indonesia", iso2: "ID", dialCode: "62" },
  { name: "Malaysia", iso2: "MY", dialCode: "60" },
  { name: "Singapore", iso2: "SG", dialCode: "65" },
  { name: "China", iso2: "CN", dialCode: "86" },
  { name: "Japan", iso2: "JP", dialCode: "81" },
  { name: "South Korea", iso2: "KR", dialCode: "82" },
  { name: "Australia", iso2: "AU", dialCode: "61" },
  { name: "New Zealand", iso2: "NZ", dialCode: "64" },
  { name: "South Africa", iso2: "ZA", dialCode: "27" },
  { name: "Nigeria", iso2: "NG", dialCode: "234" },
  { name: "Kenya", iso2: "KE", dialCode: "254" },
  { name: "Ethiopia", iso2: "ET", dialCode: "251" },
  { name: "Brazil", iso2: "BR", dialCode: "55" },
  { name: "Mexico", iso2: "MX", dialCode: "52" },
  { name: "Argentina", iso2: "AR", dialCode: "54" },
];

export const DEFAULT_COUNTRY: Country = COUNTRIES.find((c) => c.iso2 === "EG")!;

export function countryFlag(country: Country): string {
  return flagEmoji(country.iso2);
}

const EGYPT_MOBILE_RE = /^(10|11|12|15)\d{8}$/;

export function isValidEgyptianLocalNumber(local: string): boolean {
  return EGYPT_MOBILE_RE.test(stripLeadingZero(local));
}

export function stripLeadingZero(local: string): string {
  const digits = local.replace(/\D/g, "");
  return digits.replace(/^0+/, "");
}

export function toE164(dialCode: string, local: string): string {
  const digits = stripLeadingZero(local);
  return `+${dialCode}${digits}`;
}

export function formatEgyptianE164(local: string): string {
  return toE164("20", local);
}

export function parsePhoneE164(e164: string): { country: Country; localNumber: string } {
  const digits = e164.replace(/^\+/, "");
  const match = [...COUNTRIES]
    .sort((a, b) => b.dialCode.length - a.dialCode.length)
    .find((c) => digits.startsWith(c.dialCode));
  if (!match) return { country: DEFAULT_COUNTRY, localNumber: digits };
  return { country: match, localNumber: digits.slice(match.dialCode.length) };
}
