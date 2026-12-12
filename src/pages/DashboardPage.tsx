import { useQuery } from '@tanstack/react-query'
import {
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  KeyRound,
  MapPin,
  Plus,
  ShieldCheck,
  Users,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import {
  listCities,
  listDepartments,
  listDesignations,
  listInternalGroups,
  listInternalRoles,
  listInternalUsers,
} from '../api/endpoints'
import type { InternalUser } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { PERMISSIONS } from '../auth/permissions'
import { Avatar } from '../components/ui/Avatar'
import { Badge, StatusBadge } from '../components/ui/Badge'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { Spinner } from '../components/ui/Spinner'
import { formatDateTime } from '../utils/format'

interface StatCard {
  key: string
  label: string
  value: number | undefined
  icon: LucideIcon
  to: string
  tone: string
  permission?: string
}

function greeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) {
    return 'Good morning'
  }
  if (hour < 18) {
    return 'Good afternoon'
  }
  return 'Good evening'
}

export function DashboardPage() {
  const { user, roles, groups, permissions, can } = useAuth()

  const usersQuery = useQuery({
    queryKey: ['dashboard', 'users'],
    queryFn: () => listInternalUsers({ page: 1, limit: 1 }),
    enabled: can(PERMISSIONS.USERS_READ),
  })
  const departmentsQuery = useQuery({
    queryKey: ['dashboard', 'departments'],
    queryFn: () => listDepartments({ page: 1, limit: 1 }),
    enabled: can(PERMISSIONS.DEPARTMENTS_READ),
  })
  const designationsQuery = useQuery({
    queryKey: ['dashboard', 'designations'],
    queryFn: () => listDesignations({ page: 1, limit: 1 }),
    enabled: can(PERMISSIONS.DESIGNATIONS_READ),
  })
  const rolesQuery = useQuery({
    queryKey: ['dashboard', 'roles'],
    queryFn: () => listInternalRoles({ page: 1, limit: 1 }),
    enabled: can(PERMISSIONS.ROLES_READ),
  })
  const groupsQuery = useQuery({
    queryKey: ['dashboard', 'groups'],
    queryFn: () => listInternalGroups({ page: 1, limit: 1 }),
    enabled: can(PERMISSIONS.GROUPS_READ),
  })
  const destinationsQuery = useQuery({
    queryKey: ['dashboard', 'cities'],
    queryFn: () => listCities({ page: 1, limit: 5 }),
  })
  const recentUsersQuery = useQuery({
    queryKey: ['dashboard', 'recent-users'],
    queryFn: () => listInternalUsers({ page: 1, limit: 5 }),
    enabled: can(PERMISSIONS.USERS_READ),
  })

  const stats: StatCard[] = [
    {
      key: 'users',
      label: 'Internal users',
      value: usersQuery.data?.meta.total,
      icon: Users,
      to: '/access/users',
      tone: 'coral',
      permission: PERMISSIONS.USERS_READ,
    },
    {
      key: 'departments',
      label: 'Departments',
      value: departmentsQuery.data?.meta.total,
      icon: Building2,
      to: '/access/departments',
      tone: 'teal',
      permission: PERMISSIONS.DEPARTMENTS_READ,
    },
    {
      key: 'designations',
      label: 'Designations',
      value: designationsQuery.data?.meta.total,
      icon: BriefcaseBusiness,
      to: '/access/designations',
      tone: 'gold',
      permission: PERMISSIONS.DESIGNATIONS_READ,
    },
    {
      key: 'roles',
      label: 'Roles',
      value: rolesQuery.data?.meta.total,
      icon: ShieldCheck,
      to: '/access/roles',
      tone: 'violet',
      permission: PERMISSIONS.ROLES_READ,
    },
    {
      key: 'groups',
      label: 'Groups',
      value: groupsQuery.data?.meta.total,
      icon: UsersRound,
      to: '/access/groups',
      tone: 'blue',
      permission: PERMISSIONS.GROUPS_READ,
    },
    {
      key: 'destinations',
      label: 'Destinations',
      value: destinationsQuery.data?.meta.total,
      icon: MapPin,
      to: '/destinations',
      tone: 'green',
    },
  ].filter((stat) => !stat.permission || can(stat.permission))

  const writableStats = stats.filter((stat) => {
    if (stat.key === 'destinations') {
      return true
    }
    const managePermission = `internal.${stat.key}.manage`
    return can(managePermission)
  })

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow={greeting()}
        title={`${user?.name?.split(' ')[0] ?? 'Team'}’s workspace`}
        description="A live view of the people, access, and destinations running Curiomiles."
        actions={
          writableStats.length > 0 ? (
            <div className="header-actions">
              {can(PERMISSIONS.USERS_MANAGE) ? (
                <Link to="/access/users" className="btn btn-primary btn-md">
                  <Plus size={16} />
                  Add user
                </Link>
              ) : null}
              <Link to="/destinations" className="btn btn-secondary btn-md">
                <MapPin size={16} />
                Destinations
              </Link>
            </div>
          ) : null
        }
      />

      <section className="stat-grid">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Link to={stat.to} className={`stat-card tone-${stat.tone}`} key={stat.key}>
              <div className="stat-card-top">
                <span className="stat-icon">
                  <Icon size={19} />
                </span>
                <ArrowUpRight size={16} className="stat-arrow" />
              </div>
              <p>{stat.label}</p>
              <strong>
                {stat.value === undefined ? (
                  <Spinner size="sm" label={`Loading ${stat.label}`} />
                ) : (
                  stat.value.toLocaleString()
                )}
              </strong>
            </Link>
          )
        })}
      </section>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Explore destinations</h2>
              <p>A sample of the cities available in the geographic dataset.</p>
            </div>
            <Link to="/destinations" className="text-link">
              View all <ArrowUpRight size={14} />
            </Link>
          </div>

          {destinationsQuery.isLoading ? (
            <div className="panel-loading">
              <Spinner />
            </div>
          ) : destinationsQuery.data?.data.length ? (
            <div className="destination-list">
              {destinationsQuery.data.data.map((city) => (
                <Link to="/destinations" key={city.id} className="destination-list-item">
                  <span className="destination-pin">
                    <MapPin size={16} />
                  </span>
                  <span className="destination-list-copy">
                    <strong>{city.name}</strong>
                    <span>
                      {city.country} · {city.region}
                    </span>
                  </span>
                  <span className="destination-list-meta">
                    <Badge tone={city.source === 'custom' ? 'accent' : 'neutral'}>
                      {city.source === 'custom' ? 'Custom' : 'Reference'}
                    </Badge>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<MapPin size={22} />}
              title="No cities available"
              description="Seed or import the geographic reference data to browse destinations."
            />
          )}
        </section>

        <section className="panel access-panel">
          <div className="panel-header">
            <div>
              <h2>Your access</h2>
              <p>The roles and groups currently applied to your account.</p>
            </div>
            <span className="panel-icon">
              <KeyRound size={18} />
            </span>
          </div>

          <div className="access-summary">
            <div>
              <span className="access-label">Roles</span>
              <div className="chip-row">
                {roles.length ? (
                  roles.map((role) => (
                    <Badge key={role.id} tone={role.isSystem ? 'accent' : 'info'}>
                      {role.code}
                    </Badge>
                  ))
                ) : (
                  <span className="muted">No direct roles</span>
                )}
              </div>
            </div>
            <div>
              <span className="access-label">Groups</span>
              <div className="chip-row">
                {groups.length ? (
                  groups.map((group) => (
                    <Badge key={group.id} tone="neutral">
                      {group.code}
                    </Badge>
                  ))
                ) : (
                  <span className="muted">No groups</span>
                )}
              </div>
            </div>
            <div className="access-permissions">
              <span className="access-label">Effective permissions</span>
              <strong>
                {permissions.includes('*') ? 'All permissions' : permissions.length}
              </strong>
              <span className="muted">
                {permissions.includes('*')
                  ? 'Wildcard super-admin access'
                  : 'Across internal users, organization, and policy'}
              </span>
            </div>
          </div>
        </section>
      </div>

      {can(PERMISSIONS.USERS_READ) ? (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Newest team members</h2>
              <p>Internal accounts created most recently.</p>
            </div>
            <Link to="/access/users" className="text-link">
              Manage users <ArrowUpRight size={14} />
            </Link>
          </div>

          {recentUsersQuery.isLoading ? (
            <div className="panel-loading">
              <Spinner />
            </div>
          ) : recentUsersQuery.data?.data.length ? (
            <div className="recent-users">
              {recentUsersQuery.data.data.map((internalUser: InternalUser) => (
                <div className="recent-user" key={internalUser.id}>
                  <Avatar name={internalUser.name} size="sm" />
                  <div>
                    <strong>{internalUser.name}</strong>
                    <span>{internalUser.email}</span>
                  </div>
                  <div className="recent-user-meta">
                    <StatusBadge status={internalUser.status} />
                    <time>Joined {formatDateTime(internalUser.createdAt)}</time>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Users size={22} />}
              title="No internal users"
              description="Add your first team member to get started."
            />
          )}
        </section>
      ) : null}
    </div>
  )
}
