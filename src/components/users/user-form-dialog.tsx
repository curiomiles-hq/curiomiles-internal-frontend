import { useEffect, useState, type FormEvent } from 'react'

import { ApiError, errorMessage } from '@/api/client'
import { createUser, updateUser, type UserPayload } from '@/api/users'
import { PhoneNumberField } from '@/components/phone-number-field'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { isValidPhoneNumberParts } from '@/lib/phone'
import type { User } from '@/pages/users/user-data'

type UserFieldKey =
  | 'firstName'
  | 'lastName'
  | 'phoneNumber'
  | 'email'
  | 'designation'
  | 'department'

type UserFieldErrors = Partial<Record<UserFieldKey, string>>

const FIELD_ORDER: UserFieldKey[] = [
  'firstName',
  'lastName',
  'phoneNumber',
  'email',
  'designation',
  'department',
]

const FIELD_ELEMENT_IDS: Record<UserFieldKey, string> = {
  firstName: 'user-first-name',
  lastName: 'user-last-name',
  phoneNumber: 'user-phone-number',
  email: 'user-email',
  designation: 'user-designation',
  department: 'user-department',
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function fieldForServerError(code: string, path?: string): UserFieldKey | null {
  const pathKey = path?.split('.')[0]
  if (pathKey === 'firstName') return 'firstName'
  if (pathKey === 'lastName') return 'lastName'
  if (pathKey === 'phoneNumber' || pathKey === 'phoneCountryCode') return 'phoneNumber'
  if (pathKey === 'email') return 'email'
  if (pathKey === 'designation') return 'designation'
  if (pathKey === 'department') return 'department'

  if (code.startsWith('USER_FIRST_NAME')) return 'firstName'
  if (code.startsWith('USER_LAST_NAME')) return 'lastName'
  if (code.startsWith('USER_PHONE')) return 'phoneNumber'
  if (code.startsWith('USER_EMAIL')) return 'email'
  if (code.startsWith('USER_DESIGNATION')) return 'designation'
  if (code.startsWith('USER_DEPARTMENT')) return 'department'
  return null
}

function scrollToFieldError(errors: UserFieldErrors): void {
  const firstField = FIELD_ORDER.find((field) => errors[field])
  if (!firstField) return
  const element = document.getElementById(FIELD_ELEMENT_IDS[firstField])
  if (!element) return
  element.scrollIntoView({ block: 'center' })
  element.focus({ preventScroll: true })
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {message}
    </p>
  )
}

interface UserFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: User | null
  departmentOptions: string[]
  designationOptions: string[]
  onSaved: (user: User) => void
}

export function UserFormDialog({
  open,
  onOpenChange,
  user,
  departmentOptions,
  designationOptions,
  onSaved,
}: UserFormDialogProps) {
  const [firstName, setFirstName] = useState(user?.firstName ?? '')
  const [lastName, setLastName] = useState(user?.lastName ?? '')
  const [phoneCountryCode, setPhoneCountryCode] = useState(
    user?.phoneCountryCode || '+91',
  )
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [designation, setDesignation] = useState(user?.designation ?? '')
  const [department, setDepartment] = useState(user?.department ?? '')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<UserFieldErrors>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (error) {
      document.getElementById('user-form-alert')?.scrollIntoView({ block: 'center' })
    }
  }, [error])

  const clearFieldError = (field: UserFieldKey) => {
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setFieldErrors({})

    const trimmedFirstName = firstName.trim()
    const trimmedLastName = lastName.trim()
    const trimmedEmail = email.trim()
    const trimmedPhoneNumber = phoneNumber.trim()
    const trimmedDesignation = designation.trim()
    const trimmedDepartment = department.trim()

    const errors: UserFieldErrors = {}
    if (!trimmedFirstName) {
      errors.firstName = 'Enter a first name.'
    } else if (trimmedFirstName.length > 60) {
      errors.firstName = 'First name must be 60 characters or fewer.'
    }
    if (!trimmedLastName) {
      errors.lastName = 'Enter a last name.'
    } else if (trimmedLastName.length > 60) {
      errors.lastName = 'Last name must be 60 characters or fewer.'
    }
    if (
      trimmedEmail.length > 254 ||
      !EMAIL_PATTERN.test(trimmedEmail)
    ) {
      errors.email = 'Enter a valid email address.'
    }
    if (!isValidPhoneNumberParts(phoneCountryCode, trimmedPhoneNumber)) {
      errors.phoneNumber = 'Enter a valid phone number for the selected country code.'
    }
    if (!trimmedDesignation) {
      errors.designation = 'Enter a designation.'
    } else if (trimmedDesignation.length > 80) {
      errors.designation = 'Designation must be 80 characters or fewer.'
    }
    if (!trimmedDepartment) {
      errors.department = 'Enter a department.'
    } else if (trimmedDepartment.length > 80) {
      errors.department = 'Department must be 80 characters or fewer.'
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      scrollToFieldError(errors)
      return
    }

    const payload: UserPayload = {
      firstName: trimmedFirstName,
      lastName: trimmedLastName,
      phoneCountryCode,
      phoneNumber: trimmedPhoneNumber,
      email: trimmedEmail,
      designation: trimmedDesignation,
      department: trimmedDepartment,
    }

    setSaving(true)
    try {
      const saved = user ? await updateUser(user.id, payload) : await createUser(payload)
      onSaved(saved)
    } catch (saveError) {
      if (saveError instanceof ApiError) {
        const serverErrors: UserFieldErrors = {}
        if (saveError.code === 'VALIDATION_ERROR' && Array.isArray(saveError.details)) {
          for (const detail of saveError.details as Array<{ path?: string; message?: string }>) {
            const field = fieldForServerError(saveError.code, detail.path)
            if (field && detail.message) {
              serverErrors[field] = detail.message
            }
          }
        } else {
          const field = fieldForServerError(saveError.code)
          if (field) {
            serverErrors[field] =
              saveError.code === 'USER_EMAIL_TAKEN'
                ? 'A user with this email already exists.'
                : saveError.message
          }
        }
        if (Object.keys(serverErrors).length > 0) {
          setFieldErrors(serverErrors)
          setError(null)
          scrollToFieldError(serverErrors)
          return
        }
      }
      setError(errorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!saving) onOpenChange(nextOpen)
      }}
    >
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl lg:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{user ? 'Edit user' : 'Onboard user'}</DialogTitle>
          <DialogDescription>
            {user
              ? 'Update the user details and save your changes.'
              : 'Add a user with their contact, department, and designation details.'}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-5" onSubmit={handleSubmit}>
          {error ? (
            <Alert id="user-form-alert" variant="destructive">
              <AlertTitle>Could not save user</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="user-first-name">First name</Label>
              <Input
                id="user-first-name"
                value={firstName}
                onChange={(event) => {
                  setFirstName(event.target.value)
                  clearFieldError('firstName')
                }}
                placeholder="e.g. Rohit"
                aria-invalid={Boolean(fieldErrors.firstName) || undefined}
                aria-describedby={
                  fieldErrors.firstName ? 'user-first-name-error' : undefined
                }
              />
              <FieldError id="user-first-name-error" message={fieldErrors.firstName} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-last-name">Last name</Label>
              <Input
                id="user-last-name"
                value={lastName}
                onChange={(event) => {
                  setLastName(event.target.value)
                  clearFieldError('lastName')
                }}
                placeholder="e.g. Thakur"
                aria-invalid={Boolean(fieldErrors.lastName) || undefined}
                aria-describedby={
                  fieldErrors.lastName ? 'user-last-name-error' : undefined
                }
              />
              <FieldError id="user-last-name-error" message={fieldErrors.lastName} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-phone-number">Phone number</Label>
              <PhoneNumberField
                id="user-phone-number"
                countryCode={phoneCountryCode}
                number={phoneNumber}
                invalid={Boolean(fieldErrors.phoneNumber)}
                onCountryCodeChange={(value) => {
                  setPhoneCountryCode(value)
                  clearFieldError('phoneNumber')
                }}
                onNumberChange={(value) => {
                  setPhoneNumber(value)
                  clearFieldError('phoneNumber')
                }}
              />
              <FieldError
                id="user-phone-number-error"
                message={fieldErrors.phoneNumber}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-email">Email</Label>
              <Input
                id="user-email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  clearFieldError('email')
                }}
                placeholder="e.g. rohit@curiomiles.com"
                aria-invalid={Boolean(fieldErrors.email) || undefined}
                aria-describedby={fieldErrors.email ? 'user-email-error' : undefined}
              />
              <FieldError id="user-email-error" message={fieldErrors.email} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-designation">Designation</Label>
              <Input
                id="user-designation"
                list="user-designation-options"
                value={designation}
                onChange={(event) => {
                  setDesignation(event.target.value)
                  clearFieldError('designation')
                }}
                placeholder="e.g. Operations Executive"
                aria-invalid={Boolean(fieldErrors.designation) || undefined}
                aria-describedby={
                  fieldErrors.designation ? 'user-designation-error' : undefined
                }
              />
              <datalist id="user-designation-options">
                {designationOptions.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
              <FieldError
                id="user-designation-error"
                message={fieldErrors.designation}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="user-department">Department</Label>
              <Input
                id="user-department"
                list="user-department-options"
                value={department}
                onChange={(event) => {
                  setDepartment(event.target.value)
                  clearFieldError('department')
                }}
                placeholder="e.g. Operations"
                aria-invalid={Boolean(fieldErrors.department) || undefined}
                aria-describedby={
                  fieldErrors.department ? 'user-department-error' : undefined
                }
              />
              <datalist id="user-department-options">
                {departmentOptions.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
              <FieldError id="user-department-error" message={fieldErrors.department} />
            </div>
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={saving}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : user ? 'Save changes' : 'Onboard user'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
