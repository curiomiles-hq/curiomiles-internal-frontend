import { useState } from 'react'

import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { COUNTRY_OPTIONS, findCountryForCallingCode } from '@/lib/phone'

interface PhoneNumberFieldProps {
  id?: string
  countryCode: string
  number: string
  invalid?: boolean
  onCountryCodeChange: (countryCode: string) => void
  onNumberChange: (number: string) => void
}

export function PhoneNumberField({
  id,
  countryCode,
  number,
  invalid = false,
  onCountryCodeChange,
  onNumberChange,
}: PhoneNumberFieldProps) {
  const [country, setCountry] = useState(() => findCountryForCallingCode(countryCode))

  return (
    <div className="grid grid-cols-[5.25rem_minmax(0,1fr)] gap-2">
      <Select
        value={country}
        onValueChange={(value) => {
          setCountry(value)
          const option = COUNTRY_OPTIONS.find((item) => item.country === value)
          if (option) {
            onCountryCodeChange(option.callingCode)
          }
        }}
      >
        <SelectTrigger
          className="w-full px-2.5"
          aria-label={`Country code: ${countryCode}`}
          aria-invalid={invalid || undefined}
          title={
            COUNTRY_OPTIONS.find((option) => option.country === country)?.name ?? countryCode
          }
        >
          <span>{countryCode}</span>
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {COUNTRY_OPTIONS.map((option) => (
            <SelectItem key={option.country} value={option.country}>
              {option.name} ({option.callingCode})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        aria-invalid={invalid || undefined}
        value={number}
        onChange={(event) => onNumberChange(event.target.value)}
        placeholder="Phone number"
      />
    </div>
  )
}
