'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { 
  ArrowLeft, 
  Edit, 
  Phone, 
  Mail, 
  MapPin, 
  Briefcase, 
  Users,
  DollarSign,
  User
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface Child {
  id: number;
  student_id: number;
  student_name: string;
  admission_number: string;
  relationship: string;
  classroom_name: string | null;
  status: string;
  account_balance: number;
}

interface Parent {
  id: number;
  first_name: string;
  middle_name: string;
  last_name: string;
  full_name: string;
  gender: string;
  email: string;
  phone_number: string;
  alternative_phone: string;
  address: string;
  occupation: string;
  profile_picture: string | null;
  children_count: number;
  children: Child[];
  total_children_balance: number;
}

export default function ParentDetailPage() {
  const router = useRouter();
  const params = useParams();
  const parentId = params.id as string;

  const [parent, setParent] = useState<Parent | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchParent();
  }, [parentId]);

  const fetchParent = async () => {
    try {
      const data = await api.get<Parent>(`/api/school/parents/${parentId}`);
      setParent(data);
    } catch (error) {
      toast.error('Failed to load parent details');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      active: 'bg-green-100 text-green-700',
      inactive: 'bg-gray-100 text-gray-700',
      graduated: 'bg-blue-100 text-blue-700',
      transferred: 'bg-orange-100 text-orange-700',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading parent details...</p>
        </div>
      </div>
    );
  }

  if (!parent) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Parent not found</p>
        <Button onClick={() => router.back()} className="mt-4">
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-[1600px]">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => router.back()}
        size="sm"
        className="hover:bg-gray-100"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back
      </Button>

      {/* Compact Header with Info Grid */}
      <div 
        className="rounded-lg border overflow-hidden"
        style={{ borderColor: '#bcd654' }}
      >
        {/* Header Section */}
        <div 
          className="p-5"
          style={{ backgroundColor: '#D0E76A' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center text-white font-bold text-xl">
                {parent.first_name[0]}{parent.last_name[0]}
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">{parent.full_name}</h1>
                <p className="text-sm text-gray-700 capitalize mt-1">{parent.gender}</p>
              </div>
            </div>
            <Button
              onClick={() => router.push(`/school/parents/${parentId}/edit`)}
              size="sm"
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
          </div>
        </div>

        {/* Info Grid - Super Compact */}
        <div className="bg-white p-5 border-t border-gray-200">
          <div className="grid grid-cols-3 gap-4 text-sm">
            {/* Contact Column */}
            <div className="space-y-3">
              <div>
                <p className="text-xs text-gray-600 mb-1 flex items-center gap-1">
                  <Phone className="w-3 h-3" /> Phone
                </p>
                <p className="font-medium text-gray-900">{parent.phone_number}</p>
              </div>
              
              {parent.alternative_phone && (
                <div>
                  <p className="text-xs text-gray-600 mb-1 flex items-center gap-1">
                    <Phone className="w-3 h-3" /> Alternative
                  </p>
                  <p className="font-medium text-gray-900">{parent.alternative_phone}</p>
                </div>
              )}
              
              {parent.email && (
                <div>
                  <p className="text-xs text-gray-600 mb-1 flex items-center gap-1">
                    <Mail className="w-3 h-3" /> Email
                  </p>
                  <p className="font-medium text-gray-900 break-words">{parent.email}</p>
                </div>
              )}
            </div>

            {/* Location & Occupation Column */}
            <div className="space-y-3">
              {parent.occupation && (
                <div>
                  <p className="text-xs text-gray-600 mb-1 flex items-center gap-1">
                    <Briefcase className="w-3 h-3" /> Occupation
                  </p>
                  <p className="font-medium text-gray-900">{parent.occupation}</p>
                </div>
              )}
              
              {parent.address && (
                <div>
                  <p className="text-xs text-gray-600 mb-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> Address
                  </p>
                  <p className="font-medium text-gray-900">{parent.address}</p>
                </div>
              )}
            </div>

            {/* Financial Column */}
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-gray-600 flex items-center gap-1">
                  <DollarSign className="w-3 h-3" /> Total Balance
                </p>
              </div>
              <p className={`text-2xl font-bold ${
                parent.total_children_balance < 0 ? 'text-red-600' : 'text-green-600'
              }`}>
                KES {Math.abs(parent.total_children_balance).toLocaleString()}
              </p>
              {parent.total_children_balance < 0 && (
                <p className="text-xs text-red-600 mt-1">Outstanding</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Children Section */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="p-5 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Users className="w-5 h-5" />
            Children ({parent.children_count})
          </h2>
        </div>

        {parent.children && parent.children.length > 0 ? (
          <div className="divide-y divide-gray-200">
            {parent.children.map((child) => (
              <div
                key={child.id}
                className="p-4 hover:bg-gray-50 transition-colors cursor-pointer"
                onClick={() => router.push(`/school/students/${child.student_id}`)}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm">
                      {child.student_name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{child.student_name}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-600 mt-0.5">
                        <span>{child.admission_number}</span>
                        <span>•</span>
                        <span className="capitalize">{child.relationship}</span>
                        {child.classroom_name && (
                          <>
                            <span>•</span>
                            <span>{child.classroom_name}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className={`text-sm font-semibold ${
                        child.account_balance < 0 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        KES {Math.abs(child.account_balance).toLocaleString()}
                      </p>
                      {child.account_balance < 0 && (
                        <p className="text-xs text-red-600">Owes</p>
                      )}
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-medium capitalize ${getStatusColor(child.status)}`}>
                      {child.status}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center">
            <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600">No children linked yet</p>
            <p className="text-sm text-gray-500 mt-2">
              Link this parent to students from the student detail page
            </p>
          </div>
        )}
      </div>
    </div>
  );
}