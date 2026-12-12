import { zodResolver } from '@hookform/resolvers/zod'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, Pencil, Plus, UsersRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { errorMessage } from '../api/client'
import {
  createInternalGroup,
  deactivateInternalGroup,
  listAllRoles,
  listInternalGroups,
  updateInternalGroup,
} from '../api/endpoints'
import type { AccessStatus, InternalGroup, InternalRole } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { PERMISSIONS } from '../auth/permissions'
import { Badge, StatusBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { Field } from '../components/ui/Field'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { Pagination } from '../components/ui/Pagination'
import { SearchInput } from '../components/ui/SearchInput'
import { Spinner } from '../components/ui/Spinner'
import { useToast } from '../components/ui/Toast'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { formatDateTime } from '../utils/format'

const groupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  code: z.string().trim().min(2, 'Code must be at least 2 characters.').max(30),
  description: z.string().trim().max(500).optional(),
  status: z.enum(['active', 'inactive']),
  roleIds: z.array(z.string()),
})

type GroupFormValues = z.infer<typeof groupSchema>

export function GroupsPage() {
  const { can } = useAuth()
  const { pushToast } = useToast()
  const queryClient = useQueryClient()
  const canManage = can(PERMISSIONS.GROUPS_MANAGE)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<AccessStatus | ''>('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<InternalGroup | 'create' | null>(null)
  const [deactivateTarget, setDeactivateTarget] = useState<InternalGroup | null>(null)
  const debouncedSearch = useDebouncedValue(search, 300)

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, status])

  const groupsQuery = useQuery({
    queryKey: ['groups', debouncedSearch, status, page],
    queryFn: () =>
      listInternalGroups({
        q: debouncedSearch || undefined,
        status: status || undefined,
        page,
        limit: 10,
      }),
    placeholderData: keepPreviousData,
  })

  const rolesQuery = useQuery({
    queryKey: ['roles', 'all'],
    queryFn: listAllRoles,
    enabled: can(PERMISSIONS.ROLES_READ),
    staleTime: 60_000,
  })

  const roleMap = new Map((rolesQuery.data ?? []).map((role) => [role.id, role]))

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => deactivateInternalGroup(id),
    onSuccess: () => {
      pushToast('Group deactivated.')
      setDeactivateTarget(null)
      void queryClient.invalidateQueries({ queryKey: ['groups'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (error) => pushToast(errorMessage(error), 'error'),
  })

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Access control"
        title="Groups"
        description="Bundle roles into reusable access groups for teams and functions."
        actions={
          canManage ? (
            <Button
              variant="primary"
              icon={<Plus size={16} />}
              onClick={() => setEditing('create')}
            >
              New group
            </Button>
          ) : null
        }
      />

      <section className="panel">
        <div className="table-toolbar">
          <SearchInput
            placeholder="Search groups…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select
            className="select toolbar-select"
            value={status}
            onChange={(event) => setStatus(event.target.value as AccessStatus | '')}
            aria-label="Filter groups by status"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {groupsQuery.isError ? (
          <div className="form-alert">{errorMessage(groupsQuery.error)}</div>
        ) : null}

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Group</th>
                <th>Roles</th>
                <th>Status</th>
                <th>Updated</th>
                {canManage ? <th className="align-right">Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {groupsQuery.isLoading ? (
                <tr>
                  <td colSpan={canManage ? 5 : 4}>
                    <div className="table-loading">
                      <Spinner />
                    </div>
                  </td>
                </tr>
              ) : groupsQuery.data?.data.length ? (
                groupsQuery.data.data.map((group) => (
                  <tr key={group.id}>
                    <td>
                      <div className="entity-cell">
                        <span className="entity-icon">
                          <UsersRound size={16} />
                        </span>
                        <div>
                          <strong>{group.name}</strong>
                          <code>{group.code}</code>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="chip-row">
                        {group.roleIds.slice(0, 3).map((roleId) => (
                          <Badge tone="info" key={roleId}>
                            {roleMap.get(roleId)?.code ?? 'unknown role'}
                          </Badge>
                        ))}
                        {group.roleIds.length > 3 ? (
                          <Badge tone="neutral">+{group.roleIds.length - 3}</Badge>
                        ) : null}
                        {group.roleIds.length === 0 ? (
                          <span className="muted">No roles</span>
                        ) : null}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={group.status} />
                    </td>
                    <td className="muted">{formatDateTime(group.updatedAt)}</td>
                    {canManage ? (
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-button"
                            onClick={() => setEditing(group)}
                            aria-label={`Edit ${group.name}`}
                            title="Edit"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-button icon-button-danger"
                            onClick={() => setDeactivateTarget(group)}
                            aria-label={`Deactivate ${group.name}`}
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
                      icon={<UsersRound size={22} />}
                      title="No groups found"
                      description="Create a group to bundle roles for a team or function."
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {groupsQuery.data ? (
          <Pagination meta={groupsQuery.data.meta} onPageChange={setPage} />
        ) : null}
      </section>

      {canManage && editing ? (
        <GroupFormModal
          group={editing === 'create' ? null : editing}
          roles={rolesQuery.data ?? []}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            void queryClient.invalidateQueries({ queryKey: ['groups'] })
            void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        title={`Deactivate ${deactivateTarget?.name ?? 'group'}?`}
        description="Users in this group will lose any permissions inherited from its roles immediately."
        confirmLabel="Deactivate group"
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

function GroupFormModal({
  group,
  roles,
  onClose,
  onSaved,
}: {
  group: InternalGroup | null
  roles: InternalRole[]
  onClose: () => void
  onSaved: () => void
}) {
  const { pushToast } = useToast()
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<GroupFormValues>({
    resolver: zodResolver(groupSchema),
    defaultValues: {
      name: group?.name ?? '',
      code: group?.code ?? '',
      description: group?.description ?? '',
      status: group?.status ?? 'active',
      roleIds: group?.roleIds ?? [],
    },
  })

  useEffect(() => {
    reset({
      name: group?.name ?? '',
      code: group?.code ?? '',
      description: group?.description ?? '',
      status: group?.status ?? 'active',
      roleIds: group?.roleIds ?? [],
    })
  }, [group, reset])

  const selectedRoleIds = watch('roleIds')
  const activeRoles = roles.filter((role) => role.status === 'active')

  const mutation = useMutation({
    mutationFn: (values: GroupFormValues) => {
      const payload = {
        name: values.name,
        code: values.code,
        description: values.description || undefined,
        status: values.status,
        roleIds: values.roleIds.filter((id) => activeRoles.some((role) => role.id === id)),
      }
      return group ? updateInternalGroup(group.id, payload) : createInternalGroup(payload)
    },
    onSuccess: () => {
      pushToast(group ? 'Group updated.' : 'Group created.')
      onSaved()
    },
  })

  const toggleRole = (roleId: string) => {
    setValue(
      'roleIds',
      selectedRoleIds.includes(roleId)
        ? selectedRoleIds.filter((id) => id !== roleId)
        : [...selectedRoleIds, roleId],
      { shouldDirty: true },
    )
  }

  return (
    <Modal
      open
      size="lg"
      title={group ? `Edit ${group.name}` : 'New group'}
      description={
        group
          ? 'Adjust the roles bundled into this group.'
          : 'Bundle roles into reusable access for a team or function.'
      }
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="group-form"
            variant="primary"
            loading={mutation.isPending}
          >
            {group ? 'Save changes' : 'Create group'}
          </Button>
        </>
      }
    >
      <form
        id="group-form"
        className="form-stack"
        onSubmit={handleSubmit((values) => mutation.mutate(values))}
      >
        {mutation.isError ? (
          <div className="form-alert">{errorMessage(mutation.error)}</div>
        ) : null}
        <div className="form-grid two-columns">
          <Field label="Group name" htmlFor="group-name" error={errors.name?.message} required>
            <input id="group-name" className="input" {...register('name')} />
          </Field>
          <Field
            label="Group code"
            htmlFor="group-code"
            error={errors.code?.message}
            hint="Unique, normalized to uppercase."
            required
          >
            <input id="group-code" className="input" {...register('code')} />
          </Field>
        </div>
        <Field label="Description" htmlFor="group-description">
          <textarea id="group-description" className="textarea" rows={2} {...register('description')} />
        </Field>
        <Field label="Status" htmlFor="group-status">
          <select id="group-status" className="select" {...register('status')}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </Field>

        <div className="form-section">
          <div className="form-section-heading">
            <h3>Roles</h3>
            <p>Groups can contain any active non-system role.</p>
          </div>
          <div className="check-grid">
            {activeRoles.map((role) => {
              const checked = selectedRoleIds.includes(role.id)
              const locked = role.isSystem
              return (
                <label
                  key={role.id}
                  className={`check-card ${checked ? 'is-checked' : ''} ${locked ? 'is-locked' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={locked}
                    onChange={() => toggleRole(role.id)}
                  />
                  <span>
                    <strong>{role.name}</strong>
                    <small>
                      {role.code}
                      {role.isSystem ? ' · system' : ` · ${role.permissions.length} perms`}
                    </small>
                  </span>
                </label>
              )
            })}
            {activeRoles.length === 0 ? <p className="muted">No roles available.</p> : null}
          </div>
        </div>
      </form>
    </Modal>
  )
}
