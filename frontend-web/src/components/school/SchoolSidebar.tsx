'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';
import { usePermissions } from '@/lib/permissions';
import { navigationConfig, filterNavByPermissions } from '@/lib/navigation-config';

interface SchoolBranding {
  primary_color: string;
  secondary_color: string;
}

export default function Sidebar() {
  const pathname = usePathname();
  const { permissions, isSuperAdmin, loading } = usePermissions();
  const [branding, setBranding] = useState<SchoolBranding | null>(null);
  const [filteredNav, setFilteredNav] = useState<any[]>([]);

  useEffect(() => {
    const fetchBranding = async () => {
      try {
        const data = await api.get<SchoolBranding>('/api/school/branding');
        setBranding(data);
      } catch (error) {
        console.error('Failed to fetch branding:', error);
      }
    };

    fetchBranding();
  }, []);

  useEffect(() => {
    if (!loading) {
      const filtered = filterNavByPermissions(navigationConfig, permissions, isSuperAdmin);
      setFilteredNav(filtered);
    }
  }, [permissions, isSuperAdmin, loading]);

  // Determine current section based on pathname
  const pathParts = pathname.split('/');
  const currentSection = pathParts[2]; // /school/[section]/...

  // Find current menu from filtered nav
  const currentMenu = filteredNav.find(item => {
    if (item.href.includes(currentSection)) return true;
    if (item.children) {
      return item.children.some((child: any) => pathname.startsWith(child.href));
    }
    return false;
  });

  // Don't show sidebar on dashboard
  if (!currentMenu || pathname === '/school/home' || pathname === '/school/dashboard') {
    return null;
  }

  const primaryColor = branding?.primary_color || '#0F1932';
  const secondaryColor = branding?.secondary_color || '#24326B';

  // Get children items for current section
  const menuItems = currentMenu.children || [];

  // Get other sections (exclude current)
  const otherSections = filteredNav.filter(item => item.name !== currentMenu.name);

  if (loading) {
    return (
      <aside
        className="w-64 min-h-[calc(100vh-60px)] text-white"
        style={{
          background: `linear-gradient(to bottom, ${primaryColor}, ${secondaryColor})`,
        }}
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
      className="w-64 min-h-[calc(100vh-60px)] text-white"
      style={{
        background: `linear-gradient(to bottom, ${primaryColor}, ${secondaryColor})`,
      }}
    >
      <div className="p-4">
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
            const isActive = pathname === item.href || pathname.startsWith(item.href.split('?')[0]);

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
              Other Sections
            </p>
            <div className="space-y-1">
              {otherSections.slice(0, 5).map((menu: any) => {
                const Icon = menu.icon;
                const mainHref = menu.children?.[0]?.href || menu.href;

                return (
                  <Link
                    key={menu.name}
                    href={mainHref}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-white/80 hover:bg-white/10 transition-colors"
                  >
                    <Icon className="w-4 h-4" />
                    <span className="flex-1">{menu.name}</span>
                    <ChevronRight className="w-3 h-3" />
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Permission Badge */}
        {!isSuperAdmin && (
          <div className="mt-6 pt-4 border-t border-white/20">
            <div className="px-3 py-2 bg-white/10 rounded-lg">
              <p className="text-xs font-medium text-white/90 mb-1">Your Permissions</p>
              <p className="text-xs text-white/70">{permissions.length} active</p>
            </div>
          </div>
        )}

        {isSuperAdmin && (
          <div className="mt-6 pt-4 border-t border-white/20">
            <div className="px-3 py-2 bg-white/10 rounded-lg">
              <p className="text-xs font-medium text-white/90">School Admin</p>
              <p className="text-xs text-white/70">Full Access</p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}