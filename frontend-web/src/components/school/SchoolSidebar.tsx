'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { usePermissions } from '@/lib/permissions';
import { navigationConfig, filterNavByPermissions, type NavItem } from '@/lib/navigation-config';

export default function Sidebar() {
  const pathname = usePathname();
  const { permissions, isSuperAdmin, loading } = usePermissions();
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [filteredNav, setFilteredNav] = useState<NavItem[]>([]);

  useEffect(() => {
    if (!loading) {
      const filtered = filterNavByPermissions(navigationConfig, permissions, isSuperAdmin);
      setFilteredNav(filtered);
    }
  }, [permissions, isSuperAdmin, loading]);

  // Auto-expand active parent items
  useEffect(() => {
    const newExpanded = new Set<string>();
    filteredNav.forEach((item) => {
      if (item.children) {
        const isChildActive = item.children.some((child) =>
          pathname.startsWith(child.href)
        );
        if (isChildActive) {
          newExpanded.add(item.name);
        }
      }
    });
    setExpandedItems(newExpanded);
  }, [pathname, filteredNav]);

  const toggleExpand = (itemName: string) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(itemName)) {
      newExpanded.delete(itemName);
    } else {
      newExpanded.add(itemName);
    }
    setExpandedItems(newExpanded);
  };

  const isActive = (href: string) => {
    if (href === '/school/dashboard') {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  if (loading) {
    return (
      <aside className="w-64 bg-white border-r border-gray-200 h-screen fixed left-0 top-16 overflow-y-auto">
        <div className="p-4 space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-10 bg-gray-100 rounded animate-pulse" />
          ))}
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-64 bg-white border-r border-gray-200 h-screen fixed left-0 top-16 overflow-y-auto">
      <nav className="p-4 space-y-1">
        {filteredNav.map((item) => (
          <div key={item.name}>
            {item.children ? (
              // Parent with children
              <div>
                <button
                  onClick={() => toggleExpand(item.name)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
                    pathname.startsWith(item.href)
                      ? 'bg-school-primary-blue text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <item.icon className="w-5 h-5" />
                    <span className="font-medium">{item.name}</span>
                  </div>
                  {expandedItems.has(item.name) ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </button>

                {/* Children */}
                {expandedItems.has(item.name) && (
                  <div className="ml-4 mt-1 space-y-1">
                    {item.children.map((child) => (
                      <Link
                        key={child.name}
                        href={child.href}
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                          isActive(child.href)
                            ? 'bg-school-primary-violet text-white'
                            : 'text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        <child.icon className="w-4 h-4" />
                        <span className="text-sm">{child.name}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              // Single item without children
              <Link
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive(item.href)
                    ? 'bg-school-primary-blue text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium">{item.name}</span>
              </Link>
            )}
          </div>
        ))}

        {/* Permission Badge (for testing) */}
        {!isSuperAdmin && (
          <div className="mt-6 pt-4 border-t border-gray-200">
            <div className="px-3 py-2 bg-blue-50 rounded-lg">
              <p className="text-xs font-medium text-blue-900 mb-1">Your Permissions</p>
              <p className="text-xs text-blue-600">{permissions.length} permissions active</p>
            </div>
          </div>
        )}

        {isSuperAdmin && (
          <div className="mt-6 pt-4 border-t border-gray-200">
            <div className="px-3 py-2 bg-purple-50 rounded-lg">
              <p className="text-xs font-medium text-purple-900">School Admin</p>
              <p className="text-xs text-purple-600">Full Access</p>
            </div>
          </div>
        )}
      </nav>
    </aside>
  );
}