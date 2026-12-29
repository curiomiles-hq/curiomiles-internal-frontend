import { useEffect, useState, type FormEvent } from 'react'

import { ApiError, errorMessage } from '@/api/client'
import { createMediaFolder, updateMediaFolder, type MediaFolder } from '@/api/media'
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
import { Textarea } from '@/components/ui/textarea'

interface MediaFolderDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  folder: MediaFolder | null
  onSaved: (folder: MediaFolder) => void
}

export function MediaFolderDialog({
  open,
  onOpenChange,
  folder,
  onSaved,
}: MediaFolderDialogProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(folder?.name ?? '')
    setDescription(folder?.description ?? '')
    setNameError(null)
    setError(null)
  }, [open, folder])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setNameError(null)
    const trimmedName = name.trim()
    const trimmedDescription = description.trim()
    if (trimmedName.length < 1 || trimmedName.length > 80) {
      setNameError('Enter a folder name of 1 to 80 characters.')
      return
    }
    if (trimmedDescription.length > 500) {
      setError('Folder description must be 500 characters or fewer.')
      return
    }
    setSaving(true)
    try {
      const saved = folder
        ? await updateMediaFolder(folder.id, {
            name: trimmedName,
            description: trimmedDescription,
          })
        : await createMediaFolder({ name: trimmedName, description: trimmedDescription })
      onSaved(saved)
    } catch (saveError) {
      if (saveError instanceof ApiError && saveError.code === 'MEDIA_FOLDER_NAME_TAKEN') {
        setNameError(saveError.message)
      } else {
        setError(errorMessage(saveError))
      }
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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{folder ? 'Rename folder' : 'New folder'}</DialogTitle>
          <DialogDescription>
            {folder
              ? 'Update the folder name or description.'
              : 'Create a folder to group related images in the media gallery.'}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          {error ? (
            <Alert variant="destructive">
              <AlertTitle>Could not save folder</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="media-folder-name">Folder name</Label>
            <Input
              id="media-folder-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setNameError(null)
              }}
              placeholder="e.g. Stay Photos"
              maxLength={80}
              aria-invalid={Boolean(nameError) || undefined}
              autoFocus
            />
            {nameError ? (
              <p role="alert" className="text-xs text-destructive">
                {nameError}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="media-folder-description">Description (optional)</Label>
            <Textarea
              id="media-folder-description"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What images belong in this folder?"
              maxLength={500}
            />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={saving}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : folder ? 'Save changes' : 'Create folder'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
