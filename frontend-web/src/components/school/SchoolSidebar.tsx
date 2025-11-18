'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, User, Menu, X, ChevronRight, UserCircle } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { usePermissions } from '@/lib/permissions';
import { navigationConfig, filterNavByPermissions } from '@/lib/navigation-config';
import { toast } from 'sonner';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';

interface UserData {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { permissions, isSuperAdmin, loading } = usePermissions();
  const { branding, loading: brandingLoading } = useTheme();
  const [filteredNav, setFilteredNav] = useState<any[]>([]);
  const [user, setUser] = useState<UserData | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickLinksExpanded, setQuickLinksExpanded] = useState(true);

  useEffect(() => {
    // Load user data
    const userStr = sessionStorage.getItem('user');
    if (userStr) {
      try {
        setUser(JSON.parse(userStr));
      } catch (e) {
        console.error('Failed to parse user data:', e);
      }
    }
  }, []);

  useEffect(() => {
    if (!loading) {
      const filtered = filterNavByPermissions(navigationConfig, permissions, isSuperAdmin);
      setFilteredNav(filtered);
    }
  }, [permissions, isSuperAdmin, loading]);

  const pathParts = pathname.split('/');
  const currentSection = pathParts[2];

  const currentMenu = filteredNav.find(item => {
    if (item.href.includes(currentSection)) return true;
    if (item.children) {
      return item.children.some((child: any) => pathname.startsWith(child.href));
    }
    return false;
  });

  if (!currentMenu || pathname === '/school/home' || pathname === '/school/dashboard') {
    return null;
  }

  const menuItems = currentMenu.children || [];
  const otherSections = filteredNav.filter(item => item.name !== currentMenu.name);

  const handleLogout = () => {
    sessionStorage.clear();
    toast.success('Logged out successfully');
    router.push('/school/portal');
  };

  // Sidebar content component (reused for both desktop and mobile)
  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="h-full flex flex-col">
      <div className="flex-1 p-3 overflow-y-auto">
        {/* Section Header */}
        <div className="mb-4">
          <div className="flex items-center gap-2 px-2 py-1.5">
            <currentMenu.icon className="w-5 h-5" />
            <span className="text-base font-semibold">{currentMenu.name}</span>
          </div>
        </div>

        {/* Menu Items */}
        <nav className="space-y-0.5">
          {menuItems.map((item: any) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={isMobile ? () => setMobileOpen(false) : undefined}
                className={cn(
                  'flex items-center gap-2 px-2 py-2 rounded-md text-sm transition-all',
                  isActive
                    ? 'bg-white/20 text-white font-medium shadow-sm'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                )}
              >
                <div
                  className={cn(
                    'w-1 h-1 rounded-full',
                    isActive ? 'bg-white' : 'bg-white/40'
                  )}
                />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Other Sections - Collapsible */}
        {otherSections.length > 0 && (
          <div className="mt-6 pt-4 border-t border-white/20">
            <Collapsible
              open={quickLinksExpanded}
              onOpenChange={setQuickLinksExpanded}
            >
              <CollapsibleTrigger className="flex items-center justify-between w-full px-2 py-1.5 text-xs uppercase text-white/60 font-semibold hover:text-white/80 transition-colors">
                Quick Links
                <ChevronRight
                  className={cn(
                    'w-3 h-3 transition-transform',
                    quickLinksExpanded && 'rotate-90'
                  )}
                />
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-1 space-y-0.5">
                {otherSections.slice(0, 5).map((menu: any) => {
                  const Icon = menu.icon;
                  const mainHref = menu.children?.[0]?.href || menu.href;

                  return (
                    <Link
                      key={menu.href}
                      href={mainHref}
                      onClick={isMobile ? () => setMobileOpen(false) : undefined}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-md text-xs text-white/70 hover:bg-white/10 hover:text-white transition-all"
                    >
                      {Icon && <Icon className="w-3.5 h-3.5" />}
                      <span>{menu.name}</span>
                    </Link>
                  );
                })}

                {/* Profile Link */}
                <Link
                  href="/school/profile"
                  onClick={isMobile ? () => setMobileOpen(false) : undefined}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-md text-xs text-white/70 hover:bg-white/10 hover:text-white transition-all"
                >
                  <UserCircle className="w-3.5 h-3.5" />
                  <span>Profile</span>
                </Link>
              </CollapsibleContent>
            </Collapsible>
          </div>
        )}
      </div>

      {/* User Info & Logout - Bottom Section */}
      <div className="mt-auto border-t border-white/20 p-3 bg-black/10">
        {user && (
          <Link
            href="/school/profile"
            onClick={isMobile ? () => setMobileOpen(false) : undefined}
            className="mb-2 block hover:bg-white/10 rounded-md transition-all"
          >
            <div className="flex items-center gap-2 px-2 py-1.5">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold text-xs"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
              >
                {user.first_name?.[0]}{user.last_name?.[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {user.first_name} {user.last_name}
                </p>
                <p className="text-[10px] text-white/70 truncate capitalize">
                  {user.role}
                </p>
              </div>
            </div>
          </Link>
        )}

        <button
          onClick={() => {
            handleLogout();
            if (isMobile) setMobileOpen(false);
          }}
          className="flex items-center gap-2 w-full px-2 py-2 rounded-md text-sm text-white/90 hover:bg-white/10 transition-all"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  if (loading || brandingLoading) {
    return (
      <>
        {/* Desktop Loading Skeleton */}
        <aside
          className="hidden lg:block w-56 h-full flex-shrink-0 text-white"
          style={{ backgroundColor: branding.primary_color }}
        >
          <div className="p-3 space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-9 bg-white/10 rounded animate-pulse" />
            ))}
          </div>
        </aside>

        {/* Mobile Toggle Button Loading */}
        <div className="lg:hidden flex-shrink-0">
          <div className="fixed bottom-4 right-4 z-40">
            <div className="w-12 h-12 rounded-full bg-gray-200 animate-pulse" />
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:block w-56 h-full flex-shrink-0 text-white"
        style={{ backgroundColor: branding.primary_color }}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Toggle Button & Sheet */}
      <div className="lg:hidden flex-shrink-0">
        {/* Floating Toggle Button */}
        <button
          onClick={() => setMobileOpen(true)}
          className="fixed bottom-4 right-4 z-40 p-3 rounded-full shadow-lg transition-all hover:scale-110 active:scale-95"
          style={{ backgroundColor: branding.primary_color }}
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5 text-white" />
        </button>

        {/* Mobile Sheet */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent
            side="left"
            className="w-64 p-0 border-0"
            style={{ backgroundColor: branding.primary_color }}
          >
            <div className="text-white h-full">
              <SheetHeader className="px-3 py-4 border-b border-white/20">
                <SheetTitle className="text-white text-left flex items-center gap-2">
                  <currentMenu.icon className="w-5 h-5" />
                  Menu
                </SheetTitle>
              </SheetHeader>
              <div className="h-[calc(100%-4rem)]">
                <SidebarContent isMobile />
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}