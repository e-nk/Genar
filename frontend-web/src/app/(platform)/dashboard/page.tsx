'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import { 
  Building2, 
  TrendingUp, 
  DollarSign,
  Clock,
  Activity,
  CheckCircle,
  XCircle,
  Sparkles
} from 'lucide-react';
import type { DashboardStats } from '@eskolhub/types';

// Force dynamic rendering - prevent static generation
export const dynamic = 'force-dynamic';

export default function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);
  const [user, setUser] = useState<{ first_name?: string; email?: string }>({});
  const [mounted, setMounted] = useState(false);

  // Ensure component is mounted before accessing browser APIs
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    // Check auth
    const token = sessionStorage.getItem('auth_token');
    if (!token) {
      router.push('/login');
      return;
    }

    // Load user data
    const userData = sessionStorage.getItem('user');
    if (userData) {
      try {
        setUser(JSON.parse(userData));
      } catch (e) {
        console.error('Failed to parse user data:', e);
      }
    }

    // Fetch dashboard data
    fetchDashboard();
    
    // Connect WebSocket
    const cleanup = connectWebSocket();
    
    return () => {
      if (cleanup) cleanup();
    };
  }, [mounted, router]);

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

  const connectWebSocket = () => {
    if (!mounted) return;
    
    const token = sessionStorage.getItem('auth_token');
    if (!token) return;

    const ws = new WebSocket(
      `wss://e-skolhub-dev-production.up.railway.app/ws/superadmin/dashboard/?token=${token}`
    );

    ws.onopen = () => setWsConnected(true);
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'dashboard_update' || data.type === 'school_created') {
        fetchDashboard();
      }
    };
    ws.onclose = () => {
      setWsConnected(false);
      setTimeout(connectWebSocket, 5000);
    };

    return () => ws.close();
  };

  // Don't render anything until mounted
  if (!mounted) {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600 text-lg">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div>
        <p className="text-sm text-brandtint600 font-medium mb-2">Dashboard</p>
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">
              Welcome back, <span className="text-school-primary-violet">{user.first_name || 'Admin'}</span>
            </h1>
            <p className="text-gray-600 mt-2 text-lg">Here's what's happening with your platform.</p>
          </div>
          <div className="flex items-center gap-2">
            {wsConnected && (
              <Badge className="gap-2 bg-green-50 text-green-700 border-green-200 px-3 py-1.5">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                Live
              </Badge>
            )}
            {stats.from_cache && (
              <Badge variant="outline" className="gap-2 px-3 py-1.5">
                <Clock className="w-3.5 h-3.5" />
                Cached
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Schools */}
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-5 border border-blue-200 hover:from-blue-100 hover:to-blue-200 transition-all cursor-pointer hover:shadow-md">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2.5 bg-blue-200 rounded-lg">
              <Building2 className="w-5 h-5 text-blue-700" />
            </div>
          </div>
          <div>
            <h3 className="text-xs font-medium text-gray-700 mb-1">Total Schools</h3>
            <p className="text-4xl font-bold text-gray-900 mb-0.5">{stats.schools.total}</p>
            <p className="text-xs text-gray-600">All registered schools</p>
          </div>
        </div>

        {/* Active Schools */}
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-5 border border-green-200 hover:from-green-100 hover:to-green-200 transition-all cursor-pointer hover:shadow-md">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2.5 bg-green-200 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-700" />
            </div>
          </div>
          <div>
            <h3 className="text-xs font-medium text-gray-700 mb-1">Active Schools</h3>
            <p className="text-4xl font-bold text-green-700 mb-0.5">{stats.schools.active}</p>
            <p className="text-xs text-gray-600">Currently operational</p>
          </div>
        </div>

        {/* Trial Schools */}
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-5 border border-purple-200 hover:from-purple-100 hover:to-purple-200 transition-all cursor-pointer hover:shadow-md">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2.5 bg-purple-200 rounded-lg">
              <Sparkles className="w-5 h-5 text-purple-700" />
            </div>
          </div>
          <div>
            <h3 className="text-xs font-medium text-gray-700 mb-1">Trial Schools</h3>
            <p className="text-4xl font-bold text-purple-700 mb-0.5">{stats.schools.trial}</p>
            <p className="text-xs text-gray-600">On trial period</p>
          </div>
        </div>

        {/* New This Month */}
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-5 border border-orange-200 hover:from-orange-100 hover:to-orange-200 transition-all cursor-pointer hover:shadow-md">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2.5 bg-orange-200 rounded-lg">
              <TrendingUp className="w-5 h-5 text-orange-700" />
            </div>
          </div>
          <div>
            <h3 className="text-xs font-medium text-gray-700 mb-1">New This Month</h3>
            <p className="text-4xl font-bold text-orange-700 mb-0.5">{stats.schools.new_this_month}</p>
            <p className="text-xs text-gray-600">Recent additions</p>
          </div>
        </div>
      </div>

      {/* Secondary Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Suspended */}
        <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-5 border border-red-200 hover:from-red-100 hover:to-red-200 transition-all cursor-pointer hover:shadow-md">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2.5 bg-red-200 rounded-lg">
              <XCircle className="w-5 h-5 text-red-700" />
            </div>
          </div>
          <div>
            <h3 className="text-xs font-medium text-gray-700 mb-1">Suspended Schools</h3>
            <p className="text-3xl font-bold text-red-700 mb-0.5">{stats.schools.suspended}</p>
            <p className="text-xs text-gray-600">Temporarily inactive</p>
          </div>
        </div>

        {/* Revenue Growth */}
        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl p-5 border border-emerald-200 hover:from-emerald-100 hover:to-emerald-200 transition-all cursor-pointer hover:shadow-md">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2.5 bg-emerald-200 rounded-lg">
              <TrendingUp className="w-5 h-5 text-emerald-700" />
            </div>
          </div>
          <div>
            <h3 className="text-xs font-medium text-gray-700 mb-1">Revenue Growth</h3>
            <p className={`text-3xl font-bold mb-0.5 ${
              stats.revenue.growth_percentage >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}>
              {stats.revenue.growth_percentage > 0 ? '+' : ''}
              {stats.revenue.growth_percentage.toFixed(1)}%
            </p>
            <p className="text-xs text-gray-600">Month over month</p>
          </div>
        </div>

        {/* Current Revenue */}
        <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-5 border border-indigo-200 hover:from-indigo-100 hover:to-indigo-200 transition-all cursor-pointer hover:shadow-md">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2.5 bg-indigo-200 rounded-lg">
              <DollarSign className="w-5 h-5 text-indigo-700" />
            </div>
          </div>
          <div>
            <h3 className="text-xs font-medium text-gray-700 mb-1">Current Month Revenue</h3>
            <p className="text-3xl font-bold text-indigo-700 mb-0.5">
              {(stats.revenue.current_month / 1000).toFixed(0)}K
            </p>
            <p className="text-xs text-gray-600">KES {stats.revenue.current_month.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Finance Overview */}
      <div className="bg-white rounded-2xl p-8 border border-gray-200">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Finance Overview</h2>
          <p className="text-gray-600 mt-1">Key financial metrics and trends</p>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="p-6 bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl border border-teal-200">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-teal-200 rounded-lg">
                <DollarSign className="w-5 h-5 text-teal-700" />
              </div>
              <h4 className="font-semibold text-gray-900">Current Month</h4>
            </div>
            <p className="text-3xl font-bold text-gray-900">KES {stats.revenue.current_month.toLocaleString()}</p>
            <p className="text-sm text-gray-600 mt-1">October 2025</p>
          </div>

          <div className="p-6 bg-gradient-to-br from-cyan-50 to-cyan-100 rounded-xl border border-cyan-200">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-cyan-200 rounded-lg">
                <DollarSign className="w-5 h-5 text-cyan-700" />
              </div>
              <h4 className="font-semibold text-gray-900">Last Month</h4>
            </div>
            <p className="text-3xl font-bold text-gray-900">KES {stats.revenue.last_month.toLocaleString()}</p>
            <p className="text-sm text-gray-600 mt-1">September 2025</p>
          </div>

          <div className="p-6 bg-gradient-to-br from-violet-50 to-violet-100 rounded-xl border border-violet-200">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-violet-200 rounded-lg">
                <Activity className="w-5 h-5 text-violet-700" />
              </div>
              <h4 className="font-semibold text-gray-900">Growth Trend</h4>
            </div>
            <p className={`text-3xl font-bold ${
              stats.revenue.growth_percentage >= 0 ? 'text-green-700' : 'text-red-700'
            }`}>
              {stats.revenue.growth_percentage > 0 ? '+' : ''}
              {stats.revenue.growth_percentage.toFixed(1)}%
            </p>
            <p className="text-sm text-gray-600 mt-1">Compared to last month</p>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-2xl p-8 border border-gray-200">
        <h2 className="text-2xl font-bold mb-6 text-gray-900">Recent Activity</h2>
        <div className="space-y-3">
          {stats.recent_activity.map((activity, idx) => (
            <div key={idx} className="flex items-center justify-between p-5 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
              <div className="flex-1">
                <p className="font-semibold text-gray-900 text-base">{activity.name}</p>
                <p className="text-sm text-gray-600 mt-1">{activity.action}</p>
              </div>
              <div className="flex items-center gap-6">
                <Badge 
                  className={`${
                    activity.status === 'active' 
                      ? 'bg-green-100 text-green-700 border-green-200' 
                      : 'bg-gray-200 text-gray-700 border-gray-300'
                  } px-3 py-1`}
                >
                  {activity.status}
                </Badge>
                <p className="text-sm text-gray-500 min-w-[120px] text-right font-medium">
                  {new Date(activity.timestamp).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}