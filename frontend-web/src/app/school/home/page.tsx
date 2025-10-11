'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { getSchoolSubdomain } from '@/lib/context';

export default function SchoolDashboardPage() {
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const subdomain = getSchoolSubdomain();
  
  useEffect(() => {
    const token = sessionStorage.getItem('auth_token');
    if (!token) {
      router.push('/login');
      return;
    }
    
    fetchDashboard();
  }, [router]);
  
  const fetchDashboard = async () => {
    try {
      const data = await api.get('/api/school/dashboard');
      setDashboard(data);
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
      router.push('/login');
    } finally {
      setLoading(false);
    }
  };
  
  if (loading) {
    return <div className="p-8">Loading...</div>;
  }
  
  if (!dashboard) return null;
  
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          {subdomain?.toUpperCase()} Dashboard
        </h1>
        <p className="text-gray-600 mt-1">
          Role: {dashboard.role} | Branch: {dashboard.branch?.name || 'N/A'}
        </p>
      </div>
      
      {/* Stats for admin/teacher */}
      {dashboard.stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm text-gray-600">Total Students</h3>
            <p className="text-3xl font-bold text-gray-900 mt-2">
              {dashboard.stats.total_students}
            </p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm text-gray-600">Total Teachers</h3>
            <p className="text-3xl font-bold text-gray-900 mt-2">
              {dashboard.stats.total_teachers}
            </p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm text-gray-600">Total Classes</h3>
            <p className="text-3xl font-bold text-gray-900 mt-2">
              {dashboard.stats.total_classes}
            </p>
          </div>
        </div>
      )}
      
      {/* Children list for parents */}
      {dashboard.children && (
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-bold mb-4">My Children</h2>
          <div className="space-y-4">
            {dashboard.children.map((child: any) => (
              <div key={child.id} className="border-b pb-4">
                <p className="font-semibold">{child.name}</p>
                <p className="text-sm text-gray-600">
                  Admission: {child.admission_number} | Class: {child.class || 'N/A'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}