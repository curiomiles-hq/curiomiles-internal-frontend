import { useQuery } from '@tanstack/react-query'
import {
  ArrowUpRight,
  BarChart3,
  Boxes,
  BriefcaseBusiness,
  Building2,
  CalendarCheck,
  FileText,
  Handshake,
  Headphones,
  KeyRound,
  MapPin,
  Megaphone,
  Plug,
  Plus,
  Route,
  ShieldCheck,
  Users,
  UsersRound,
  Wallet,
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

interface ServiceModule {
  key: string
  name: string
  description: string
  icon: LucideIcon
  tone: string
  status: 'live' | 'planned'
  to?: string
  permission?: string
}

const SERVICE_MODULES: ServiceModule[] = [
  {
    key: 'dms',
    name: 'Destination Management System',
    description: 'Cities, regions, countries, currencies, maps, and destination records.',
    icon: MapPin,
    tone: 'green',
    status: 'live',
    to: '/destinations',
  },
  {
    key: 'crm',
    name: 'CRM',
    description: 'Leads, customers, enquiries, pipelines, and follow-ups.',
    icon: Users,
    tone: 'coral',
    status: 'live',
    to: '/crm',
    permission: PERMISSIONS.CRM_READ,
  },
  {
    key: 'spd',
    name: 'Sales Performance Dashboard',
    description: 'Sales conversion, booking revenue, destination contribution, and lead management.',
    icon: BarChart3,
    tone: 'blue',
    status: 'live',
    to: '/spd',
    permission: PERMISSIONS.CRM_READ,
  },
  {
    key: 'trips',
    name: 'Trip Catalogue',
    description: 'Trip products, destinations, day-wise itineraries, and inclusions.',
    icon: Route,
    tone: 'gold',
    status: 'live',
    to: '/trips',
    permission: PERMISSIONS.TRIPS_READ,
  },
  {
    key: 'service-inventory',
    name: 'Service Inventory',
    description: 'Stays, transport, vehicles, and activities available for trip building.',
    icon: Boxes,
    tone: 'teal',
    status: 'live',
    to: '/service-inventory',
    permission: PERMISSIONS.SERVICES_READ,
  },
  {
    key: 'cms',
    name: 'CMS',
    description: 'Website pages, content, media, SEO, and publishing.',
    icon: FileText,
    tone: 'gold',
    status: 'planned',
  },
  {
    key: 'bookings',
    name: 'Booking & Reservations',
    description: 'Availability, reservations, confirmations, and trip operations.',
    icon: CalendarCheck,
    tone: 'blue',
    status: 'planned',
  },
  {
    key: 'itineraries',
    name: 'Itinerary Builder',
    description: 'Compose day-by-day trips from destinations and services.',
    icon: Route,
    tone: 'teal',
    status: 'planned',
  },
  {
    key: 'suppliers',
    name: 'Supplier Management',
    description: 'Partners, vendors, contracts, and commercial contacts.',
    icon: Handshake,
    tone: 'violet',
    status: 'planned',
  },
  {
    key: 'finance',
    name: 'Finance & Invoicing',
    description: 'Payments, invoices, margins, and reconciliation.',
    icon: Wallet,
    tone: 'green',
    status: 'planned',
  },
  {
    key: 'analytics',
    name: 'Reports & Analytics',
    description: 'Operational, sales, and destination performance reporting.',
    icon: BarChart3,
    tone: 'blue',
    status: 'planned',
  },
  {
    key: 'marketing',
    name: 'Marketing & Campaigns',
    description: 'Campaigns, audiences, offers, and destination promotion.',
    icon: Megaphone,
    tone: 'coral',
    status: 'planned',
  },
  {
    key: 'support',
    name: 'Customer Support',
    description: 'Support cases, conversations, and post-booking care.',
    icon: Headphones,
    tone: 'gold',
    status: 'planned',
  },
  {
    key: 'access',
    name: 'Team & Access',
    description: 'Users, departments, roles, groups, and permissions.',
    icon: ShieldCheck,
    tone: 'teal',
    status: 'live',
    to: '/access/users',
    permission: PERMISSIONS.USERS_READ,
  },
  {
    key: 'integrations',
    name: 'Integrations & API',
    description: 'Connected services, webhooks, and external data exchange.',
    icon: Plug,
    tone: 'violet',
    status: 'planned',
  },
]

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
      label: 'Destination cities',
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

  const visibleServices = SERVICE_MODULES.filter(
    (service) => !service.permission || can(service.permission),
  )
  const liveServiceCount = visibleServices.filter(
    (service) => service.status === 'live',
  ).length
  const plannedServiceCount = visibleServices.length - liveServiceCount

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow={greeting()}
        title={`${user?.name?.split(' ')[0] ?? 'Team'}’s workspace`}
        description="A live view of the services, people, and access running Curiomiles."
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
                Destination Management System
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

      <section className="panel services-panel">
        <div className="panel-header services-header">
          <div>
            <p className="page-eyebrow">Platform roadmap</p>
            <h2>Curiomiles services</h2>
            <p>Every module planned for the internal operations platform.</p>
          </div>
          <div className="service-summary">
            <Badge tone="success">{liveServiceCount} live</Badge>
            <Badge tone="neutral">{plannedServiceCount} planned</Badge>
          </div>
        </div>

        <div className="service-grid">
          {visibleServices.map((service) => {
            const ServiceIcon = service.icon
            const cardContent = (
              <>
                <div className="service-card-top">
                  <span className="service-icon">
                    <ServiceIcon size={18} />
                  </span>
                  <Badge tone={service.status === 'live' ? 'success' : 'neutral'}>
                    {service.status === 'live' ? 'Live' : 'Planned'}
                  </Badge>
                </div>
                <strong>{service.name}</strong>
                <p>{service.description}</p>
                <span className="service-card-footer">
                  {service.status === 'live' ? (
                    <>
                      Open module <ArrowUpRight size={12} />
                    </>
                  ) : (
                    'Coming soon'
                  )}
                </span>
              </>
            )

            return service.to ? (
              <Link
                to={service.to}
                key={service.key}
                className={`service-card tone-${service.tone} is-live`}
              >
                {cardContent}
              </Link>
            ) : (
              <article
                key={service.key}
                className={`service-card tone-${service.tone} is-planned`}
              >
                {cardContent}
              </article>
            )
          })}
        </div>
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
