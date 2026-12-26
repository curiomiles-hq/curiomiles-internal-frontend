import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
} from 'libphonenumber-js'

export interface CountryOption {
  country: string
  name: string
  callingCode: string
}

const regionNames =
  typeof Intl !== 'undefined' && 'DisplayNames' in Intl
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null

export const COUNTRY_OPTIONS: CountryOption[] = getCountries()
  .map((country) => ({
    country,
    name: regionNames?.of(country) ?? country,
    callingCode: `+${getCountryCallingCode(country)}`,
  }))
  .sort((left, right) => left.name.localeCompare(right.name))

const PREFERRED_COUNTRY_BY_CODE: Record<string, string> = {
  '+91': 'IN',
  '+1': 'US',
  '+44': 'GB',
}

export function findCountryForCallingCode(callingCode: string): string {
  const preferred = PREFERRED_COUNTRY_BY_CODE[callingCode]
  if (preferred) {
    return preferred
  }
  return (
    COUNTRY_OPTIONS.find((option) => option.callingCode === callingCode)?.country ?? 'IN'
  )
}

export function isValidPhoneNumberParts(countryCode: string, number: string): boolean {
  const digits = number.replace(/\D/g, '')
  if (!/^\+\d{1,4}$/.test(countryCode) || digits.length < 4) {
    return false
  }
  const parsed = parsePhoneNumberFromString(`${countryCode}${digits}`)
  return Boolean(
    parsed && parsed.isValid() && `+${parsed.countryCallingCode}` === countryCode,
  )
}
