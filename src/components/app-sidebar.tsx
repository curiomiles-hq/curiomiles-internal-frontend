import {
  BedDouble,
  Bookmark,
  Briefcase,
  Building2,
  BusFront,
  ChevronDown,
  Compass,
  House,
  Images,
  LayoutDashboard,
  Map,
  MapPin,
  Package,
  PackageOpen,
  Settings2,
  ShieldCheck,
  Tags,
  Upload,
  Users,
} from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'

import { useAuth } from '@/auth/auth-context'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import type { PermissionKey } from '@/pages/access/access-data'

interface SidebarLinkItem {
  title: string
  to: string
  icon: typeof House
  permission: PermissionKey
}

const supplyItems: SidebarLinkItem[] = [
  {
    title: 'Stays',
    to: '/supply/stays',
    icon: BedDouble,
    permission: 'supply.stays',
  },
  {
    title: 'Transport',
    to: '/supply/transport',
    icon: BusFront,
    permission: 'supply.transport',
  },
  {
    title: 'Activities',
    to: '/supply/activities',
    icon: Compass,
    permission: 'supply.activities',
  },
  {
    title: 'Supply Options',
    to: '/supply/options',
    icon: Settings2,
    permission: 'supply.options',
  },
]

const destinationItems: SidebarLinkItem[] = [
  {
    title: 'Overview',
    to: '/destination',
    icon: LayoutDashboard,
    permission: 'destination.read',
  },
  {
    title: 'Explore',
    to: '/destination/explore',
    icon: Compass,
    permission: 'destination.read',
  },
  {
    title: 'All Places',
    to: '/destination/places',
    icon: MapPin,
    permission: 'destination.read',
  },
  {
    title: 'My Destinations',
    to: '/destination/my-destinations',
    icon: Bookmark,
    permission: 'destination.read',
  },
  {
    title: 'Categories',
    to: '/destination/categories',
    icon: Tags,
    permission: 'destination.read',
  },
  {
    title: 'Import Management',
    to: '/destination/imports',
    icon: Upload,
    permission: 'destination.import.manage',
  },
]

const accessItems: SidebarLinkItem[] = [
  {
    title: 'Departments',
    to: '/access/departments',
    icon: Building2,
    permission: 'access.departments',
  },
  {
    title: 'Designations',
    to: '/access/designations',
    icon: Briefcase,
    permission: 'access.designations',
  },
  {
    title: 'Permissions',
    to: '/access/permissions',
    icon: ShieldCheck,
    permission: 'access.permissions',
  },
]

export function AppSidebar() {
  const { pathname } = useLocation()
  const { can } = useAuth()
  const { isMobile, setOpen } = useSidebar()
  const isHome = pathname === '/'
  const canViewMedia = can('media.manage')
  const canViewProducts = can('product.manage')
  const canViewUsers = can('users.view')
  const visibleSupplyItems = supplyItems.filter((item) => can(item.permission))
  const visibleDestinationItems = destinationItems.filter((item) =>
    can(item.permission),
  )
  const visibleAccessItems = accessItems.filter((item) => can(item.permission))
  const isSupplyActive = supplyItems.some((item) =>
    pathname.startsWith(item.to),
  )
  const isDestinationActive =
    pathname === '/destination' || pathname.startsWith('/destination/')
  const isAccessActive = accessItems.some((item) =>
    pathname.startsWith(item.to),
  )

  return (
    <Sidebar
      collapsible="icon"
      onMouseEnter={() => {
        if (!isMobile) setOpen(true)
      }}
      onMouseLeave={() => {
        if (!isMobile) setOpen(false)
      }}
    >
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="Curiomiles Internal">
              <NavLink to="/">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground">
                  C
                </span>
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="truncate text-sm font-semibold">
                    Curiomiles
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    Internal tools
                  </span>
                </span>
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isHome} tooltip="Home">
                  <NavLink to="/" end>
                    <House />
                    <span>Home</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {visibleSupplyItems.length > 0 ? (
                <Collapsible
                  defaultOpen={isSupplyActive}
                  className="group/collapsible"
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton
                        tooltip="Supply"
                        isActive={isSupplyActive}
                      >
                        <PackageOpen />
                        <span>Supply</span>
                        <ChevronDown className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {visibleSupplyItems.map((item) => {
                          const Icon = item.icon
                          return (
                            <SidebarMenuSubItem key={item.to}>
                              <SidebarMenuSubButton
                                asChild
                                isActive={pathname === item.to}
                              >
                                <NavLink to={item.to}>
                                  <Icon />
                                  <span>{item.title}</span>
                                </NavLink>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          )
                        })}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              ) : null}

              {visibleDestinationItems.length > 0 ? (
                <Collapsible
                  defaultOpen={isDestinationActive}
                  className="group/destination"
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton
                        tooltip="Destination"
                        isActive={isDestinationActive}
                      >
                        <Map />
                        <span>Destination</span>
                        <ChevronDown className="ml-auto transition-transform duration-200 group-data-[state=open]/destination:rotate-180" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {visibleDestinationItems.map((item) => {
                          const Icon = item.icon
                          return (
                            <SidebarMenuSubItem key={item.to}>
                              <SidebarMenuSubButton
                                asChild
                                isActive={
                                  item.to === '/destination'
                                    ? pathname === '/destination'
                                    : pathname === item.to
                                }
                              >
                                <NavLink
                                  to={item.to}
                                  end={item.to === '/destination'}
                                >
                                  <Icon />
                                  <span>{item.title}</span>
                                </NavLink>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          )
                        })}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              ) : null}

              {canViewMedia ? (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname.startsWith('/media')}
                    tooltip="Media"
                  >
                    <NavLink to="/media">
                      <Images />
                      <span>Media</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ) : null}

              {canViewProducts ? (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === '/products' || pathname.startsWith('/products/')}
                    tooltip="Product"
                  >
                    <NavLink to="/products">
                      <Package />
                      <span>Product</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ) : null}

              {canViewUsers ? (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname.startsWith('/users')}
                    tooltip="Users"
                  >
                    <NavLink to="/users">
                      <Users />
                      <span>Users</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ) : null}

              {visibleAccessItems.length > 0 ? (
                <Collapsible
                  defaultOpen={isAccessActive}
                  className="group/access"
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton
                        tooltip="Access Control"
                        isActive={isAccessActive}
                      >
                        <ShieldCheck />
                        <span>Access Control</span>
                        <ChevronDown className="ml-auto transition-transform duration-200 group-data-[state=open]/access:rotate-180" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {visibleAccessItems.map((item) => {
                          const Icon = item.icon
                          return (
                            <SidebarMenuSubItem key={item.to}>
                              <SidebarMenuSubButton
                                asChild
                                isActive={pathname === item.to}
                              >
                                <NavLink to={item.to}>
                                  <Icon />
                                  <span>{item.title}</span>
                                </NavLink>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          )
                        })}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              ) : null}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  )
}
