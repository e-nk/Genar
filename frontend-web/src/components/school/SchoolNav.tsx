'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import { 
  LayoutDashboard, 
  Users, 
  GraduationCap, 
  DollarSign, 
  Calendar,
  FileText,
  Settings,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

const navigation = [
  { name: 'Dashboard', href: '/school/home', icon: LayoutDashboard },
  { name: 'Students', href: '/school/students', icon: Users },
  { name: 'Academics', href: '/school/academics', icon: GraduationCap },
  { name: 'Finance', href: '/school/finance', icon: DollarSign },
  { name: 'Attendance', href: '/school/academics/attendance', icon: Calendar },
  { name: 'Reports', href: '/school/reports', icon: FileText },
  { name: 'Settings', href: '/school/settings', icon: Settings },
];

export default function SchoolNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const handleLogout = async () => {
    try {
      await api.post('/api/school/auth/logout');
      sessionStorage.removeItem('auth_token');
      sessionStorage.removeItem('user');
      sessionStorage.removeItem('school_context');
      toast.success('Logged out successfully');
      router.push('/school/portal');
    } catch (error) {
      console.error('Logout failed:', error);
      sessionStorage.clear();
      router.push('/school/portal');
    }
  };
  
  return (
    <>
      {/* Desktop Sidebar */}
      <nav className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-gray-200 z-40">
        <div className="flex-1 flex flex-col pt-5 pb-4 overflow-y-auto">
          {/* Logo */}
          <div className="flex items-center flex-shrink-0 px-6 mb-8">
            <Image src="/logo.png" alt="EskolHub" width={40} height={40} />
            <h1 className="ml-3 text-2xl font-bold text-school-primary-violet">EskolHub</h1>
          </div>
          
          {/* Navigation Links */}
          <div className="flex-1 px-3 space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-3 text-base font-medium rounded-lg transition-colors ${
                    isActive
                      ? 'bg-school-primary-violet text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {item.name}
                </Link>
              );
            })}
          </div>
          
          {/* Logout Button */}
          <div className="px-3 pb-4 border-t border-gray-200 pt-4">
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 w-full px-3 py-3 text-base font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              <LogOut className="w-5 h-5" />
              Logout
            </button>
          </div>
        </div>
      </nav>
      
      {/* Mobile Menu Button & Overlay */}
      <div className="lg:hidden">
        {/* Mobile Top Bar */}
        <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between bg-white border-b border-gray-200 px-4 py-3">
          <div className="flex items-center gap-2">
            <Image src="/logo.png" alt="EskolHub" width={32} height={32} />
            <h1 className="text-xl font-bold text-school-primary-violet">EskolHub</h1>
          </div>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-md text-gray-700 hover:bg-gray-100"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
        
        {/* Mobile Menu Overlay */}
        {mobileMenuOpen && (
          <>
            <div 
              className="fixed inset-0 z-40 bg-black/50" 
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-xl">
              <div className="flex flex-col h-full pt-16 pb-4">
                {/* Navigation Links */}
                <div className="flex-1 px-3 space-y-1 overflow-y-auto">
                  {navigation.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    
                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-3 px-3 py-3 text-base font-medium rounded-lg transition-colors ${
                          isActive
                            ? 'bg-school-primary-violet text-white'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        {item.name}
                      </Link>
                    );
                  })}
                </div>
                
                {/* Logout Button */}
                <div className="px-3 pt-4 border-t border-gray-200">
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 w-full px-3 py-3 text-base font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <LogOut className="w-5 h-5" />
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}