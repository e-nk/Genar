'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, User } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { usePermissions } from '@/lib/permissions';
import { navigationConfig, filterNavByPermissions } from '@/lib/navigation-config';
import { toast } from 'sonner';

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

  if (loading || brandingLoading) {
    return (
      <aside
        className="w-64 min-h-[calc(100vh-5rem)] sticky top-20 text-white"
        style={{ backgroundColor: branding.primary_color }}
      >
        <div className="p-4 space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 bg-white/10 rounded animate-pulse" />
          ))}
        </div>
      </aside>
    );
  }

  return (
    <aside
			className="w-64 h-full text-white flex flex-col"
			style={{ backgroundColor: branding.primary_color }}
		>
      <div className="flex-1 p-4">
        {/* Section Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 px-3 py-2">
            <currentMenu.icon className="w-6 h-6" />
            <span className="text-lg font-semibold">{currentMenu.name}</span>
          </div>
        </div>

        {/* Menu Items */}
        <nav className="space-y-1">
          {menuItems.map((item: any) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-base transition-colors ${
                  isActive
                    ? 'bg-white/20 text-white font-medium'
                    : 'text-white/80 hover:bg-white/10'
                }`}
              >
                <div
                  className={`w-1.5 h-1.5 rounded-full ${
                    isActive ? 'bg-white' : 'bg-white/50'
                  }`}
                />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Other Sections */}
        {otherSections.length > 0 && (
          <div className="mt-8 pt-6 border-t border-white/20">
            <p className="text-xs uppercase text-white/60 font-semibold px-3 mb-3">
              Quick Links
            </p>
            <div className="space-y-1">
              {otherSections.slice(0, 5).map((menu: any) => {
                const Icon = menu.icon;
                const mainHref = menu.children?.[0]?.href || menu.href;

                return (
                  <Link
                    key={menu.href}
                    href={mainHref}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/70 hover:bg-white/10 transition-colors"
                  >
                    {Icon && <Icon className="w-4 h-4" />}
                    <span>{menu.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* User Info & Logout - Bottom Section */}
      <div className="border-t border-white/20 p-4">
        {user && (
          <div className="mb-3">
            <div className="flex items-center gap-3 px-3 py-2">
              <div 
                className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
              >
                {user.first_name?.[0]}{user.last_name?.[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {user.first_name} {user.last_name}
                </p>
                <p className="text-xs text-white/70 truncate capitalize">
                  {user.role}
                </p>
              </div>
            </div>
          </div>
        )}
        
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-base text-white/90 hover:bg-white/10 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}