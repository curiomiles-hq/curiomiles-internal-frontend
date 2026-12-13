import {
  BadgeCheck,
  BarChart3,
  Boxes,
  BriefcaseBusiness,
  Building2,
  CalendarRange,
  Handshake,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Route,
  ShieldCheck,
  Users,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'

import { PERMISSIONS } from '../../auth/permissions'
import { useAuth } from '../../auth/AuthContext'
import { Avatar } from '../ui/Avatar'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  permission?: string
  end?: boolean
}

interface NavSection {
  label: string
  items: NavItem[]
}

const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Workspace',
    items: [
      { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/destinations', label: 'DMS', icon: MapPin },
      { to: '/crm', label: 'CRM', icon: Handshake, permission: PERMISSIONS.CRM_READ },
      {
        to: '/spd',
        label: 'SPD',
        icon: BarChart3,
        permission: PERMISSIONS.CRM_READ,
      },
      {
        to: '/trips',
        label: 'Trip Catalogue',
        icon: Route,
        permission: PERMISSIONS.TRIPS_READ,
      },
      {
        to: '/departures',
        label: 'Departures & Costing',
        icon: CalendarRange,
        permission: PERMISSIONS.TRIPS_READ,
      },
      {
        to: '/service-inventory',
        label: 'Service Inventory',
        icon: Boxes,
        permission: PERMISSIONS.SERVICES_READ,
      },
    ],
  },
  {
    label: 'People',
    items: [
      {
        to: '/access/users',
        label: 'Users',
        icon: Users,
        permission: PERMISSIONS.USERS_READ,
      },
      {
        to: '/access/departments',
        label: 'Departments',
        icon: Building2,
        permission: PERMISSIONS.DEPARTMENTS_READ,
      },
      {
        to: '/access/designations',
        label: 'Designations',
        icon: BriefcaseBusiness,
        permission: PERMISSIONS.DESIGNATIONS_READ,
      },
    ],
  },
  {
    label: 'Access control',
    items: [
      {
        to: '/access/roles',
        label: 'Roles',
        icon: ShieldCheck,
        permission: PERMISSIONS.ROLES_READ,
      },
      {
        to: '/access/groups',
        label: 'Groups',
        icon: UsersRound,
        permission: PERMISSIONS.GROUPS_READ,
      },
    ],
  },
]

const PAGE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/destinations': 'Destination Management System',
  '/crm': 'CRM',
  '/spd': 'Sales Performance Dashboard',
  '/trips': 'Trip Catalogue',
  '/departures': 'Departures & Costing',
  '/service-inventory': 'Service Inventory',
  '/access/users': 'Internal users',
  '/access/departments': 'Departments',
  '/access/designations': 'Designations',
  '/access/roles': 'Roles & permissions',
  '/access/groups': 'Groups',
}

export function AppShell() {
  const { user, roles, groups, permissions, can, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  useEffect(() => {
    setSidebarOpen(false)
    setUserMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false)
        setUserMenuOpen(false)
      }
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [])

  const pageTitle = location.pathname.startsWith('/crm/leads/')
    ? 'Lead workspace'
    : location.pathname.startsWith('/trips')
      ? 'Trip Catalogue'
      : (PAGE_TITLES[location.pathname] ?? 'Curiomiles')
  const isSuperAdmin = permissions.includes('*')

  const handleSignOut = () => {
    signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'is-visible' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside
        id="app-sidebar"
        className={`sidebar ${sidebarOpen ? 'is-open' : ''}`}
        onMouseEnter={() => setSidebarOpen(true)}
        onMouseLeave={() => setSidebarOpen(false)}
        onFocusCapture={() => setSidebarOpen(true)}
      >
        <div className="brand">
          <span className="brand-mark">C</span>
          <span className="brand-copy">
            <strong>Curiomiles</strong>
            <span>Internal tools</span>
          </span>
          <button
            type="button"
            className="icon-button sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_SECTIONS.map((section) => {
            const visibleItems = section.items.filter(
              (item) => !item.permission || can(item.permission),
            )
            if (visibleItems.length === 0) {
              return null
            }

            return (
              <div className="nav-section" key={section.label}>
                <p className="nav-section-label">{section.label}</p>
                {visibleItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setSidebarOpen(false)}
                      title={item.label}
                      aria-label={item.label}
                      className={({ isActive }) =>
                        `nav-item ${isActive ? 'is-active' : ''}`
                      }
                    >
                      <Icon size={18} />
                      <span>{item.label}</span>
                    </NavLink>
                  )
                })}
              </div>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-identity">
            <Avatar name={user?.name ?? 'User'} size="sm" />
            <div>
              <strong>{user?.name ?? 'Internal user'}</strong>
              <span>{user?.email ?? ''}</span>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-signout"
            onClick={handleSignOut}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={16} />
            <span>Sign out</span>
          </button>
          <p className="sidebar-version">Curiomiles internal · v0.1</p>
        </div>
      </aside>

      <div className="app-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-button menu-button"
              onClick={() => setSidebarOpen(true)}
              onMouseEnter={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              aria-expanded={sidebarOpen}
              aria-controls="app-sidebar"
            >
              <Menu size={20} />
            </button>
            <div>
              <p className="topbar-eyebrow">Internal workspace</p>
              <h2>{pageTitle}</h2>
            </div>
          </div>
          <div className="topbar-right">
            {isSuperAdmin ? (
              <span className="super-admin-pill">
                <KeyRound size={14} />
                Super admin
              </span>
            ) : null}
            <div className="user-menu">
              <button
                type="button"
                className="user-menu-trigger"
                onClick={() => setUserMenuOpen((open) => !open)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
              >
                <Avatar name={user?.name ?? 'User'} size="sm" />
                <span className="user-menu-name">{user?.name}</span>
              </button>
              {userMenuOpen ? (
                <div className="user-menu-panel" role="menu">
                  <div className="user-menu-header">
                    <strong>{user?.name}</strong>
                    <span>{user?.email}</span>
                    <div className="user-menu-meta">
                      {roles.slice(0, 2).map((role) => (
                        <span key={role.id} className="mini-chip">
                          {role.code}
                        </span>
                      ))}
                      {groups.length > 0 ? (
                        <span className="mini-chip">{groups.length} groups</span>
                      ) : null}
                    </div>
                  </div>
                  <button type="button" onClick={handleSignOut} role="menuitem">
                    <LogOut size={15} />
                    Sign out
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export function BrandIcon({ size = 20 }: { size?: number }) {
  return <BadgeCheck size={size} aria-hidden="true" />
}
