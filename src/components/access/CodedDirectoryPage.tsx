import { zodResolver } from '@hookform/resolvers/zod'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, Pencil, Plus, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { errorMessage } from '../../api/client'
import type { AccessStatus, PageParams, Paginated } from '../../api/types'
import { useAuth } from '../../auth/AuthContext'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { formatDateTime } from '../../utils/format'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { EmptyState } from '../ui/EmptyState'
import { Field } from '../ui/Field'
import { Modal } from '../ui/Modal'
import { PageHeader } from '../ui/PageHeader'
import { Pagination } from '../ui/Pagination'
import { SearchInput } from '../ui/SearchInput'
import { Spinner } from '../ui/Spinner'
import { StatusBadge } from '../ui/Badge'
import { useToast } from '../ui/Toast'

export interface DirectoryItem {
  id: string
  name: string
  code: string
  description: string | null
  status: AccessStatus
  createdAt: string
  updatedAt: string
}

export interface DirectoryFormValues {
  name: string
  code: string
  description?: string
  status: AccessStatus
}

interface DirectoryListParams extends PageParams {
  q?: string
  status?: AccessStatus
}

interface CodedDirectoryPageProps {
  eyebrow: string
  title: string
  description: string
  singular: string
  icon: LucideIcon
  managePermission: string
  emptyTitle: string
  emptyDescription: string
  listItems: (params: DirectoryListParams) => Promise<Paginated<DirectoryItem>>
  createItem: (input: DirectoryFormValues) => Promise<DirectoryItem>
  updateItem: (id: string, input: DirectoryFormValues) => Promise<DirectoryItem>
  deactivateItem: (id: string) => Promise<void>
}

const directorySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  code: z
    .string()
    .trim()
    .min(2, 'Code must be at least 2 characters.')
    .max(30, 'Code must be at most 30 characters.'),
  description: z.string().trim().max(500, 'Description must be at most 500 characters.').optional(),
  status: z.enum(['active', 'inactive']),
})

export function CodedDirectoryPage({
  eyebrow,
  title,
  description,
  singular,
  icon: Icon,
  managePermission,
  emptyTitle,
  emptyDescription,
  listItems,
  createItem,
  updateItem,
  deactivateItem,
}: CodedDirectoryPageProps) {
  const { can } = useAuth()
  const queryClient = useQueryClient()
  const { pushToast } = useToast()
  const canManage = can(managePermission)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<AccessStatus | ''>('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<DirectoryItem | 'create' | null>(null)
  const [deactivateTarget, setDeactivateTarget] = useState<DirectoryItem | null>(null)
  const debouncedSearch = useDebouncedValue(search, 300)

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, status])

  const listQuery = useQuery({
    queryKey: ['directory', singular, debouncedSearch, status, page],
    queryFn: () =>
      listItems({
        q: debouncedSearch || undefined,
        status: status || undefined,
        page,
        limit: 10,
      }),
    placeholderData: keepPreviousData,
  })

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => deactivateItem(id),
    onSuccess: () => {
      pushToast(`${singular} deactivated.`)
      setDeactivateTarget(null)
      void queryClient.invalidateQueries({ queryKey: ['directory', singular] })
      void queryClient.invalidateQueries({ queryKey: ['departments'] })
      void queryClient.invalidateQueries({ queryKey: ['designations'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (error) => pushToast(errorMessage(error), 'error'),
  })

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={
          canManage ? (
            <Button
              variant="primary"
              icon={<Plus size={16} />}
              onClick={() => setEditing('create')}
            >
              New {singular.toLowerCase()}
            </Button>
          ) : null
        }
      />

      <section className="panel">
        <div className="table-toolbar">
          <SearchInput
            placeholder={`Search ${title.toLowerCase()}…`}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select
            className="select toolbar-select"
            value={status}
            onChange={(event) => setStatus(event.target.value as AccessStatus | '')}
            aria-label={`Filter ${title.toLowerCase()} by status`}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {listQuery.isError ? (
          <div className="form-alert">{errorMessage(listQuery.error)}</div>
        ) : null}

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{singular}</th>
                <th>Description</th>
                <th>Status</th>
                <th>Updated</th>
                {canManage ? <th className="align-right">Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {listQuery.isLoading ? (
                <tr>
                  <td colSpan={canManage ? 5 : 4}>
                    <div className="table-loading">
                      <Spinner />
                    </div>
                  </td>
                </tr>
              ) : listQuery.data?.data.length ? (
                listQuery.data.data.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="entity-cell">
                        <span className="entity-icon">
                          <Icon size={16} />
                        </span>
                        <div>
                          <strong>{item.name}</strong>
                          <code>{item.code}</code>
                        </div>
                      </div>
                    </td>
                    <td className="muted table-description">
                      {item.description ?? '—'}
                    </td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="muted">{formatDateTime(item.updatedAt)}</td>
                    {canManage ? (
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-button"
                            onClick={() => setEditing(item)}
                            aria-label={`Edit ${item.name}`}
                            title="Edit"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-button icon-button-danger"
                            onClick={() => setDeactivateTarget(item)}
                            aria-label={`Deactivate ${item.name}`}
                            title="Deactivate"
                          >
                            <Archive size={15} />
                          </button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={canManage ? 5 : 4}>
                    <EmptyState
                      icon={<Icon size={22} />}
                      title={emptyTitle}
                      description={emptyDescription}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {listQuery.data ? (
          <Pagination meta={listQuery.data.meta} onPageChange={setPage} />
        ) : null}
      </section>

      {canManage && editing ? (
        <DirectoryFormModal
          singular={singular}
          item={editing === 'create' ? null : editing}
          onClose={() => setEditing(null)}
          onSubmit={(values) =>
            editing === 'create'
              ? createItem(values)
              : updateItem(editing.id, values)
          }
          onSaved={() => {
            setEditing(null)
            void queryClient.invalidateQueries({ queryKey: ['directory', singular] })
            void queryClient.invalidateQueries({ queryKey: ['departments'] })
            void queryClient.invalidateQueries({ queryKey: ['designations'] })
            void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        title={`Deactivate ${deactivateTarget?.name ?? singular.toLowerCase()}?`}
        description={`It will remain visible in historical records but can no longer be assigned to new users.`}
        confirmLabel={`Deactivate ${singular.toLowerCase()}`}
        loading={deactivateMutation.isPending}
        onConfirm={() => {
          if (deactivateTarget) {
            deactivateMutation.mutate(deactivateTarget.id)
          }
        }}
        onClose={() => setDeactivateTarget(null)}
      />
    </div>
  )
}

function DirectoryFormModal({
  singular,
  item,
  onClose,
  onSubmit,
  onSaved,
}: {
  singular: string
  item: DirectoryItem | null
  onClose: () => void
  onSubmit: (values: DirectoryFormValues) => Promise<DirectoryItem>
  onSaved: () => void
}) {
  const { pushToast } = useToast()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DirectoryFormValues>({
    resolver: zodResolver(directorySchema),
    defaultValues: {
      name: item?.name ?? '',
      code: item?.code ?? '',
      description: item?.description ?? '',
      status: item?.status ?? 'active',
    },
  })

  useEffect(() => {
    reset({
      name: item?.name ?? '',
      code: item?.code ?? '',
      description: item?.description ?? '',
      status: item?.status ?? 'active',
    })
  }, [item, reset])

  const mutation = useMutation({
    mutationFn: (values: DirectoryFormValues) =>
      onSubmit({
        ...values,
        description: values.description || undefined,
      }),
    onSuccess: () => {
      pushToast(item ? `${singular} updated.` : `${singular} created.`)
      onSaved()
    },
  })

  return (
    <Modal
      open
      title={item ? `Edit ${item.name}` : `New ${singular.toLowerCase()}`}
      description={
        item
          ? `Update the ${singular.toLowerCase()} name, code, or status.`
          : `Add a new ${singular.toLowerCase()} to the organization directory.`
      }
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="directory-form"
            variant="primary"
            loading={mutation.isPending}
          >
            {item ? 'Save changes' : `Create ${singular.toLowerCase()}`}
          </Button>
        </>
      }
    >
      <form
        id="directory-form"
        className="form-stack"
        onSubmit={handleSubmit((values) => mutation.mutate(values))}
      >
        {mutation.isError ? (
          <div className="form-alert">{errorMessage(mutation.error)}</div>
        ) : null}
        <div className="form-grid two-columns">
          <Field label="Name" htmlFor="directory-name" error={errors.name?.message} required>
            <input id="directory-name" className="input" {...register('name')} />
          </Field>
          <Field
            label="Code"
            htmlFor="directory-code"
            error={errors.code?.message}
            hint="Unique, normalized to uppercase."
            required
          >
            <input id="directory-code" className="input" {...register('code')} />
          </Field>
        </div>
        <Field
          label="Description"
          htmlFor="directory-description"
          error={errors.description?.message}
        >
          <textarea
            id="directory-description"
            className="textarea"
            rows={3}
            {...register('description')}
          />
        </Field>
        <Field label="Status" htmlFor="directory-status">
          <select id="directory-status" className="select" {...register('status')}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </Field>
      </form>
    </Modal>
  )
}
