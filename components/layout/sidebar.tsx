'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  BarChart3,
  FileText,
  History,
  Settings,
  UserCog,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Cog,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ROUTES, PERMISSIONS } from '@/lib/constants';

interface NavigationItem {
  title: string;
  href: string;
  icon: React.ElementType;
  permission?: string;
  badge?: string;
  children?: NavigationItem[];
}

interface SidebarProps {
  isOpen?: boolean;
  onToggle?: () => void;
  userPermissions?: string[];
  className?: string;
}

const navigationItems: NavigationItem[] = [
  {
    title: 'Dashboard',
    href: ROUTES.DASHBOARD,
    icon: LayoutDashboard,
    permission: PERMISSIONS.VIEW_DASHBOARD,
  },
  {
    title: 'Attendance',
    href: ROUTES.ATTENDANCE,
    icon: CheckSquare,
    permission: PERMISSIONS.MARK_ATTENDANCE,
  },
  {
    title: 'Members',
    href: ROUTES.MEMBERS,
    icon: Users,
    permission: PERMISSIONS.MANAGE_MEMBERS,
  },
  {
    title: 'Analytics',
    href: ROUTES.ANALYTICS,
    icon: BarChart3,
    permission: PERMISSIONS.VIEW_ANALYTICS,
  },
  {
    title: 'Reports',
    href: ROUTES.REPORTS,
    icon: FileText,
    permission: PERMISSIONS.GENERATE_REPORTS,
  },
  {
    title: 'History',
    href: ROUTES.HISTORY,
    icon: History,
    permission: PERMISSIONS.VIEW_HISTORY,
  },
  {
    title: 'Admin',
    href: ROUTES.ADMIN,
    icon: Settings,
    permission: PERMISSIONS.ADMIN_PANEL,
    badge: 'Admin',
    children: [
      {
        title: 'Data Integrity',
        href: ROUTES.DATA_INTEGRITY,
        icon: ShieldCheck,
        permission: PERMISSIONS.ADMIN_PANEL,
      },
    ],
  },
  {
    title: 'Settings',
    href: ROUTES.SETTINGS,
    icon: Cog,
    children: [
      {
        title: 'Preferences',
        href: ROUTES.PREFERENCES,
        icon: Settings,
      },
    ],
  },
  {
    title: 'Users',
    href: ROUTES.USERS,
    icon: UserCog,
    permission: 'super_admin_only',
    badge: 'Super Admin',
  },
];

export function Sidebar({ 
  isOpen = true, 
  onToggle, 
  userPermissions = [],
  className 
}: SidebarProps) {
  const pathname = usePathname();

  const hasPermission = (permission?: string) => {
    if (!permission) return true;
    if (permission === 'super_admin_only') return userPermissions.includes('super_admin');
    return userPermissions.includes('all') || userPermissions.includes(permission);
  };

  const filteredNavItems = navigationItems.filter(item => hasPermission(item.permission));

  return (
    <div
      className={cn(
        'flex h-full flex-col border-r bg-background transition-all duration-300',
        isOpen ? 'w-64' : 'w-16',
        className
      )}
    >
      {/* Sidebar Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b">
        {isOpen && (
          <div className="flex items-center space-x-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <span className="text-sm font-bold">CA</span>
            </div>
            <span className="font-semibold">Church Attendance</span>
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggle}
          className="h-8 w-8"
        >
          {isOpen ? (
            <ChevronLeft className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-2">
        {filteredNavItems.map((item) => (
          <NavigationLink
            key={item.href}
            item={item}
            isActive={pathname === item.href || pathname.startsWith(item.href + '/')}
            isCollapsed={!isOpen}
          />
        ))}
      </nav>

      {/* Sidebar Footer */}
      <div className="border-t p-2">
        <div className={cn(
          'flex items-center space-x-2 rounded-md p-2 text-sm',
          !isOpen && 'justify-center'
        )}>
          {isOpen ? (
            <div className="text-muted-foreground">
              <p className="text-xs">Version 1.0.0</p>
            </div>
          ) : (
            <div className="h-2 w-2 rounded-full bg-green-500" />
          )}
        </div>
      </div>
    </div>
  );
}

interface NavigationLinkProps {
  item: NavigationItem;
  isActive: boolean;
  isCollapsed: boolean;
}

function NavigationLink({ item, isActive, isCollapsed }: NavigationLinkProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const pathname = usePathname();
  const Icon = item.icon;
  
  const hasChildren = item.children && item.children.length > 0;
  const isChildActive = hasChildren && item.children.some(child => 
    pathname === child.href || pathname.startsWith(child.href + '/')
  );

  const handleClick = (e: React.MouseEvent) => {
    if (hasChildren && !isCollapsed) {
      e.preventDefault();
      setIsExpanded(!isExpanded);
    }
  };

  return (
    <div>
      <Link href={item.href} onClick={handleClick}>
        <div
          className={cn(
            'flex items-center space-x-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground',
            isActive || isChildActive
              ? 'bg-accent text-accent-foreground'
              : 'text-muted-foreground',
            isCollapsed && 'justify-center px-2'
          )}
        >
          <Icon className="h-5 w-5 flex-shrink-0" />
          {!isCollapsed && (
            <>
              <span className="flex-1">{item.title}</span>
              <div className="flex items-center gap-2">
                {item.badge && (
                  <Badge variant="secondary" className="text-xs">
                    {item.badge}
                  </Badge>
                )}
                {hasChildren && (
                  <div className="ml-auto">
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </Link>
      
      {/* Sub-navigation */}
      {hasChildren && !isCollapsed && isExpanded && (
        <div className="ml-6 space-y-1 border-l border-border pl-4 my-2">
          {item.children.map((child) => (
            <Link key={child.href} href={child.href}>
              <div
                className={cn(
                  'flex items-center space-x-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground',
                  pathname === child.href || pathname.startsWith(child.href + '/')
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground'
                )}
              >
                <child.icon className="h-4 w-4 flex-shrink-0" />
                <span className="flex-1">{child.title}</span>
                {child.badge && (
                  <Badge variant="secondary" className="text-xs">
                    {child.badge}
                  </Badge>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}