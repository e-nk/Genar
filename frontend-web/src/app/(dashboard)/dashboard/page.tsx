'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import { 
  Building2, 
  TrendingUp, 
  Users, 
  DollarSign,
  Clock
} from 'lucide-react';

interface DashboardStats {
  schools: {
    total: number;
    active: number;
    trial: number;
    suspended: number;
    new_this_month: number;
  };
  revenue: {
    current_month: number;
    last_month: number;
    growth_percentage: number;
  };
  plan_distribution: Array<{
    plan: string;
    count: number;
  }>;
  recent_activity: Array<{
    school_name: string;
    action: string;
    timestamp: string;
    status: string;
  }>;
  from_cache: boolean;
}

export default function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  // ADD THIS - Auth check
  useEffect(() => {
    const token = sessionStorage.getItem('auth_token');
    if (!token) {
      router.push('/login');
      return;
    }
  }, [router]);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const data = await api.get<DashboardStats>('/api/superadmin/dashboard');
      setStats(data);
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">Platform overview and statistics</p>
        </div>
        {stats.from_cache && (
          <Badge variant="outline" className="gap-2">
            <Clock className="w-3 h-3" />
            Cached (5min)
          </Badge>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Schools</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats.schools.total}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <Building2 className="w-6 h-6 text-school-primary-blue" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Schools</p>
              <p className="text-3xl font-bold text-green-600 mt-2">{stats.schools.active}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <Users className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Trial Schools</p>
              <p className="text-3xl font-bold text-orange-600 mt-2">{stats.schools.trial}</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-lg">
              <Clock className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">New This Month</p>
              <p className="text-3xl font-bold text-school-primary-violet mt-2">
                {stats.schools.new_this_month}
              </p>
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-school-primary-violet" />
            </div>
          </div>
        </Card>
      </div>

      {/* Revenue Card */}
      <Card className="p-6">
        <h2 className="text-xl font-bold mb-4">Revenue Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <p className="text-sm text-gray-600">Current Month</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              KES {stats.revenue.current_month.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Last Month</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              KES {stats.revenue.last_month.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Growth</p>
            <p className={`text-2xl font-bold mt-1 ${
              stats.revenue.growth_percentage >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {stats.revenue.growth_percentage > 0 ? '+' : ''}
              {stats.revenue.growth_percentage.toFixed(1)}%
            </p>
          </div>
        </div>
      </Card>

      {/* Recent Activity */}
      <Card className="p-6">
        <h2 className="text-xl font-bold mb-4">Recent Activity</h2>
        <div className="space-y-4">
          {stats.recent_activity.map((activity, idx) => (
            <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">{activity.school_name}</p>
                <p className="text-sm text-gray-600">{activity.action}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={activity.status === 'active' ? 'default' : 'secondary'}>
                  {activity.status}
                </Badge>
                <p className="text-sm text-gray-500">
                  {new Date(activity.timestamp).toLocaleDateString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}