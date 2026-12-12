import { zodResolver } from '@hookform/resolvers/zod'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Globe2,
  KeyRound,
  Pencil,
  Plus,
  ShieldAlert,
  UserX,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { errorMessage } from '../api/client'
import {
  createInternalUser,
  deactivateInternalUser,
  listAllDepartments,
  listAllDesignations,
  listAllGroups,
  listAllRoles,
  listInternalUsers,
  resetInternalUserPassword,
  updateInternalUser,
} from '../api/endpoints'
import type {
  Department,
  Designation,
  InternalGroup,
  InternalRole,
  InternalUser,
  InternalUserStatus,
} from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { PERMISSIONS } from '../auth/permissions'
import { Avatar } from '../components/ui/Avatar'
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

const USER_STATUSES: InternalUserStatus[] = ['active', 'inactive', 'suspended']

const userFormSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  email: z.email('Enter a valid email address.'),
  password: z.string().optional(),
  departmentId: z.string().optional(),
  designationId: z.string().optional(),
  status: z.enum(['active', 'inactive', 'suspended']),
  roleIds: z.array(z.string()),
  groupIds: z.array(z.string()),
})

type UserFormValues = z.infer<typeof userFormSchema>

function lookup<T extends { id: string }>(items: T[] | undefined): Map<string, T> {
  return new Map((items ?? []).map((item) => [item.id, item]))
}

export function UsersPage() {
  const { can } = useAuth()
  const { pushToast } = useToast()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<InternalUserStatus | ''>('')
  const [departmentId, setDepartmentId] = useState('')
  const [page, setPage] = useState(1)
  const [formUser, setFormUser] = useState<InternalUser | 'create' | null>(null)
  const [resetUser, setResetUser] = useState<InternalUser | null>(null)
  const [deactivateTarget, setDeactivateTarget] = useState<InternalUser | null>(null)
  const debouncedSearch = useDebouncedValue(search, 300)
  const canManage = can(PERMISSIONS.USERS_MANAGE)

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, status, departmentId])

  const usersQuery = useQuery({
    queryKey: ['users', debouncedSearch, status, departmentId, page],
    queryFn: () =>
      listInternalUsers({
        q: debouncedSearch || undefined,
        status: status || undefined,
        department: departmentId || undefined,
        page,
        limit: 10,
      }),
    placeholderData: keepPreviousData,
  })

  const departmentsQuery = useQuery({
    queryKey: ['departments', 'all'],
    queryFn: listAllDepartments,
    enabled: can(PERMISSIONS.DEPARTMENTS_READ),
    staleTime: 60_000,
  })
  const designationsQuery = useQuery({
    queryKey: ['designations', 'all'],
    queryFn: listAllDesignations,
    enabled: can(PERMISSIONS.DESIGNATIONS_READ),
    staleTime: 60_000,
  })
  const rolesQuery = useQuery({
    queryKey: ['roles', 'all'],
    queryFn: listAllRoles,
    enabled: can(PERMISSIONS.ROLES_READ),
    staleTime: 60_000,
  })
  const groupsQuery = useQuery({
    queryKey: ['groups', 'all'],
    queryFn: listAllGroups,
    enabled: can(PERMISSIONS.GROUPS_READ),
    staleTime: 60_000,
  })

  const departmentMap = useMemo(
    () => lookup(departmentsQuery.data),
    [departmentsQuery.data],
  )
  const designationMap = useMemo(
    () => lookup(designationsQuery.data),
    [designationsQuery.data],
  )
  const roleMap = useMemo(() => lookup(rolesQuery.data), [rolesQuery.data])

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => deactivateInternalUser(id),
    onSuccess: () => {
      pushToast('User deactivated.')
      setDeactivateTarget(null)
      void queryClient.invalidateQueries({ queryKey: ['users'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (error) => pushToast(errorMessage(error), 'error'),
  })

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="People"
        title="Internal users"
        description="Manage staff accounts, organization details, roles, and group access."
        actions={
          canManage ? (
            <Button
              variant="primary"
              icon={<Plus size={16} />}
              onClick={() => setFormUser('create')}
            >
              New user
            </Button>
          ) : null
        }
      />

      <section className="panel">
        <div className="table-toolbar">
          <SearchInput
            placeholder="Search name or email…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="toolbar-filters">
            <select
              className="select toolbar-select"
              value={status}
              onChange={(event) => setStatus(event.target.value as InternalUserStatus | '')}
              aria-label="Filter by status"
            >
              <option value="">All statuses</option>
              {USER_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
            <select
              className="select toolbar-select"
              value={departmentId}
              onChange={(event) => setDepartmentId(event.target.value)}
              aria-label="Filter by department"
            >
              <option value="">All departments</option>
              {(departmentsQuery.data ?? []).map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {usersQuery.isError ? (
          <div className="form-alert">{errorMessage(usersQuery.error)}</div>
        ) : null}

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Organization</th>
                <th>Access</th>
                <th>Status</th>
                <th>Last login</th>
                {canManage ? <th className="align-right">Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {usersQuery.isLoading ? (
                <tr>
                  <td colSpan={canManage ? 6 : 5}>
                    <div className="table-loading">
                      <Spinner />
                    </div>
                  </td>
                </tr>
              ) : usersQuery.data?.data.length ? (
                usersQuery.data.data.map((internalUser) => {
                  const department = internalUser.departmentId
                    ? departmentMap.get(internalUser.departmentId)
                    : null
                  const designation = internalUser.designationId
                    ? designationMap.get(internalUser.designationId)
                    : null
                  const userRoles = internalUser.roleIds
                    .map((id) => roleMap.get(id))
                    .filter((role): role is InternalRole => Boolean(role))
                  const groupCount = internalUser.groupIds.length

                  return (
                    <tr key={internalUser.id}>
                      <td>
                        <div className="table-user">
                          <Avatar name={internalUser.name} size="sm" />
                          <div>
                            <strong>{internalUser.name}</strong>
                            <span>
                              {internalUser.email}
                              {internalUser.googleLinked ? (
                                <span className="inline-icon" title="Google linked">
                                  <Globe2 size={12} />
                                </span>
                              ) : null}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="stacked-cell">
                          <span>{department?.name ?? 'No department'}</span>
                          <span className="muted">
                            {designation?.name ?? 'No designation'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="chip-row">
                          {userRoles.slice(0, 2).map((role) => (
                            <Badge key={role.id} tone={role.isSystem ? 'accent' : 'info'}>
                              {role.code}
                            </Badge>
                          ))}
                          {userRoles.length > 2 ? (
                            <Badge tone="neutral">+{userRoles.length - 2}</Badge>
                          ) : null}
                          {groupCount > 0 ? (
                            <Badge tone="neutral">{groupCount} groups</Badge>
                          ) : null}
                          {userRoles.length === 0 && groupCount === 0 ? (
                            <span className="muted">No access assigned</span>
                          ) : null}
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={internalUser.status} />
                      </td>
                      <td className="muted">{formatDateTime(internalUser.lastLoginAt)}</td>
                      {canManage ? (
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="icon-button"
                              onClick={() => setFormUser(internalUser)}
                              aria-label={`Edit ${internalUser.name}`}
                              title="Edit"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-button"
                              onClick={() => setResetUser(internalUser)}
                              aria-label={`Reset password for ${internalUser.name}`}
                              title="Reset password"
                            >
                              <KeyRound size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-button icon-button-danger"
                              onClick={() => setDeactivateTarget(internalUser)}
                              aria-label={`Deactivate ${internalUser.name}`}
                              title="Deactivate"
                            >
                              <UserX size={15} />
                            </button>
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={canManage ? 6 : 5}>
                    <EmptyState
                      icon={<Users size={22} />}
                      title="No users found"
                      description="Try a different search or add a new internal user."
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {usersQuery.data ? (
          <Pagination meta={usersQuery.data.meta} onPageChange={setPage} />
        ) : null}
      </section>

      {canManage && formUser ? (
        <UserFormModal
          mode={formUser === 'create' ? 'create' : 'edit'}
          user={formUser === 'create' ? null : formUser}
          departments={departmentsQuery.data ?? []}
          designations={designationsQuery.data ?? []}
          roles={rolesQuery.data ?? []}
          groups={groupsQuery.data ?? []}
          onClose={() => setFormUser(null)}
          onSaved={() => {
            setFormUser(null)
            void queryClient.invalidateQueries({ queryKey: ['users'] })
          }}
        />
      ) : null}

      {resetUser ? (
        <ResetPasswordModal
          user={resetUser}
          onClose={() => setResetUser(null)}
          onSaved={() => setResetUser(null)}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        title={`Deactivate ${deactivateTarget?.name ?? 'user'}?`}
        description="They will immediately lose access and any active sessions will stop working."
        confirmLabel="Deactivate user"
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

interface UserFormModalProps {
  mode: 'create' | 'edit'
  user: InternalUser | null
  departments: Department[]
  designations: Designation[]
  roles: InternalRole[]
  groups: InternalGroup[]
  onClose: () => void
  onSaved: () => void
}

function UserFormModal({
  mode,
  user,
  departments,
  designations,
  roles,
  groups,
  onClose,
  onSaved,
}: UserFormModalProps) {
  const { pushToast } = useToast()
  const queryClient = useQueryClient()

  const defaultValues = useMemo<UserFormValues>(
    () => ({
      name: user?.name ?? '',
      email: user?.email ?? '',
      password: '',
      departmentId: user?.departmentId ?? '',
      designationId: user?.designationId ?? '',
      status: user?.status ?? 'active',
      roleIds: user?.roleIds ?? [],
      groupIds: user?.groupIds ?? [],
    }),
    [user],
  )

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues,
  })

  useEffect(() => {
    reset(defaultValues)
  }, [reset, defaultValues])

  const selectedRoles = watch('roleIds')
  const selectedGroups = watch('groupIds')
  const activeRoles = roles.filter((role) => role.status === 'active')
  const activeGroups = groups.filter((group) => group.status === 'active')
  const assignableRoleIds = new Set(activeRoles.map((role) => role.id))
  const assignableGroupIds = new Set(activeGroups.map((group) => group.id))

  const mutation = useMutation({
    mutationFn: async (values: UserFormValues) => {
      if (mode === 'create') {
        if (!values.password || values.password.length < 8) {
          throw new Error('Password must be at least 8 characters.')
        }
        return createInternalUser({
          name: values.name,
          email: values.email,
          password: values.password,
          departmentId: values.departmentId || null,
          designationId: values.designationId || null,
          roleIds: values.roleIds.filter((id) => assignableRoleIds.has(id)),
          groupIds: values.groupIds.filter((id) => assignableGroupIds.has(id)),
          status: values.status,
        })
      }

      if (!user) {
        throw new Error('User not found.')
      }

      return updateInternalUser(user.id, {
        name: values.name,
        email: values.email,
        departmentId: values.departmentId || null,
        designationId: values.designationId || null,
        roleIds: values.roleIds.filter((id) => assignableRoleIds.has(id)),
        groupIds: values.groupIds.filter((id) => assignableGroupIds.has(id)),
        status: values.status,
      })
    },
    onSuccess: () => {
      pushToast(mode === 'create' ? 'User created.' : 'User updated.')
      void queryClient.invalidateQueries({ queryKey: ['users'] })
      onSaved()
    },
  })

  const toggleRole = (role: InternalRole) => {
    if (role.isSystem) {
      return
    }
    setValue(
      'roleIds',
      selectedRoles.includes(role.id)
        ? selectedRoles.filter((id) => id !== role.id)
        : [...selectedRoles, role.id],
      { shouldDirty: true },
    )
  }

  const toggleGroup = (groupId: string) => {
    setValue(
      'groupIds',
      selectedGroups.includes(groupId)
        ? selectedGroups.filter((id) => id !== groupId)
        : [...selectedGroups, groupId],
      { shouldDirty: true },
    )
  }

  return (
    <Modal
      open
      size="xl"
      title={mode === 'create' ? 'New internal user' : `Edit ${user?.name ?? 'user'}`}
      description={
        mode === 'create'
          ? 'Create a staff account and assign its organization and access.'
          : 'Update profile, organization, and access assignments.'
      }
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="user-form"
            variant="primary"
            loading={mutation.isPending}
          >
            {mode === 'create' ? 'Create user' : 'Save changes'}
          </Button>
        </>
      }
    >
      <form id="user-form" className="form-stack" onSubmit={handleSubmit((values) => mutation.mutate(values))}>
        {mutation.isError ? <div className="form-alert">{errorMessage(mutation.error)}</div> : null}

        <div className="form-grid two-columns">
          <Field label="Full name" htmlFor="user-name" error={errors.name?.message} required>
            <input id="user-name" className="input" {...register('name')} />
          </Field>
          <Field label="Work email" htmlFor="user-email" error={errors.email?.message} required>
            <input id="user-email" className="input" type="email" {...register('email')} />
          </Field>
        </div>

        {mode === 'create' ? (
          <Field
            label="Initial password"
            htmlFor="user-password"
            error={errors.password?.message}
            hint="Minimum 8 characters. The user can change it after signing in."
            required
          >
            <input
              id="user-password"
              className="input"
              type="password"
              autoComplete="new-password"
              {...register('password')}
            />
          </Field>
        ) : null}

        <div className="form-grid three-columns">
          <Field label="Department" htmlFor="user-department">
            <select id="user-department" className="select" {...register('departmentId')}>
              <option value="">Unassigned</option>
              {departments
                .filter((department) => department.status === 'active')
                .map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Designation" htmlFor="user-designation">
            <select id="user-designation" className="select" {...register('designationId')}>
              <option value="">Unassigned</option>
              {designations
                .filter((designation) => designation.status === 'active')
                .map((designation) => (
                  <option key={designation.id} value={designation.id}>
                    {designation.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Status" htmlFor="user-status">
            <select id="user-status" className="select" {...register('status')}>
              {USER_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="form-section">
          <div className="form-section-heading">
            <h3>Direct roles</h3>
            <p>System roles are assigned by the bootstrap process only.</p>
          </div>
          <div className="check-grid">
            {activeRoles.map((role) => {
              const checked = selectedRoles.includes(role.id)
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
                    onChange={() => toggleRole(role)}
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

        <div className="form-section">
          <div className="form-section-heading">
            <h3>Groups</h3>
            <p>Permissions from active groups are added to direct roles.</p>
          </div>
          <div className="check-grid">
            {activeGroups.map((group) => (
              <label
                key={group.id}
                className={`check-card ${selectedGroups.includes(group.id) ? 'is-checked' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={selectedGroups.includes(group.id)}
                  onChange={() => toggleGroup(group.id)}
                />
                <span>
                  <strong>{group.name}</strong>
                  <small>
                    {group.code} · {group.roleIds.length} roles
                  </small>
                </span>
              </label>
            ))}
            {activeGroups.length === 0 ? <p className="muted">No groups available.</p> : null}
          </div>
        </div>
      </form>
    </Modal>
  )
}

function ResetPasswordModal({
  user,
  onClose,
  onSaved,
}: {
  user: InternalUser
  onClose: () => void
  onSaved: () => void
}) {
  const { pushToast } = useToast()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async () => {
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await resetInternalUserPassword(user.id, password)
      pushToast(`Password reset for ${user.name}.`)
      onSaved()
    } catch (resetError) {
      setError(errorMessage(resetError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open
      title={`Reset password for ${user.name}`}
      description="Set a new temporary password. Share it with the user securely."
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => void handleSubmit()} loading={submitting}>
            Reset password
          </Button>
        </>
      }
    >
      <div className="form-stack">
        {error ? <div className="form-alert">{error}</div> : null}
        <Field label="New password" htmlFor="reset-password" hint="At least 8 characters.">
          <input
            id="reset-password"
            className="input"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
        <div className="inline-note">
          <ShieldAlert size={16} />
          All active sessions continue until their token expires; the new password is
          required for the next sign-in.
        </div>
      </div>
    </Modal>
  )
}
