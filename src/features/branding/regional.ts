/** Regional / display-preference options. */

export const supportedLocales = [
  { value: "en-GB", label: "English (United Kingdom)" },
  { value: "en-US", label: "English (United States)" },
  { value: "en-NG", label: "English (Nigeria)" },
  { value: "en-CA", label: "English (Canada)" },
  { value: "en-AU", label: "English (Australia)" },
  { value: "en-ZA", label: "English (South Africa)" },
  { value: "en-IN", label: "English (India)" },
  { value: "fr-FR", label: "Français (France)" },
  { value: "de-DE", label: "Deutsch (Deutschland)" },
  { value: "es-ES", label: "Español (España)" },
  { value: "pt-BR", label: "Português (Brasil)" },
  { value: "nl-NL", label: "Nederlands (Nederland)" },
] as const;

export const localeValues = supportedLocales.map((l) => l.value) as [string, ...string[]];

export function isValidCurrency(code: string): boolean {
  if (!/^[A-Z]{3}$/.test(code)) return false;
  try {
    new Intl.NumberFormat("en", { style: "currency", currency: code });
    return true;
  } catch {
    return false;
  }
}

export function isValidTimeZone(zone: string): boolean {
  if (!zone || zone.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

export interface RegionalOptions {
  currencies: { value: string; label: string }[];
  timeZones: string[];
}

/**
 * Builds currency / time-zone option lists. Call on the SERVER and pass the
 * result to the editor so server and browser render identical <option>s
 * (ICU data differs between Node and browsers).
 */
export function buildRegionalOptions(): RegionalOptions {
  const names = new Intl.DisplayNames(["en"], { type: "currency" });
  const currencies = Intl.supportedValuesOf("currency").map((code) => ({
    value: code,
    label: `${code} — ${names.of(code) ?? code}`,
  }));
  const timeZones = Array.from(new Set(["UTC", ...Intl.supportedValuesOf("timeZone")]));
  return { currencies, timeZones };
}
