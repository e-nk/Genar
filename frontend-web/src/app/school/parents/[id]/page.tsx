'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import {
  Upload, X, Users, FileText, CalendarDays, Shield, BookOpen,
  SquarePen, Loader2, Receipt
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';
import UpdateParentModal from '@/components/school/UpdateParentModal';
import { useConfirm } from '@/components/ui/confirm-dialog';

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
  country: string;
  document_type: string;
  document_number: string;
  occupation: string;
  religion: string;
  status: string;
  profile_picture: string | null;
  branch_name: string;
  children_count: number;
  created_at: string;
  updated_at: string;
  children: ParentChild[];
  total_children_balance: number;
}

interface ParentChild {
  id: number;
  student_id: number;
  student_name: string;
  student_photo: string | null;
  student_gender: string;
  admission_number: string;
  classroom_name: string | null;
  relationship: string;
  is_emergency_contact: boolean;
  is_notifiable: boolean;
  status: string;
  account_balance: number;
}

interface FinanceSettings {
  currency_code: string;
  currency_symbol: string;
}

export default function ParentDetailPage() {
  const router = useRouter();
  const params = useParams();
  const parentId = params.id as string;
  const confirm = useConfirm();

  const [parent, setParent] = useState<Parent | null>(null);
  const [loading, setLoading] = useState(true);
  const [financeSettings, setFinanceSettings] = useState<FinanceSettings | null>(null);

  // Photo upload state
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Update parent modal state
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  useEffect(() => {
    fetchParent();
    fetchFinanceSettings();
  }, [parentId]);

  const fetchParent = async () => {
    try {
      const data = await api.get<Parent>(`/api/school/parents/${parentId}/`);
      setParent(data);
    } catch (error) {
      toast.error('Failed to load parent');
    } finally {
      setLoading(false);
    }
  };

  const fetchFinanceSettings = async () => {
    try {
      const data = await api.get<FinanceSettings>('/api/school/finance/settings');
      setFinanceSettings(data);
    } catch (error) {
      console.error('Failed to load finance settings');
    }
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedPhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePhotoUpload = async () => {
    if (!selectedPhoto) {
      toast.error('Please select a photo');
      return;
    }

    setUploadingPhoto(true);

    try {
      const formData = new FormData();
      formData.append('profile_picture', selectedPhoto);

      await api.patch(`/api/school/parents/${parentId}/`, formData);

      toast.success('Photo uploaded successfully');
      setShowPhotoModal(false);
      setSelectedPhoto(null);
      setPhotoPreview(null);
      fetchParent();
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleUnlinkStudent = async (linkId: number, studentName: string) => {
    const confirmed = await confirm({
      title: 'Unlink Student',
      message: `Are you sure you want to unlink ${studentName}?`,
      confirmText: 'Unlink',
      variant: 'warning',
    });
    if (!confirmed) return;

    try {
      const child = parent?.children.find(c => c.id === linkId);
      if (!child) return;

      await api.delete(`/api/school/parents/students/${child.student_id}/parents/${linkId}/unlink/`);
      toast.success('Student unlinked successfully');
      fetchParent();
    } catch (error: any) {
      toast.error(error.message || 'Failed to unlink student');
    }
  };

  const handleDelete = async () => {
    const confirmed = await confirm({
      title: 'Delete Parent',
      message: 'Are you sure you want to delete this parent? This action cannot be undone.',
      confirmText: 'Delete',
      variant: 'danger',
    });
    if (!confirmed) return;

    try {
      await api.delete(`/api/school/parents/${parentId}/`);
      toast.success('Parent deleted successfully');
      router.push('/school/parents');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete parent');
    }
  };

  const handleDownloadProfile = async () => {
    if (!parent) return;

    try {
      toast.info('Generating PDF...');

      // Create the HTML content for the PDF
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Parent Profile - ${parent.full_name}</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              padding: 20px;
              color: #333;
            }
            .header {
              display: flex;
              align-items: center;
              gap: 20px;
              margin-bottom: 20px;
              padding-bottom: 20px;
              border-bottom: 2px solid #D0E76A;
            }
            .photo {
              width: 100px;
              height: 100px;
              border-radius: 50%;
              object-fit: cover;
            }
            .initials {
              width: 100px;
              height: 100px;
              border-radius: 50%;
              background: #1e3a8a;
              color: white;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 36px;
              font-weight: bold;
            }
            .info h1 {
              margin: 0 0 10px 0;
              font-size: 24px;
              color: #1e3a8a;
            }
            .info p {
              margin: 5px 0;
              font-size: 14px;
              color: #666;
            }
            .info .balance {
              font-size: 18px;
              font-weight: bold;
              color: #000;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 20px;
            }
            th {
              background: #f3f4f6;
              padding: 12px;
              text-align: left;
              font-weight: 600;
              border-bottom: 2px solid #ddd;
            }
            td {
              padding: 10px 12px;
              border-bottom: 1px solid #eee;
            }
            tr:hover {
              background: #f9fafb;
            }
            .footer {
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #ddd;
              text-align: center;
              font-size: 12px;
              color: #888;
            }
          </style>
        </head>
        <body>
          <div class="header">
            ${parent.profile_picture
              ? `<img src="${parent.profile_picture}" alt="${parent.full_name}" class="photo">`
              : `<div class="initials">${parent.first_name[0]}${parent.last_name[0]}</div>`
            }
            <div class="info">
              <h1>${parent.full_name}</h1>
              <p class="balance">Total Balance: ${financeSettings?.currency_symbol || ''}${parent.total_children_balance.toLocaleString()}</p>
              <p>Phone: ${parent.phone_number}</p>
              <p>Children: ${parent.children?.length || 0}</p>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Admission No.</th>
                <th>Gender</th>
                <th>Classroom</th>
                <th>Status</th>
                <th>Balance</th>
              </tr>
            </thead>
            <tbody>
              ${parent.children?.map(child => `
                <tr>
                  <td>${child.student_name}</td>
                  <td>${child.admission_number}</td>
                  <td style="text-transform: capitalize;">${child.student_gender}</td>
                  <td>${child.classroom_name || 'N/A'}</td>
                  <td style="text-transform: capitalize;">${child.status}</td>
                  <td>${financeSettings?.currency_symbol || ''}${child.account_balance.toLocaleString()}</td>
                </tr>
              `).join('') || '<tr><td colspan="6" style="text-align: center;">No children linked</td></tr>'}
            </tbody>
          </table>

          <div class="footer">
            Generated on ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </div>
        </body>
        </html>
      `;

      // Create a new window and print to PDF
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();

        // Wait for images to load before printing
        printWindow.onload = () => {
          setTimeout(() => {
            printWindow.print();
            toast.success('PDF ready for download');
          }, 500);
        };
      }
    } catch (error: any) {
      toast.error('Failed to generate PDF');
    }
  };

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading parent...</p>
          </div>
        </div>
      </A4Container>
    );
  }

  if (!parent) {
    return (
      <A4Container>
        <div className="text-center py-12">
          <p className="text-gray-600">Parent not found</p>
          <Button onClick={() => router.push('/school/parents')} className="mt-4">
            Go to Parents
          </Button>
        </div>
      </A4Container>
    );
  }

  return (
    <A4Container>
      <div className="space-y-6">
        {/* Header Section */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="bg-[#D0E76A] px-6 py-4">
            <div className="flex items-start gap-6">
              {/* Profile Photo */}
              <div className="flex-shrink-0">
                <div
                  onClick={() => setShowPhotoModal(true)}
                  className="relative cursor-pointer group"
                  title={parent.profile_picture ? 'Change photo' : 'Set photo'}
                >
                  {parent.profile_picture ? (
                    <Image
                      src={parent.profile_picture}
                      alt={parent.full_name}
                      width={120}
                      height={120}
                      className="w-30 h-30 rounded-full object-cover border-4 border-white shadow-lg"
                    />
                  ) : (
                    <div className="w-30 h-30 rounded-full bg-school-primary-navy flex items-center justify-center text-white font-bold text-3xl shadow-lg">
                      {parent.first_name[0]}{parent.last_name[0]}
                    </div>
                  )}
                  {/* Overlay on hover */}
                  <div className="absolute inset-0 rounded-full bg-black/0 group-hover:bg-black/50 transition-all flex items-center justify-center pointer-events-none">
                    <Upload className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              </div>

              {/* Parent Info */}
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-900 mb-1">{parent.full_name}</h1>
                <p className="text-lg font-semibold text-gray-700 mb-2">
                  Total Balance: {financeSettings?.currency_symbol || ''}{parent.total_children_balance.toLocaleString()}
                </p>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <span>{parent.phone_number}</span>
                  <span>•</span>
                  <span>{parent.children?.length || 0} {parent.children?.length === 1 ? 'Child' : 'Children'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - 2/3 width */}
          <div className="lg:col-span-2 space-y-6">
            {/* Parent Details Card */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3">
                <h3 className="text-sm font-semibold text-gray-900">Parent Details</h3>
              </div>
              <div className="p-5">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Gender</p>
                    <p className="font-medium text-gray-900 capitalize">{parent.gender}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Email</p>
                    <p className="font-medium text-gray-900">{parent.email || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Alternative Phone</p>
                    <p className="font-medium text-gray-900">{parent.alternative_phone || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Country</p>
                    <p className="font-medium text-gray-900">{parent.country || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Document Type</p>
                    <p className="font-medium text-gray-900 capitalize">{parent.document_type?.replace('_', ' ') || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Document Number</p>
                    <p className="font-medium text-gray-900">{parent.document_number || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Occupation</p>
                    <p className="font-medium text-gray-900">{parent.occupation || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Religion</p>
                    <p className="font-medium text-gray-900 capitalize">{parent.religion || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Status</p>
                    <p className="font-medium text-gray-900 capitalize">{parent.status}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Branch</p>
                    <p className="font-medium text-gray-900">{parent.branch_name}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-gray-600">Address</p>
                    <p className="font-medium text-gray-900">{parent.address || 'N/A'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Students Card */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">Students / Children</h3>
                <Button variant="outline" size="sm" className="bg-white">
                  <Users className="w-4 h-4 mr-1" />
                  Link Student
                </Button>
              </div>
              <div className="overflow-x-auto">
                {!parent.children || parent.children.length === 0 ? (
                  <p className="text-center py-4 text-gray-500 text-sm">No children linked</p>
                ) : (
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200 bg-gray-50">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Photo</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Student</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Balance</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Status</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parent.children.map((child) => (
                        <tr key={child.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3">
                            {child.student_photo ? (
                              <Image
                                src={child.student_photo}
                                alt={child.student_name}
                                width={40}
                                height={40}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-school-primary-purple flex items-center justify-center text-white font-semibold text-sm">
                                {child.student_name.split(' ').map(n => n[0]).join('')}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div
                              onClick={() => router.push(`/school/students/${child.student_id}`)}
                              className="cursor-pointer"
                            >
                              <p className="font-medium text-gray-900 text-sm hover:text-school-primary-purple">
                                {child.student_name}
                              </p>
                              <p className="text-xs text-gray-600 capitalize">{child.relationship}</p>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-xs text-gray-600">Balance</p>
                            <p className="font-medium text-gray-900 text-sm">
                              {financeSettings?.currency_symbol || ''}{child.account_balance.toLocaleString()}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col gap-1">
                              {child.is_emergency_contact && (
                                <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded w-fit">
                                  Emergency
                                </span>
                              )}
                              {child.is_notifiable && (
                                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded w-fit">
                                  Notifiable
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUnlinkStudent(child.id, child.student_name);
                              }}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Documents Card */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">Documents</h3>
                <Button variant="outline" size="sm" className="bg-white">
                  <Upload className="w-4 h-4 mr-1" />
                  Upload Document
                </Button>
              </div>
              <div className="p-3">
                <p className="text-center py-2 text-gray-500 text-sm">No record</p>
              </div>
            </div>
          </div>

          {/* Right Column - 1/3 width */}
          <div className="space-y-6">
            {/* Update and Actions Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" onClick={() => setShowUpdateModal(true)}>
                <SquarePen className="w-4 h-4 mr-2" />
                Update
              </Button>
              <div className="relative">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    const dropdown = document.getElementById('actions-dropdown');
                    if (dropdown) dropdown.classList.toggle('hidden');
                  }}
                >
                  Actions
                </Button>
                <div
                  id="actions-dropdown"
                  className="hidden absolute top-full mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-10"
                >
                  <div className="p-2">
                    <button
                      onClick={() => {
                        setShowPhotoModal(true);
                        document.getElementById('actions-dropdown')?.classList.add('hidden');
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <Upload className="w-4 h-4" />
                      <span className="text-sm font-medium">Change Photo</span>
                    </button>
                    <button className="w-full flex items-center gap-3 px-4 py-2 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                      <Users className="w-4 h-4" />
                      <span className="text-sm font-medium">Link Student</span>
                    </button>
                    <button
                      onClick={() => {
                        document.getElementById('actions-dropdown')?.classList.add('hidden');
                        handleDownloadProfile();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <FileText className="w-4 h-4" />
                      <span className="text-sm font-medium">Download Profile</span>
                    </button>
                    <button className="w-full flex items-center gap-3 px-4 py-2 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                      <FileText className="w-4 h-4" />
                      <span className="text-sm font-medium">Send Login Mail</span>
                    </button>
                    <button
                      onClick={() => router.push('/school/parents')}
                      className="w-full flex items-center gap-3 px-4 py-2 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <Users className="w-4 h-4" />
                      <span className="text-sm font-medium">All Parents</span>
                    </button>
                    <button
                      onClick={() => {
                        document.getElementById('actions-dropdown')?.classList.add('hidden');
                        handleDelete();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-left text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <X className="w-4 h-4" />
                      <span className="text-sm font-medium">Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Parent Menu */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3">
                <h3 className="text-sm font-semibold text-gray-900">Parent Menu</h3>
              </div>
              <div className="p-3">
                <div className="space-y-1">
                  <button className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                    <FileText className="w-4 h-4" />
                    <span className="text-sm font-medium">Parent Statement</span>
                  </button>
                  <button className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                    <CalendarDays className="w-4 h-4" />
                    <span className="text-sm font-medium">Parent Absence</span>
                  </button>
                  <button className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                    <BookOpen className="w-4 h-4" />
                    <span className="text-sm font-medium">Parent Classrooms</span>
                  </button>
                  <button className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                    <Receipt className="w-4 h-4" />
                    <span className="text-sm font-medium">Parent Billable Items</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Activity Card */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3">
                <h3 className="text-sm font-semibold text-gray-900">Activity</h3>
              </div>
              <div className="p-4">
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-gray-600">Created</p>
                    <p className="font-medium text-gray-900">
                      {new Date(parent.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Last Updated</p>
                    <p className="font-medium text-gray-900">
                      {new Date(parent.updated_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Upload Photo Modal */}
      {showPhotoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !uploadingPhoto && setShowPhotoModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between" style={{ backgroundColor: '#D0E76A' }}>
              <h2 className="text-lg font-semibold text-gray-900">Upload Profile Photo</h2>
              <button
                type="button"
                onClick={() => setShowPhotoModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
                disabled={uploadingPhoto}
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            <div className="p-6">
              <div className="mb-4">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                  id="photo-input"
                />
                <label
                  htmlFor="photo-input"
                  className="block w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg text-center cursor-pointer hover:border-school-primary-purple transition-colors"
                >
                  <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm text-gray-600">
                    {selectedPhoto ? selectedPhoto.name : 'Click to select photo'}
                  </p>
                </label>
              </div>

              {photoPreview && (
                <div className="mt-4">
                  <p className="text-sm text-gray-600 mb-2">Preview:</p>
                  <div className="relative w-32 h-32 mx-auto">
                    <Image
                      src={photoPreview}
                      alt="Preview"
                      fill
                      className="rounded-full object-cover"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <Button variant="outline" onClick={() => setShowPhotoModal(false)} disabled={uploadingPhoto}>
                Cancel
              </Button>
              <Button
                onClick={handlePhotoUpload}
                disabled={uploadingPhoto || !selectedPhoto}
                className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
              >
                {uploadingPhoto ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  'Upload'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Update Parent Modal */}
      {parent && (
        <UpdateParentModal
          isOpen={showUpdateModal}
          onClose={() => setShowUpdateModal(false)}
          parent={parent}
          onSuccess={fetchParent}
        />
      )}
    </A4Container>
  );
}
