'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  GraduationCap,
  BookOpen,
  TrendingUp,
  CheckCircle,
  Clock,
  CreditCard,
  UserCheck,
  AlertCircle,
  ArrowUpRight,
  Calendar,
  DollarSign,
  TrendingDown,
  FileText,
} from 'lucide-react';
import { api } from '@/lib/api';

interface DashboardStats {
  total_students: number;
  total_teachers: number;
  total_classes: number;
  attendance_rate: number;
}

export default function SchoolDashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userStr = sessionStorage.getItem('user');
    if (userStr) {
      setUser(JSON.parse(userStr));
    }

    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const data = await api.get('/api/school/dashboard');
      setStats(data.stats);
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const currentDate = new Date();
  const formattedDate = currentDate.toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  return (
    <div className="space-y-6 max-w-[1400px] ">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">Dashboard</p>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, <span className="text-school-primary-purple">{user?.first_name}</span>
          </h1>
          <p className="text-sm text-gray-600 mt-1">{formattedDate}</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-medium text-gray-500 uppercase">Academic Year</p>
          <p className="text-base font-semibold text-gray-900">2024/2025 • Term 3</p>
        </div>
      </div>

      {/* Key Metrics - Colorful Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Students - Blue */}
        <div className="bg-blue-100 rounded-lg p-5 border border-blue-200 hover:bg-blue-200 transition-all cursor-pointer group">
          <div className="flex items-start justify-between mb-4">
            <div className="p-2.5 bg-blue-200 rounded-lg group-hover:bg-blue-300 transition-colors">
              <GraduationCap className="w-6 h-6 text-blue-700" />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-700 mb-1">Total Students</p>
          <p className="text-3xl font-bold text-blue-900">{stats?.total_students || 0}</p>
          <p className="text-xs text-gray-600 mt-1">Active students enrolled</p>
        </div>

        {/* Total Staff - Green */}
        <div className="bg-green-100 rounded-lg p-5 border border-green-200 hover:bg-green-200 transition-all cursor-pointer group">
          <div className="flex items-start justify-between mb-4">
            <div className="p-2.5 bg-green-200 rounded-lg group-hover:bg-green-300 transition-colors">
              <Users className="w-6 h-6 text-green-700" />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-700 mb-1">Total Staff</p>
          <p className="text-3xl font-bold text-green-900">{stats?.total_teachers || 0}</p>
          <p className="text-xs text-gray-600 mt-1">Teaching and support staff</p>
        </div>

        {/* Active Classes - Purple */}
        <div className="bg-purple-100 rounded-lg p-5 border border-purple-200 hover:bg-purple-200 transition-all cursor-pointer group">
          <div className="flex items-start justify-between mb-4">
            <div className="p-2.5 bg-purple-200 rounded-lg group-hover:bg-purple-300 transition-colors">
              <BookOpen className="w-6 h-6 text-purple-700" />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-700 mb-1">Active Classes</p>
          <p className="text-3xl font-bold text-purple-900">{stats?.total_classes || 0}</p>
          <p className="text-xs text-gray-600 mt-1">Classes running this term</p>
        </div>

        {/* Attendance Rate - Emerald */}
        <div className="bg-emerald-100 rounded-lg p-5 border border-emerald-200 hover:bg-emerald-200 transition-all cursor-pointer group">
          <div className="flex items-start justify-between mb-4">
            <div className="p-2.5 bg-emerald-200 rounded-lg group-hover:bg-emerald-300 transition-colors">
              <CheckCircle className="w-6 h-6 text-emerald-700" />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-700 mb-1">Attendance Rate</p>
          <p className="text-3xl font-bold text-emerald-900">{stats?.attendance_rate || 0}%</p>
          <p className="text-xs text-gray-600 mt-1">Average this week</p>
        </div>
      </div>

      {/* Finance Overview */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Finance Overview</h2>
        <p className="text-sm text-gray-600 mb-4">Key financial metrics and trends</p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Revenue - Teal */}
          <div className="bg-teal-100 rounded-lg p-5 border border-teal-200 hover:bg-teal-200 transition-all cursor-pointer group">
            <div className="flex items-start justify-between mb-4">
              <div className="p-2.5 bg-teal-200 rounded-lg group-hover:bg-teal-300 transition-colors">
                <TrendingUp className="w-5 h-5 text-teal-700" />
              </div>
            </div>
            <p className="text-sm font-medium text-gray-700 mb-1">Revenue</p>
            <p className="text-2xl font-bold text-teal-900">KES 0</p>
            <p className="text-xs text-gray-600 mt-1">Year to date</p>
          </div>

          {/* Expenses - Orange */}
          <div className="bg-orange-100 rounded-lg p-5 border border-orange-200 hover:bg-orange-200 transition-all cursor-pointer group">
            <div className="flex items-start justify-between mb-4">
              <div className="p-2.5 bg-orange-200 rounded-lg group-hover:bg-orange-300 transition-colors">
                <TrendingDown className="w-5 h-5 text-orange-700" />
              </div>
            </div>
            <p className="text-sm font-medium text-gray-700 mb-1">Expenses</p>
            <p className="text-2xl font-bold text-orange-900">KES 0</p>
            <p className="text-xs text-gray-600 mt-1">Year to date</p>
          </div>

          {/* Collection Rate - Indigo */}
          <div className="bg-indigo-100 rounded-lg p-5 border border-indigo-200 hover:bg-indigo-200 transition-all cursor-pointer group">
            <div className="flex items-start justify-between mb-4">
              <div className="p-2.5 bg-indigo-200 rounded-lg group-hover:bg-indigo-300 transition-colors">
                <CreditCard className="w-5 h-5 text-indigo-700" />
              </div>
            </div>
            <p className="text-sm font-medium text-gray-700 mb-1">Collection Rate</p>
            <p className="text-2xl font-bold text-indigo-900">0%</p>
            <p className="text-xs text-gray-600 mt-1">This term</p>
          </div>

          {/* Pending Invoices - Rose */}
          <div className="bg-rose-100 rounded-lg p-5 border border-rose-200 hover:bg-rose-200 transition-all cursor-pointer group">
            <div className="flex items-start justify-between mb-4">
              <div className="p-2.5 bg-rose-200 rounded-lg group-hover:bg-rose-300 transition-colors">
                <FileText className="w-5 h-5 text-rose-700" />
              </div>
            </div>
            <p className="text-sm font-medium text-gray-700 mb-1">Pending Invoices</p>
            <p className="text-2xl font-bold text-rose-900">0</p>
            <p className="text-xs text-gray-600 mt-1">Unpaid invoices</p>
          </div>
        </div>
      </div>

      {/* Quick Overview - Two Column */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left - Quick Stats */}
        <div className="lg:col-span-2">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Overview</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Pending Admissions - Yellow */}
            <div className="bg-yellow-100 rounded-lg p-5 border border-yellow-200 hover:bg-yellow-200 transition-all cursor-pointer group">
              <div className="flex items-start justify-between mb-4">
                <div className="p-2.5 bg-yellow-200 rounded-lg group-hover:bg-yellow-300 transition-colors">
                  <Clock className="w-5 h-5 text-yellow-700" />
                </div>
                <span className="text-xs font-medium bg-yellow-200 text-yellow-800 px-2 py-1 rounded">
                  Pending
                </span>
              </div>
              <p className="text-sm font-medium text-gray-700 mb-1">Pending Admissions</p>
              <p className="text-2xl font-bold text-yellow-900">0</p>
              <p className="text-xs text-gray-600 mt-1">Applications awaiting review</p>
            </div>

            {/* Staff on Leave - Pink */}
            <div className="bg-pink-100 rounded-lg p-5 border border-pink-200 hover:bg-pink-200 transition-all cursor-pointer group">
              <div className="flex items-start justify-between mb-4">
                <div className="p-2.5 bg-pink-200 rounded-lg group-hover:bg-pink-300 transition-colors">
                  <UserCheck className="w-5 h-5 text-pink-700" />
                </div>
                <span className="text-xs font-medium bg-pink-200 text-pink-800 px-2 py-1 rounded">
                  Away
                </span>
              </div>
              <p className="text-sm font-medium text-gray-700 mb-1">Staff on Leave</p>
              <p className="text-2xl font-bold text-pink-900">0</p>
              <p className="text-xs text-gray-600 mt-1">Currently on leave</p>
            </div>

            {/* Upcoming Events - Violet */}
            <div className="bg-violet-100 rounded-lg p-5 border border-violet-200 hover:bg-violet-200 transition-all cursor-pointer group">
              <div className="flex items-start justify-between mb-4">
                <div className="p-2.5 bg-violet-200 rounded-lg group-hover:bg-violet-300 transition-colors">
                  <Calendar className="w-5 h-5 text-violet-700" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-700 mb-1">Upcoming Events</p>
              <p className="text-2xl font-bold text-violet-900">0</p>
              <p className="text-xs text-gray-600 mt-1">Next 7 days</p>
            </div>

            {/* Alerts - Red */}
            <div className="bg-red-100 rounded-lg p-5 border border-red-200 hover:bg-red-200 transition-all cursor-pointer group">
              <div className="flex items-start justify-between mb-4">
                <div className="p-2.5 bg-red-200 rounded-lg group-hover:bg-red-300 transition-colors">
                  <AlertCircle className="w-5 h-5 text-red-700" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-700 mb-1">Active Alerts</p>
              <p className="text-2xl font-bold text-red-900">0</p>
              <p className="text-xs text-gray-600 mt-1">Requires attention</p>
            </div>
          </div>
        </div>

        {/* Right - Quick Actions */}
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
          
          <div className="space-y-3">
            <button 
              onClick={() => router.push('/school/academics/attendance')}
              className="w-full flex items-center gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-all text-left group"
            >
              <div className="p-2 bg-blue-200 rounded-lg group-hover:bg-blue-300 transition-colors">
                <CheckCircle className="w-5 h-5 text-blue-700" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Take Attendance</p>
                <p className="text-xs text-gray-600">Mark today's attendance</p>
              </div>
            </button>

            <button 
              onClick={() => router.push('/school/students/create')}
              className="w-full flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 transition-all text-left group"
            >
              <div className="p-2 bg-green-200 rounded-lg group-hover:bg-green-300 transition-colors">
                <GraduationCap className="w-5 h-5 text-green-700" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Add Student</p>
                <p className="text-xs text-gray-600">Register new student</p>
              </div>
            </button>

            <button 
              onClick={() => router.push('/school/finance/invoices')}
              className="w-full flex items-center gap-3 p-4 bg-purple-50 border border-purple-200 rounded-lg hover:bg-purple-100 transition-all text-left group"
            >
              <div className="p-2 bg-purple-200 rounded-lg group-hover:bg-purple-300 transition-colors">
                <CreditCard className="w-5 h-5 text-purple-700" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Create Invoice</p>
                <p className="text-xs text-gray-600">Generate fee invoice</p>
              </div>
            </button>

            <button 
              onClick={() => router.push('/school/academics/assessments')}
              className="w-full flex items-center gap-3 p-4 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-all text-left group"
            >
              <div className="p-2 bg-indigo-200 rounded-lg group-hover:bg-indigo-300 transition-colors">
                <BookOpen className="w-5 h-5 text-indigo-700" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">View Assessments</p>
                <p className="text-xs text-gray-600">Check exam results</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}