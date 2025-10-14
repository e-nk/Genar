'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Edit, Phone, Mail, MapPin, Briefcase, Users, User, DollarSign } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface Child {
  id: number;
  student_id: number;
  student_name: string;
  admission_number: string;
  classroom_name: string | null;
  relationship: string;
  status: string;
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
      toast.error('Failed to load parent');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      active: 'bg-green-100 text-green-700',
      inactive: 'bg-gray-100 text-gray-700',
      suspended: 'bg-red-100 text-red-700',
      graduated: 'bg-blue-100 text-blue-700',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading parent...</p>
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
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Button
          variant="ghost"
          onClick={() => router.push('/school/people/parents')}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Parents
        </Button>

        <div className="flex items-start justify-between">
          <div className="flex items-start gap-6">
            {/* Profile Picture */}
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center text-white text-3xl font-bold">
              {parent.profile_picture ? (
                <img
                  src={parent.profile_picture}
                  alt={parent.full_name}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <span>{parent.first_name[0]}{parent.last_name[0]}</span>
              )}
            </div>

            {/* Parent Info */}
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{parent.full_name}</h1>
              <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                <span className="capitalize">{parent.gender}</span>
                {parent.occupation && (
                  <>
                    <span>•</span>
                    <span>{parent.occupation}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <Button
            variant="outline"
            onClick={() => router.push(`/school/parents/${parentId}/edit`)}
          >
            <Edit className="w-4 h-4 mr-2" />
            Edit
          </Button>
        </div>
      </div>

      {/* Contact Information */}
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Contact Information</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Phone className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Phone Number</p>
              <p className="text-base font-medium text-gray-900">{parent.phone_number}</p>
            </div>
          </div>

          {parent.alternative_phone && (
            <div className="flex items-start gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Phone className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Alternative Phone</p>
                <p className="text-base font-medium text-gray-900">{parent.alternative_phone}</p>
              </div>
            </div>
          )}

          {parent.email && (
            <div className="flex items-start gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Mail className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Email</p>
                <p className="text-base font-medium text-gray-900">{parent.email}</p>
              </div>
            </div>
          )}

          {parent.address && (
            <div className="flex items-start gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <MapPin className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Address</p>
                <p className="text-base font-medium text-gray-900">{parent.address}</p>
              </div>
            </div>
          )}

          {parent.occupation && (
            <div className="flex items-start gap-3">
              <div className="p-2 bg-indigo-100 rounded-lg">
                <Briefcase className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Occupation</p>
                <p className="text-base font-medium text-gray-900">{parent.occupation}</p>
              </div>
            </div>
          )}
        </div>
      </div>

			{/* Financial Overview */}
			<div className="bg-white rounded-xl p-6 border border-gray-200">
				<h2 className="text-xl font-bold text-gray-900 mb-6">Financial Overview</h2>

				<div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
					<div>
						<p className="text-sm text-gray-600 mb-1">Total Children Account Balance</p>
						<p className={`text-2xl font-bold ${
							parent.total_children_balance < 0 ? 'text-red-600' : 'text-green-600'
						}`}>
							KES {Math.abs(parent.total_children_balance).toLocaleString()}
						</p>
						{parent.total_children_balance < 0 && (
							<p className="text-sm text-red-600 mt-1">Outstanding Balance</p>
						)}
					</div>
					<div className="p-3 bg-blue-100 rounded-lg">
						<DollarSign className="w-8 h-8 text-blue-600" />
					</div>
				</div>

				{/* Individual Children Balances */}
				{parent.children && parent.children.length > 0 && (
					<div className="mt-4 space-y-2">
						<p className="text-sm font-medium text-gray-700 mb-2">Individual Balances:</p>
						{parent.children.map((child: any) => (
							<div key={child.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
								<p className="text-sm text-gray-900">{child.student_name}</p>
								<p className={`text-sm font-medium ${
									child.account_balance < 0 ? 'text-red-600' : 'text-green-600'
								}`}>
									KES {Math.abs(child.account_balance).toLocaleString()}
									{child.account_balance < 0 && <span className="text-xs ml-1">(Owes)</span>}
								</p>
							</div>
						))}
					</div>
				)}
			</div>

      {/* Linked Children */}
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">
            Children ({parent.children_count})
          </h2>
        </div>

        {parent.children && parent.children.length > 0 ? (
          <div className="space-y-3">
            {parent.children.map((child) => (
              <div
                key={child.id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors cursor-pointer"
                onClick={() => router.push(`/school/people/students/${child.student_id}`)}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                    {child.student_name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{child.student_name}</p>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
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
                <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(child.status)}`}>
                  {child.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 bg-gray-50 rounded-lg border border-gray-200">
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