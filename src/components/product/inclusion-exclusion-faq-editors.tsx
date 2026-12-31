import {
  ArrowDown,
  ArrowUp,
  HelpCircle,
  Pencil,
  Plus,
  Sparkles,
  StickyNote,
  Trash2,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import {
  PRODUCT_PACKAGE_TIERS,
  type ProductFaqSection,
  type ProductInclusionContent,
  type ProductInclusionSection,
  type ProductPackageTier,
  type ProductSpecialNote,
} from '@/pages/products/product-data'

function cloneInclusionContent(content: ProductInclusionContent): ProductInclusionContent {
  return {
    items: [...content.items],
    specialNotes: content.specialNotes.map((note) => ({ ...note })),
  }
}

function hasInclusionContent(content: ProductInclusionContent): boolean {
  return content.items.length > 0 || content.specialNotes.length > 0
}

function hasFaqContent(faqs: Array<{ question: string; answer: string }>): boolean {
  return faqs.length > 0
}

function moveInList<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction
  if (target < 0 || target >= list.length) return list
  const next = [...list]
  const [moved] = next.splice(index, 1)
  next.splice(target, 0, moved)
  return next
}

interface ToggleSwitchProps {
  id: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  label: string
  description?: string
  disabled?: boolean
}

function ToggleSwitch({
  id,
  checked,
  onCheckedChange,
  label,
  description,
  disabled,
}: ToggleSwitchProps) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border bg-muted/20 p-3">
      <div className="min-w-0 space-y-0.5">
        <Label htmlFor={id} className="cursor-pointer text-sm font-medium">
          {label}
        </Label>
        {description ? (
          <p className="text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
          checked ? 'bg-primary' : 'bg-input',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none block size-5 rounded-full bg-background shadow-sm transition-transform',
            checked ? 'translate-x-5' : 'translate-x-0.5',
          )}
        />
      </button>
    </div>
  )
}

interface InclusionItemDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  itemLabel: string
  initialValue?: string
  onSave: (value: string) => void
}

function InclusionItemDialog({
  open,
  onOpenChange,
  itemLabel,
  initialValue,
  onSave,
}: InclusionItemDialogProps) {
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const editing = initialValue !== undefined

  useEffect(() => {
    if (!open) return
    setValue(initialValue ?? '')
    setError(null)
  }, [open, initialValue])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const trimmed = value.trim()
    if (trimmed.length < 1 || trimmed.length > 300) {
      setError(`${itemLabel} is required (max 300 characters).`)
      return
    }
    onSave(trimmed)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editing ? `Edit ${itemLabel}` : `Add ${itemLabel}`}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? `Update this ${itemLabel.toLowerCase()} entry.`
              : `Add a ${itemLabel.toLowerCase()} entry. You can reorder entries afterwards.`}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={handleSubmit} noValidate>
          <div className="space-y-2">
            <Label htmlFor="inclusion-faq-item-input">{itemLabel}</Label>
            <Textarea
              id="inclusion-faq-item-input"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder={`Write ${itemLabel.toLowerCase()} details...`}
              rows={3}
              maxLength={300}
              aria-invalid={Boolean(error) || undefined}
            />
            {error ? <p className="text-xs text-destructive">{error}</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save' : `Add ${itemLabel}`}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface SpecialNoteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sectionLabel: string
  noteLabel: string
  initialNote?: ProductSpecialNote
  onSave: (note: ProductSpecialNote) => void
}

function SpecialNoteDialog({
  open,
  onOpenChange,
  sectionLabel,
  noteLabel,
  initialNote,
  onSave,
}: SpecialNoteDialogProps) {
  const [heading, setHeading] = useState('')
  const [summary, setSummary] = useState('')
  const [error, setError] = useState<string | null>(null)
  const editing = initialNote !== undefined

  useEffect(() => {
    if (!open) return
    setHeading(initialNote?.heading ?? '')
    setSummary(initialNote?.summary ?? '')
    setError(null)
  }, [open, initialNote])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const nextHeading = heading.trim()
    const nextSummary = summary.trim()
    if (nextHeading.length < 1 || nextHeading.length > 160) {
      setError('Heading is required (max 160 characters).')
      return
    }
    if (nextSummary.length < 1 || nextSummary.length > 1000) {
      setError('Summary is required (max 1000 characters).')
      return
    }
    onSave({ heading: nextHeading, summary: nextSummary })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editing ? `Edit ${noteLabel} Special Note` : `Add ${noteLabel} Special Note`}
          </DialogTitle>
          <DialogDescription>
            Special notes appear alongside the {sectionLabel.toLowerCase()} list and can be
            reordered.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={handleSubmit} noValidate>
          <div className="space-y-2">
            <Label htmlFor="special-note-heading">
              Heading <span className="text-destructive">*</span>
            </Label>
            <Input
              id="special-note-heading"
              value={heading}
              onChange={(event) => setHeading(event.target.value)}
              placeholder="e.g. Permit requirements"
              maxLength={160}
              aria-invalid={Boolean(error) || undefined}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="special-note-summary">
              Summary <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="special-note-summary"
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              placeholder="Write the special note summary..."
              rows={4}
              maxLength={1000}
              aria-invalid={Boolean(error) || undefined}
            />
          </div>
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save Special Note' : 'Add Special Note'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface FaqDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialFaq?: { question: string; answer: string }
  onSave: (faq: { question: string; answer: string }) => void
}

function FaqDialog({ open, onOpenChange, initialFaq, onSave }: FaqDialogProps) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState<string | null>(null)
  const editing = initialFaq !== undefined

  useEffect(() => {
    if (!open) return
    setQuestion(initialFaq?.question ?? '')
    setAnswer(initialFaq?.answer ?? '')
    setError(null)
  }, [open, initialFaq])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const nextQuestion = question.trim()
    const nextAnswer = answer.trim()
    if (nextQuestion.length < 1 || nextQuestion.length > 300) {
      setError('Question is required (max 300 characters).')
      return
    }
    if (nextAnswer.length < 1 || nextAnswer.length > 2000) {
      setError('Answer is required (max 2000 characters).')
      return
    }
    onSave({ question: nextQuestion, answer: nextAnswer })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? 'Edit FAQ' : 'Add FAQ'}</DialogTitle>
          <DialogDescription>
            Add a question and answer. FAQs can be reordered within this tier.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={handleSubmit} noValidate>
          <div className="space-y-2">
            <Label htmlFor="faq-question-input">
              Question <span className="text-destructive">*</span>
            </Label>
            <Input
              id="faq-question-input"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="e.g. Is airport pickup included?"
              maxLength={300}
              aria-invalid={Boolean(error) || undefined}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="faq-answer-input">
              Answer <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="faq-answer-input"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder="Write the answer..."
              rows={4}
              maxLength={2000}
              aria-invalid={Boolean(error) || undefined}
            />
          </div>
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save FAQ' : 'Add FAQ'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface MoveControlsProps {
  index: number
  total: number
  entityLabel: string
  disabled?: boolean
  onMove: (index: number, direction: -1 | 1) => void
}

function MoveControls({
  index,
  total,
  entityLabel,
  disabled,
  onMove,
}: MoveControlsProps) {
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`Move ${entityLabel} up`}
        disabled={disabled || index === 0}
        onClick={() => onMove(index, -1)}
      >
        <ArrowUp />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`Move ${entityLabel} down`}
        disabled={disabled || index === total - 1}
        onClick={() => onMove(index, 1)}
      >
        <ArrowDown />
      </Button>
    </>
  )
}

interface InclusionSectionEditorProps {
  sectionKey: 'inclusions' | 'exclusions'
  section: ProductInclusionSection
  activeTier: ProductPackageTier
  tierLabels: Record<ProductPackageTier, string>
  onChange: (next: ProductInclusionSection) => void
  disabled?: boolean
}

export function InclusionSectionEditor({
  sectionKey,
  section,
  activeTier,
  tierLabels,
  onChange,
  disabled,
}: InclusionSectionEditorProps) {
  const isInclusions = sectionKey === 'inclusions'
  const sectionLabel = isInclusions ? 'Inclusions' : 'Exclusions'
  const itemLabel = isInclusions ? 'Inclusion' : 'Exclusion'
  const toggleLabel = isInclusions
    ? 'Same inclusions for all packages'
    : 'Same exclusions for all packages'
  const content = section.tiers[activeTier]

  const [itemDialogOpen, setItemDialogOpen] = useState(false)
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null)
  const [noteDialogOpen, setNoteDialogOpen] = useState(false)
  const [editingNoteIndex, setEditingNoteIndex] = useState<number | null>(null)

  const updateContent = (
    updater: (current: ProductInclusionContent) => ProductInclusionContent,
  ) => {
    const nextContent = updater(content)
    if (section.sameForAll) {
      onChange({
        sameForAll: true,
        tiers: {
          budget: cloneInclusionContent(nextContent),
          standard: cloneInclusionContent(nextContent),
          premium: cloneInclusionContent(nextContent),
        },
      })
      return
    }
    onChange({
      ...section,
      tiers: { ...section.tiers, [activeTier]: nextContent },
    })
  }

  const handleToggleSameForAll = (checked: boolean) => {
    if (!checked) {
      onChange({ ...section, sameForAll: false })
      return
    }
    const activeContent = section.tiers[activeTier]
    const source = hasInclusionContent(activeContent)
      ? activeContent
      : (PRODUCT_PACKAGE_TIERS.map((tier) => section.tiers[tier]).find(
          hasInclusionContent,
        ) ?? activeContent)
    onChange({
      sameForAll: true,
      tiers: {
        budget: cloneInclusionContent(source),
        standard: cloneInclusionContent(source),
        premium: cloneInclusionContent(source),
      },
    })
  }

  const openAddItem = () => {
    setEditingItemIndex(null)
    setItemDialogOpen(true)
  }

  const openEditItem = (index: number) => {
    setEditingItemIndex(index)
    setItemDialogOpen(true)
  }

  const saveItem = (value: string) => {
    updateContent((current) => ({
      ...current,
      items:
        editingItemIndex === null
          ? [...current.items, value]
          : current.items.map((item, index) =>
              index === editingItemIndex ? value : item,
            ),
    }))
  }

  const removeItem = (index: number) => {
    updateContent((current) => ({
      ...current,
      items: current.items.filter((_, itemIndex) => itemIndex !== index),
    }))
  }

  const moveItem = (index: number, direction: -1 | 1) => {
    updateContent((current) => ({
      ...current,
      items: moveInList(current.items, index, direction),
    }))
  }

  const openAddNote = () => {
    setEditingNoteIndex(null)
    setNoteDialogOpen(true)
  }

  const openEditNote = (index: number) => {
    setEditingNoteIndex(index)
    setNoteDialogOpen(true)
  }

  const saveNote = (note: ProductSpecialNote) => {
    updateContent((current) => ({
      ...current,
      specialNotes:
        editingNoteIndex === null
          ? [...current.specialNotes, note]
          : current.specialNotes.map((existing, index) =>
              index === editingNoteIndex ? note : existing,
            ),
    }))
  }

  const removeNote = (index: number) => {
    updateContent((current) => ({
      ...current,
      specialNotes: current.specialNotes.filter(
        (_, noteIndex) => noteIndex !== index,
      ),
    }))
  }

  const moveNote = (index: number, direction: -1 | 1) => {
    updateContent((current) => ({
      ...current,
      specialNotes: moveInList(current.specialNotes, index, direction),
    }))
  }

  return (
    <Card>
      <CardContent className="space-y-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              {isInclusions ? <Sparkles className="size-4" /> : <StickyNote className="size-4" />}
            </span>
            <div>
              <h2 className="text-base font-semibold">{sectionLabel}</h2>
              <p className="text-sm text-muted-foreground">
                {isInclusions
                  ? 'What is included in this package. Add multiple entries and change their order.'
                  : 'What is not included in this package. Add multiple entries and change their order.'}
              </p>
            </div>
          </div>
          <Badge variant="secondary" title={`Backend tier: ${tierLabels[activeTier]}`}>
            Viewing: {tierLabels[activeTier]}
          </Badge>
        </div>

        <ToggleSwitch
          id={`${sectionKey}-same-for-all`}
          checked={section.sameForAll}
          onCheckedChange={handleToggleSameForAll}
          label={toggleLabel}
          description={
            section.sameForAll
              ? `Both the ${sectionLabel.toLowerCase()} list and special notes are shared across all package tiers.`
              : `${sectionLabel} are managed separately for each package tier.`
          }
          disabled={disabled}
        />

        <div className="grid gap-5 lg:grid-cols-2">
          <section className="space-y-3" aria-label={`${sectionLabel} list`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold">{sectionLabel} list</h3>
                <Badge variant="outline">{content.items.length}</Badge>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={openAddItem}
                disabled={disabled || content.items.length >= 50}
              >
                <Plus />
                Add {itemLabel}
              </Button>
            </div>

            {content.items.length === 0 ? (
              <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                No {sectionLabel.toLowerCase()} added for {tierLabels[activeTier]} yet.
              </div>
            ) : (
              <ol className="space-y-2">
                {content.items.map((item, index) => (
                  <li
                    key={`${index}-${item}`}
                    className="flex items-start gap-2 rounded-lg border bg-background p-2.5"
                  >
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
                      {index + 1}
                    </span>
                    <p className="min-w-0 flex-1 pt-0.5 text-sm break-words">{item}</p>
                    <div className="flex shrink-0 items-center">
                      <MoveControls
                        index={index}
                        total={content.items.length}
                        entityLabel={`${itemLabel.toLowerCase()} ${index + 1}`}
                        disabled={disabled}
                        onMove={moveItem}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${itemLabel.toLowerCase()} ${index + 1}`}
                        disabled={disabled}
                        onClick={() => openEditItem(index)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove ${itemLabel.toLowerCase()} ${index + 1}`}
                        disabled={disabled}
                        onClick={() => removeItem(index)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="space-y-3" aria-label={`${sectionLabel} special notes`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold">Special Notes</h3>
                <Badge variant="outline">{content.specialNotes.length}</Badge>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={openAddNote}
                disabled={disabled || content.specialNotes.length >= 20}
              >
                <Plus />
                Add Special Note
              </Button>
            </div>

            {content.specialNotes.length === 0 ? (
              <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                No special notes added for {tierLabels[activeTier]} yet.
              </div>
            ) : (
              <ol className="space-y-2">
                {content.specialNotes.map((note, index) => (
                  <li
                    key={`${index}-${note.heading}`}
                    className="flex items-start gap-2 rounded-lg border bg-background p-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm font-medium break-words">{note.heading}</p>
                      <p className="text-sm whitespace-pre-wrap text-muted-foreground break-words">
                        {note.summary}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center">
                      <MoveControls
                        index={index}
                        total={content.specialNotes.length}
                        entityLabel={`${sectionLabel.toLowerCase()} special note ${index + 1}`}
                        disabled={disabled}
                        onMove={moveNote}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${sectionLabel.toLowerCase()} special note ${index + 1}`}
                        disabled={disabled}
                        onClick={() => openEditNote(index)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove ${sectionLabel.toLowerCase()} special note ${index + 1}`}
                        disabled={disabled}
                        onClick={() => removeNote(index)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </CardContent>

      <InclusionItemDialog
        open={itemDialogOpen}
        onOpenChange={setItemDialogOpen}
        itemLabel={itemLabel}
        initialValue={
          editingItemIndex === null ? undefined : content.items[editingItemIndex]
        }
        onSave={saveItem}
      />
      <SpecialNoteDialog
        open={noteDialogOpen}
        onOpenChange={setNoteDialogOpen}
        sectionLabel={sectionLabel}
        noteLabel={itemLabel}
        initialNote={
          editingNoteIndex === null
            ? undefined
            : content.specialNotes[editingNoteIndex]
        }
        onSave={saveNote}
      />
    </Card>
  )
}

interface FaqSectionEditorProps {
  faqs: ProductFaqSection
  activeTier: ProductPackageTier
  tierLabels: Record<ProductPackageTier, string>
  onChange: (next: ProductFaqSection) => void
  disabled?: boolean
}

export function FaqSectionEditor({
  faqs,
  activeTier,
  tierLabels,
  onChange,
  disabled,
}: FaqSectionEditorProps) {
  const list = faqs.tiers[activeTier]
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)

  const updateList = (
    updater: (items: Array<{ question: string; answer: string }>) => Array<{
      question: string
      answer: string
    }>,
  ) => {
    const nextList = updater(list)
    if (faqs.sameForAll) {
      onChange({
        sameForAll: true,
        tiers: {
          budget: nextList.map((faq) => ({ ...faq })),
          standard: nextList.map((faq) => ({ ...faq })),
          premium: nextList.map((faq) => ({ ...faq })),
        },
      })
      return
    }
    onChange({
      ...faqs,
      tiers: { ...faqs.tiers, [activeTier]: nextList },
    })
  }

  const handleToggleSameForAll = (checked: boolean) => {
    if (!checked) {
      onChange({ ...faqs, sameForAll: false })
      return
    }
    const activeList = faqs.tiers[activeTier]
    const source = hasFaqContent(activeList)
      ? activeList
      : (PRODUCT_PACKAGE_TIERS.map((tier) => faqs.tiers[tier]).find(
          hasFaqContent,
        ) ?? activeList)
    onChange({
      sameForAll: true,
      tiers: {
        budget: source.map((faq) => ({ ...faq })),
        standard: source.map((faq) => ({ ...faq })),
        premium: source.map((faq) => ({ ...faq })),
      },
    })
  }

  const openAdd = () => {
    setEditingIndex(null)
    setDialogOpen(true)
  }

  const openEdit = (index: number) => {
    setEditingIndex(index)
    setDialogOpen(true)
  }

  const saveFaq = (faq: { question: string; answer: string }) => {
    updateList((items) =>
      editingIndex === null
        ? [...items, faq]
        : items.map((item, index) => (index === editingIndex ? faq : item)),
    )
  }

  const removeFaq = (index: number) => {
    updateList((items) => items.filter((_, itemIndex) => itemIndex !== index))
  }

  const moveFaq = (index: number, direction: -1 | 1) => {
    updateList((items) => moveInList(items, index, direction))
  }

  return (
    <Card>
      <CardContent className="space-y-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <HelpCircle className="size-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold">Frequently Asked Questions</h2>
              <p className="text-sm text-muted-foreground">
                Add questions and answers for this package tier and reorder them up or
                down.
              </p>
            </div>
          </div>
          <Badge variant="secondary" title={`Backend tier: ${tierLabels[activeTier]}`}>
            Viewing: {tierLabels[activeTier]}
          </Badge>
        </div>

        <ToggleSwitch
          id="faqs-same-for-all"
          checked={faqs.sameForAll}
          onCheckedChange={handleToggleSameForAll}
          label="Same FAQ for all tiers"
          description={
            faqs.sameForAll
              ? 'This FAQ list is shared across all package tiers.'
              : 'Each package tier has its own FAQ list.'
          }
          disabled={disabled}
        />

        <section className="space-y-3" aria-label="FAQs list">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold">FAQ list</h3>
              <Badge variant="outline">{list.length}</Badge>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openAdd}
              disabled={disabled || list.length >= 50}
            >
              <Plus />
              Add FAQ
            </Button>
          </div>

          {list.length === 0 ? (
            <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              No FAQs added for {tierLabels[activeTier]} yet.
            </div>
          ) : (
            <ol className="space-y-2">
              {list.map((faq, index) => (
                <li
                  key={`${index}-${faq.question}`}
                  className="flex items-start gap-2 rounded-lg border bg-background p-3"
                >
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-medium break-words">{faq.question}</p>
                    <p className="text-sm whitespace-pre-wrap text-muted-foreground break-words">
                      {faq.answer}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center">
                    <MoveControls
                      index={index}
                      total={list.length}
                      entityLabel={`FAQ ${index + 1}`}
                      disabled={disabled}
                      onMove={moveFaq}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit FAQ ${index + 1}`}
                      disabled={disabled}
                      onClick={() => openEdit(index)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove FAQ ${index + 1}`}
                      disabled={disabled}
                      onClick={() => removeFaq(index)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </CardContent>

      <FaqDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialFaq={editingIndex === null ? undefined : list[editingIndex]}
        onSave={saveFaq}
      />
    </Card>
  )
}
