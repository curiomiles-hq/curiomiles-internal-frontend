import { zodResolver } from '@hookform/resolvers/zod'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, LockKeyhole, Pencil, Plus, ShieldCheck } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { errorMessage } from '../api/client'
import {
  createInternalRole,
  deactivateInternalRole,
  listInternalRoles,
  listPermissionCatalog,
  updateInternalRole,
} from '../api/endpoints'
import type { AccessStatus, InternalRole, PermissionCatalogItem } from '../api/types'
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

const roleSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  code: z.string().trim().min(2, 'Code must be at least 2 characters.').max(30),
  description: z.string().trim().max(500).optional(),
  status: z.enum(['active', 'inactive']),
  permissions: z.array(z.string()),
})

type RoleFormValues = z.infer<typeof roleSchema>

const PERMISSION_GROUPS = [
  { key: 'users', label: 'Internal users', prefix: 'internal.users.' },
  { key: 'departments', label: 'Departments', prefix: 'internal.departments.' },
  { key: 'designations', label: 'Designations', prefix: 'internal.designations.' },
  { key: 'roles', label: 'Roles & catalog', prefix: 'internal.roles.' },
  { key: 'groups', label: 'Groups', prefix: 'internal.groups.' },
]

export function RolesPage() {
  const { can } = useAuth()
  const { pushToast } = useToast()
  const queryClient = useQueryClient()
  const canManage = can(PERMISSIONS.ROLES_MANAGE)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<AccessStatus | ''>('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<InternalRole | 'create' | null>(null)
  const [deactivateTarget, setDeactivateTarget] = useState<InternalRole | null>(null)
  const debouncedSearch = useDebouncedValue(search, 300)

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, status])

  const rolesQuery = useQuery({
    queryKey: ['roles', debouncedSearch, status, page],
    queryFn: () =>
      listInternalRoles({
        q: debouncedSearch || undefined,
        status: status || undefined,
        page,
        limit: 10,
      }),
    placeholderData: keepPreviousData,
  })

  const catalogQuery = useQuery({
    queryKey: ['permissions', 'catalog'],
    queryFn: listPermissionCatalog,
    enabled: can(PERMISSIONS.ROLES_READ),
    staleTime: 5 * 60_000,
  })

  const permissionLabels = useMemo(
    () =>
      new Map(
        (catalogQuery.data ?? []).map((permission) => [permission.code, permission.description]),
      ),
    [catalogQuery.data],
  )

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => deactivateInternalRole(id),
    onSuccess: () => {
      pushToast('Role deactivated.')
      setDeactivateTarget(null)
      void queryClient.invalidateQueries({ queryKey: ['roles'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (error) => pushToast(errorMessage(error), 'error'),
  })

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Access control"
        title="Roles & permissions"
        description="Permission sets that can be assigned directly to users or bundled into groups."
        actions={
          canManage ? (
            <Button
              variant="primary"
              icon={<Plus size={16} />}
              onClick={() => setEditing('create')}
            >
              New role
            </Button>
          ) : null
        }
      />

      <section className="panel">
        <div className="table-toolbar">
          <SearchInput
            placeholder="Search roles…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select
            className="select toolbar-select"
            value={status}
            onChange={(event) => setStatus(event.target.value as AccessStatus | '')}
            aria-label="Filter roles by status"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {rolesQuery.isError ? (
          <div className="form-alert">{errorMessage(rolesQuery.error)}</div>
        ) : null}

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Role</th>
                <th>Permissions</th>
                <th>Status</th>
                <th>Updated</th>
                {canManage ? <th className="align-right">Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {rolesQuery.isLoading ? (
                <tr>
                  <td colSpan={canManage ? 5 : 4}>
                    <div className="table-loading">
                      <Spinner />
                    </div>
                  </td>
                </tr>
              ) : rolesQuery.data?.data.length ? (
                rolesQuery.data.data.map((role) => (
                  <tr key={role.id}>
                    <td>
                      <div className="entity-cell">
                        <span className="entity-icon">
                          <ShieldCheck size={16} />
                        </span>
                        <div>
                          <strong>
                            {role.name}
                            {role.isSystem ? (
                              <Badge tone="accent" className="inline-badge">
                                System
                              </Badge>
                            ) : null}
                          </strong>
                          <code>{role.code}</code>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="chip-row">
                        {role.permissions.includes('*') ? (
                          <Badge tone="accent">All permissions</Badge>
                        ) : (
                          role.permissions.slice(0, 3).map((permission) => (
                            <Badge tone="info" key={permission}>
                              {permission.replace('internal.', '')}
                            </Badge>
                          ))
                        )}
                        {!role.permissions.includes('*') && role.permissions.length > 3 ? (
                          <Badge tone="neutral">+{role.permissions.length - 3}</Badge>
                        ) : null}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={role.status} />
                    </td>
                    <td className="muted">{formatDateTime(role.updatedAt)}</td>
                    {canManage ? (
                      <td>
                        <div className="row-actions">
                          {role.isSystem ? (
                            <span className="locked-hint" title="System roles are immutable">
                              <LockKeyhole size={14} /> Locked
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="icon-button"
                                onClick={() => setEditing(role)}
                                aria-label={`Edit ${role.name}`}
                                title="Edit"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                className="icon-button icon-button-danger"
                                onClick={() => setDeactivateTarget(role)}
                                aria-label={`Deactivate ${role.name}`}
                                title="Deactivate"
                              >
                                <Archive size={15} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={canManage ? 5 : 4}>
                    <EmptyState
                      icon={<ShieldCheck size={22} />}
                      title="No roles found"
                      description="Create a role to define a permission set for internal users."
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {rolesQuery.data ? (
          <Pagination meta={rolesQuery.data.meta} onPageChange={setPage} />
        ) : null}
      </section>

      {canManage && editing ? (
        <RoleFormModal
          role={editing === 'create' ? null : editing}
          catalog={catalogQuery.data ?? []}
          permissionLabels={permissionLabels}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            void queryClient.invalidateQueries({ queryKey: ['roles'] })
            void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        title={`Deactivate ${deactivateTarget?.name ?? 'role'}?`}
        description="Users with only this role will lose its permissions immediately. It can be reactivated later."
        confirmLabel="Deactivate role"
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

function RoleFormModal({
  role,
  catalog,
  permissionLabels,
  onClose,
  onSaved,
}: {
  role: InternalRole | null
  catalog: PermissionCatalogItem[]
  permissionLabels: Map<string, string>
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
  } = useForm<RoleFormValues>({
    resolver: zodResolver(roleSchema),
    defaultValues: {
      name: role?.name ?? '',
      code: role?.code ?? '',
      description: role?.description ?? '',
      status: role?.status ?? 'active',
      permissions: role?.permissions ?? [],
    },
  })

  useEffect(() => {
    reset({
      name: role?.name ?? '',
      code: role?.code ?? '',
      description: role?.description ?? '',
      status: role?.status ?? 'active',
      permissions: role?.permissions ?? [],
    })
  }, [role, reset])

  const selectedPermissions = watch('permissions')

  const mutation = useMutation({
    mutationFn: (values: RoleFormValues) => {
      const payload = {
        name: values.name,
        code: values.code,
        description: values.description || undefined,
        status: values.status,
        permissions: values.permissions,
      }
      return role ? updateInternalRole(role.id, payload) : createInternalRole(payload)
    },
    onSuccess: () => {
      pushToast(role ? 'Role updated.' : 'Role created.')
      onSaved()
    },
  })

  const togglePermission = (code: string) => {
    setValue(
      'permissions',
      selectedPermissions.includes(code)
        ? selectedPermissions.filter((permission) => permission !== code)
        : [...selectedPermissions, code],
      { shouldDirty: true },
    )
  }

  const toggleGroup = (prefix: string, selectAll: boolean) => {
    const groupCodes = catalog
      .filter((permission) => permission.code.startsWith(prefix))
      .map((permission) => permission.code)
    const withoutGroup = selectedPermissions.filter(
      (permission) => !permission.startsWith(prefix),
    )
    setValue(
      'permissions',
      selectAll ? [...withoutGroup, ...groupCodes] : withoutGroup,
      { shouldDirty: true },
    )
  }

  return (
    <Modal
      open
      size="xl"
      title={role ? `Edit ${role.name}` : 'New role'}
      description={
        role
          ? 'Adjust the permission set for this role.'
          : 'Create a permission set that can be assigned to users or groups.'
      }
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="role-form"
            variant="primary"
            loading={mutation.isPending}
          >
            {role ? 'Save changes' : 'Create role'}
          </Button>
        </>
      }
    >
      <form
        id="role-form"
        className="form-stack"
        onSubmit={handleSubmit((values) => mutation.mutate(values))}
      >
        {mutation.isError ? (
          <div className="form-alert">{errorMessage(mutation.error)}</div>
        ) : null}
        <div className="form-grid two-columns">
          <Field label="Role name" htmlFor="role-name" error={errors.name?.message} required>
            <input id="role-name" className="input" {...register('name')} />
          </Field>
          <Field
            label="Role code"
            htmlFor="role-code"
            error={errors.code?.message}
            hint="Unique, normalized to uppercase."
            required
          >
            <input id="role-code" className="input" {...register('code')} />
          </Field>
        </div>
        <Field label="Description" htmlFor="role-description">
          <textarea id="role-description" className="textarea" rows={2} {...register('description')} />
        </Field>
        <Field label="Status" htmlFor="role-status">
          <select id="role-status" className="select" {...register('status')}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </Field>

        <div className="form-section">
          <div className="form-section-heading">
            <h3>Permissions</h3>
            <p>Select exactly what this role can read or manage.</p>
          </div>

          {catalog.length === 0 ? (
            <div className="inline-note">
              <Spinner size="sm" /> Loading permission catalog…
            </div>
          ) : (
            <div className="permission-groups">
              {PERMISSION_GROUPS.map((group) => {
                const groupPermissions = catalog.filter((permission) =>
                  permission.code.startsWith(group.prefix),
                )
                const allSelected = groupPermissions.every((permission) =>
                  selectedPermissions.includes(permission.code),
                )
                return (
                  <div className="permission-group" key={group.key}>
                    <div className="permission-group-header">
                      <strong>{group.label}</strong>
                      <button
                        type="button"
                        className="text-link tiny"
                        onClick={() => toggleGroup(group.prefix, !allSelected)}
                      >
                        {allSelected ? 'Clear' : 'Select all'}
                      </button>
                    </div>
                    <div className="permission-list">
                      {groupPermissions.map((permission) => (
                        <label
                          className={`permission-item ${
                            selectedPermissions.includes(permission.code) ? 'is-checked' : ''
                          }`}
                          key={permission.code}
                        >
                          <input
                            type="checkbox"
                            checked={selectedPermissions.includes(permission.code)}
                            onChange={() => togglePermission(permission.code)}
                          />
                          <span>
                            <strong>{permissionLabels.get(permission.code) ?? permission.code}</strong>
                            <code>{permission.code}</code>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </form>
    </Modal>
  )
}
