import EditorJS, { type OutputData, type ToolConstructable } from '@editorjs/editorjs'
import Checklist from '@editorjs/checklist'
import Delimiter from '@editorjs/delimiter'
import Header from '@editorjs/header'
import List from '@editorjs/list'
import Paragraph from '@editorjs/paragraph'
import Quote from '@editorjs/quote'
import { useEffect, useRef } from 'react'

import type { TripContent } from '../../api/types'

interface ContentBlockEditorProps {
  value: TripContent
  onChange: (content: TripContent) => void
}

export function ContentBlockEditor({ value, onChange }: ContentBlockEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const onChangeRef = useRef(onChange)
  const initialValueRef = useRef(value)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    const container = containerRef.current
    if (!container) {
      return
    }

    const holder = document.createElement('div')
    container.appendChild(holder)

    const initialValue = initialValueRef.current
    const initialData = initialValue.blocks.length
      ? ({
          time: initialValue.time ?? undefined,
          version: initialValue.version || undefined,
          blocks: initialValue.blocks,
        } as unknown as OutputData)
      : undefined

    let disposed = false
    const editor = new EditorJS({
      holder,
      data: initialData,
      placeholder: 'Start writing your trip content…',
      tools: {
        paragraph: { class: Paragraph as unknown as ToolConstructable, inlineToolbar: true },
        header: {
          class: Header,
          config: { levels: [1, 2, 3], defaultLevel: 2 },
          inlineToolbar: true,
        },
        list: { class: List as unknown as ToolConstructable, inlineToolbar: true },
        checklist: { class: Checklist, inlineToolbar: true },
        quote: { class: Quote, inlineToolbar: true },
        delimiter: Delimiter,
      },
      onChange: async (api) => {
        if (disposed) {
          return
        }
        const output = await api.saver.save()
        if (disposed) {
          return
        }
        onChangeRef.current({
          time: output.time ?? null,
          version: output.version ?? '',
          blocks: output.blocks.map((block) => ({
            id: block.id ?? crypto.randomUUID(),
            type: block.type,
            data: (block.data ?? {}) as Record<string, unknown>,
          })),
        })
      },
    })

    return () => {
      disposed = true
      void editor.isReady
        .then(() => editor.destroy())
        .catch(() => {
          // The editor was removed before it finished initialising.
        })
        .finally(() => holder.remove())
    }
  }, [])

  return <div className="content-block-editor" ref={containerRef} />
}
