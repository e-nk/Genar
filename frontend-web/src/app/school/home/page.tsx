'use client';

import { useEffect, useState } from 'react';
import {
  Users,
  GraduationCap,
  BookOpen,
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle,
  Clock,
  Wallet,
  CreditCard,
  Building2,
  UserCheck,
} from 'lucide-react';
import { api } from '@/lib/api';

interface DashboardStats {
  total_students: number;
  total_teachers: number;
  total_classes: number;
  attendance_rate: number;
}

export default function SchoolDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const userStr = sessionStorage.getItem('user');
    if (userStr) {
      setUser(JSON.parse(userStr));
    }

    // Fetch dashboard data
    const fetchDashboard = async () => {
      try {
        const data = await api.get('/api/school/dashboard');
        setStats(data.stats);
      } catch (error) {
        console.error('Failed to fetch dashboard:', error);
      }
    };

    fetchDashboard();
  }, []);

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 mb-1">Dashboard</p>
            <h1 className="text-3xl font-bold text-gray-900">
              Welcome back,{' '}
              <span className="text-school-primary-blue">
                {user?.first_name} {user?.last_name}
              </span>
            </h1>
            <p className="text-gray-600 mt-1">
              Here's what's happening with your school today.
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Academic Year</p>
            <p className="text-lg font-semibold text-gray-900">2024/2025</p>
            <p className="text-sm text-gray-500">Term 3</p>
          </div>
        </div>
      </div>

      {/* Key Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Students"
          value={stats?.total_students?.toString() || '0'}
          description="Active students enrolled"
          icon={GraduationCap}
          bgColor="bg-blue-50"
          iconBgColor="bg-blue-100"
          iconColor="text-blue-600"
        />
        <StatCard
          title="Total Staff"
          value={stats?.total_teachers?.toString() || '0'}
          description="Teaching and non-teaching staff"
          icon={Users}
          bgColor="bg-green-50"
          iconBgColor="bg-green-100"
          iconColor="text-green-600"
        />
        <StatCard
          title="Active Classes"
          value={stats?.total_classes?.toString() || '0'}
          description="Classes running this term"
          icon={BookOpen}
          bgColor="bg-purple-50"
          iconBgColor="bg-purple-100"
          iconColor="text-purple-600"
        />
        <StatCard
          title="Attendance Rate"
          value={`${stats?.attendance_rate || 0}%`}
          description="Average attendance this week"
          icon={CheckCircle}
          bgColor="bg-emerald-50"
          iconBgColor="bg-emerald-100"
          iconColor="text-emerald-600"
        />
      </div>

      {/* Finance Overview */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Finance Overview</h2>
        <p className="text-gray-600 mb-6">Key financial metrics and trends</p>

        {/* Outstanding Balance Alert */}
        <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl p-6 mb-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-red-100 rounded-lg">
              <AlertCircle className="w-6 h-6 text-red-600" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-gray-900 mb-1">
                Outstanding Student Balances
              </h3>
              <p className="text-3xl font-bold text-red-600 mb-2">KES 0.00</p>
              <p className="text-sm text-gray-600">
                All outstanding student fee balances across all terms
              </p>
            </div>
            <button className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
              View Details
            </button>
          </div>
        </div>

        {/* Finance Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <MetricCard
            title="Balances"
            icon={Wallet}
            iconColor="text-red-600"
            items={[
              { label: 'Year to Date', value: 'KES 0.00', period: '2025' },
              { label: 'Month to Date', value: 'KES 0.00', period: 'Oct 2025' },
              { label: 'Academic Session', value: 'KES 0.00', period: 'Term 3' },
            ]}
          />
          <MetricCard
            title="Income"
            icon={TrendingUp}
            iconColor="text-green-600"
            items={[
              { label: 'Year to Date', value: 'KES 0.00', period: '2025' },
              { label: 'Month to Date', value: 'KES 0.00', period: 'Oct 2025' },
              { label: 'Academic Session', value: 'KES 0.00', period: 'Term 3' },
            ]}
          />
          <MetricCard
            title="Expenses"
            icon={TrendingDown}
            iconColor="text-orange-600"
            items={[
              { label: 'Year to Date', value: 'KES 0.00', period: '2025' },
              { label: 'Month to Date', value: 'KES 0.00', period: 'Oct 2025' },
              { label: 'Academic Session', value: 'KES 0.00', period: 'Term 3' },
            ]}
          />
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Quick Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Pending Admissions"
            value="0"
            description="Applications awaiting review"
            icon={Clock}
            bgColor="bg-yellow-50"
            iconBgColor="bg-yellow-100"
            iconColor="text-yellow-600"
          />
          <StatCard
            title="Fee Collection Rate"
            value="0%"
            description="This term's collection rate"
            icon={CreditCard}
            bgColor="bg-indigo-50"
            iconBgColor="bg-indigo-100"
            iconColor="text-indigo-600"
          />
          <StatCard
            title="Staff on Leave"
            value="0"
            description="Currently on leave"
            icon={UserCheck}
            bgColor="bg-pink-50"
            iconBgColor="bg-pink-100"
            iconColor="text-pink-600"
          />
          <StatCard
            title="Pending Invoices"
            value="0"
            description="Unpaid student invoices"
            icon={DollarSign}
            bgColor="bg-rose-50"
            iconBgColor="bg-rose-100"
            iconColor="text-rose-600"
          />
        </div>
      </div>
    </div>
  );
}

// Stat Card Component
function StatCard({
  title,
  value,
  description,
  icon: Icon,
  bgColor,
  iconBgColor,
  iconColor,
}: {
  title: string;
  value: string;
  description: string;
  icon: any;
  bgColor: string;
  iconBgColor: string;
  iconColor: string;
}) {
  return (
    <div className={`${bgColor} rounded-xl p-6 border border-gray-200`}>
      <div className="flex items-start justify-between mb-4">
        <div className={`p-3 ${iconBgColor} rounded-lg`}>
          <Icon className={`w-6 h-6 ${iconColor}`} />
        </div>
      </div>
      <h3 className="text-sm font-medium text-gray-600 mb-1">{title}</h3>
      <p className="text-3xl font-bold text-gray-900 mb-1">{value}</p>
      <p className="text-sm text-gray-600">{description}</p>
    </div>
  );
}

// Metric Card Component
function MetricCard({
  title,
  icon: Icon,
  iconColor,
  items,
}: {
  title: string;
  icon: any;
  iconColor: string;
  items: { label: string; value: string; period: string }[];
}) {
  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-gray-100 rounded-lg">
          <Icon className={`w-6 h-6 ${iconColor}`} />
        </div>
        <h3 className="text-lg font-bold text-gray-900">{title}</h3>
      </div>
      <div className="space-y-4">
        {items.map((item, index) => (
          <div key={index} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
            <div className="flex justify-between items-start mb-1">
              <p className="text-sm font-medium text-gray-600">{item.label}</p>
              <p className="text-xs text-gray-500">{item.period}</p>
            </div>
            <p className="text-xl font-bold text-gray-900">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}