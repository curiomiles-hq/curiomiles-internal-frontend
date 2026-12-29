import { X } from 'lucide-react'
import { useMemo, useState } from 'react'

import type { MediaTagSummary } from '@/api/media'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'

const MAX_TAGS = 20
const MAX_TAG_LENGTH = 40

interface MediaTagInputProps {
  id?: string
  value: string[]
  suggestions: MediaTagSummary[]
  onChange: (tags: string[]) => void
  disabled?: boolean
}

export function MediaTagInput({
  id,
  value,
  suggestions,
  onChange,
  disabled = false,
}: MediaTagInputProps) {
  const [input, setInput] = useState('')
  const [focused, setFocused] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selectedKeys = useMemo(
    () => new Set(value.map((tag) => tag.toLowerCase())),
    [value],
  )

  const filteredSuggestions = useMemo(() => {
    const query = input.trim().toLowerCase()
    return suggestions
      .filter((tag) => !selectedKeys.has(tag.name.toLowerCase()))
      .filter((tag) => !query || tag.name.toLowerCase().includes(query))
      .slice(0, 8)
  }, [input, selectedKeys, suggestions])

  const addTag = (raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed) return
    setError(null)
    if (trimmed.length > MAX_TAG_LENGTH) {
      setError(`Each tag must be ${MAX_TAG_LENGTH} characters or fewer.`)
      return
    }
    const existing = suggestions.find(
      (tag) => tag.name.toLowerCase() === trimmed.toLowerCase(),
    )
    const name = existing?.name ?? trimmed
    const key = name.toLowerCase()
    if (selectedKeys.has(key)) {
      setInput('')
      return
    }
    if (value.length >= MAX_TAGS) {
      setError(`At most ${MAX_TAGS} tags are allowed.`)
      return
    }
    onChange([...value, name])
    setInput('')
  }

  const removeTag = (tag: string) => {
    onChange(value.filter((item) => item !== tag))
  }

  return (
    <div className="space-y-1.5">
      {value.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {value.map((tag) => (
            <Badge key={tag} variant="secondary" className="gap-1 pr-1">
              {tag}
              <button
                type="button"
                aria-label={`Remove tag ${tag}`}
                disabled={disabled}
                onClick={() => removeTag(tag)}
                className="rounded-sm text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      ) : null}
      <div className="relative">
        <Input
          id={id}
          value={input}
          disabled={disabled}
          maxLength={MAX_TAG_LENGTH}
          placeholder="Type a tag and press Enter"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(event) => {
            setInput(event.target.value)
            setError(null)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ',') {
              event.preventDefault()
              addTag(input)
            } else if (event.key === 'Backspace' && input === '' && value.length > 0) {
              removeTag(value[value.length - 1] ?? '')
            }
          }}
        />
        {focused && filteredSuggestions.length > 0 ? (
          <div className="absolute z-20 mt-1 w-full rounded-lg border bg-popover p-1.5 shadow-md">
            <p className="px-1.5 pb-1 text-[11px] text-muted-foreground">
              Existing tags — select to reuse without duplication
            </p>
            <div className="flex flex-wrap gap-1.5">
              {filteredSuggestions.map((suggestion) => (
                <button
                  key={suggestion.name}
                  type="button"
                  onMouseDown={(event) => {
                    event.preventDefault()
                    addTag(suggestion.name)
                  }}
                  className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs hover:bg-muted"
                >
                  {suggestion.name}
                  <span className="text-muted-foreground">{suggestion.assetCount}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
