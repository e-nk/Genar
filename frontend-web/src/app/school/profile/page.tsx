'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  User,
  Lock,
  ShieldCheck,
  Users,
  ChevronDown,
  Eye,
  DollarSign,
  RefreshCw,
  Key,
  Info,
  Bookmark,
  Mail,
  Phone,
} from 'lucide-react';
import { toast } from 'sonner';
import AuthenticatorSetup from '@/components/school/AuthenticatorSetup';
import Image from 'next/image';
import Link from 'next/link';
import A4Container from '@/components/A4Container';

interface UserProfile {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  phone?: string;
  profile_picture?: string;
  use_authenticator: boolean;
}

interface LinkedStudent {
  id: number;
  student_id: number;
  student_name: string;
  student_admission_number: string;
  student_profile_picture?: string;
  student_gender: string;
  account_balance: number;
  relationship: string;
  branch_name?: string;
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [linkedStudents, setLinkedStudents] = useState<LinkedStudent[]>([]);
  const [loading, setLoading] = useState(true);

  // Change password state
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const [showActionsMenu, setShowActionsMenu] = useState(false);

  useEffect(() => {
    fetchProfile();
    fetchLinkedStudents();
  }, []);

  const fetchProfile = async () => {
    try {
      const data = await api.get<UserProfile>('/api/school/auth/profile');
      setProfile(data);
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const fetchLinkedStudents = async () => {
    try {
      const data = await api.get<{ linked_students: LinkedStudent[] }>('/api/school/profile/my-children');
      setLinkedStudents(data.linked_students || []);
    } catch (error) {
      console.error('Failed to fetch linked students:', error);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('Please fill all fields');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }

    setChangingPassword(true);
    try {
      await api.post('/api/school/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
      });

      toast.success('Password changed successfully');
      setShowPasswordDialog(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to change password');
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading profile...</p>
          </div>
        </div>
      </A4Container>
    );
  }

  if (!profile) return null;

  return (
    <A4Container>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* Profile Picture */}
            {profile.profile_picture ? (
              <Image
                src={profile.profile_picture}
                alt={`${profile.first_name} ${profile.last_name}`}
                width={80}
                height={80}
                className="rounded-full object-cover"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-school-primary-purple flex items-center justify-center">
                <span className="text-2xl font-bold text-white">
                  {profile.first_name?.[0]}{profile.last_name?.[0]}
                </span>
              </div>
            )}

            {/* Name and Role */}
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {profile.first_name} {profile.last_name}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <Bookmark className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700 capitalize font-medium">{profile.role}</span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <ShieldCheck className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700">
                  {profile.use_authenticator ? '2FA Enabled' : 'None'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowPasswordDialog(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
              style={{ backgroundColor: '#1E293B' }}
            >
              <Key className="w-4 h-4" />
              Change Password
            </button>

            <div className="relative">
              <button
                onClick={() => setShowActionsMenu(!showActionsMenu)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-colors"
              >
                Actions
                <ChevronDown className="w-4 h-4" />
              </button>
              {showActionsMenu && (
                <div className="absolute right-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                  <div className="p-1">
                    <div className="px-3 py-2 text-sm text-gray-500 flex items-center gap-2">
                      <Info className="w-4 h-4" />
                      No actions available
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Content Grid - 3 columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left side - User Details */}
          <div className="space-y-4">
            {/* Account Information */}
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Account Information</h3>
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-gray-500 mb-1">User ID</p>
                  <p className="text-sm font-medium text-gray-900">#{profile.id}</p>
                </div>

                <div>
                  <p className="text-xs text-gray-500 mb-1">Account Type</p>
                  <p className="text-sm font-medium text-gray-900 capitalize">{profile.role}</p>
                </div>

                <div>
                  <p className="text-xs text-gray-500 mb-1">2FA Status</p>
                  <p className="text-sm font-medium text-gray-900">
                    {profile.use_authenticator ? (
                      <span className="text-green-600">Enabled</span>
                    ) : (
                      <span className="text-gray-500">Disabled</span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Contact Details */}
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Contact Details</h3>
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                    <Mail className="w-3 h-3" />
                    Email
                  </p>
                  <p className="text-sm font-medium text-gray-900">{profile.email}</p>
                </div>

                {profile.phone && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      Phone
                    </p>
                    <p className="text-sm font-medium text-gray-900">{profile.phone}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right side - Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Account Security */}
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <div className="flex items-center gap-2 mb-3">
                <ShieldCheck className="w-5 h-5 text-gray-700" />
                <h3 className="text-sm font-semibold text-gray-900">Account Security</h3>
              </div>
              <p className="text-sm text-gray-600 mb-6">
                Add an extra layer of security to your account by enabling two-factor authentication.
              </p>
              <AuthenticatorSetup />
            </div>

            {/* My Children */}
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">My Children</h3>

              {linkedStudents.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-sm text-gray-600">No children linked to your account</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {linkedStudents.map((student) => (
                    <div
                      key={student.id}
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      {/* Profile Picture */}
                      <div className="flex flex-col items-center mb-4">
                        {student.student_profile_picture ? (
                          <Image
                            src={student.student_profile_picture}
                            alt={student.student_name}
                            width={64}
                            height={64}
                            className="rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center">
                            <User className="w-8 h-8 text-gray-400" />
                          </div>
                        )}

                        {/* Name */}
                        <h4 className="mt-3 font-semibold text-gray-900 text-center text-sm">
                          {student.student_name}
                        </h4>
                        <p className="text-xs text-gray-600">{student.student_admission_number}</p>
                      </div>

                      {/* Details */}
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-600">Gender</span>
                          <span className="font-medium text-gray-900 capitalize">
                            {student.student_gender}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-600">Account Balance</span>
                          <span className={`font-medium flex items-center gap-1 ${
                            student.account_balance >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            <DollarSign className="w-3 h-3" />
                            {Math.abs(student.account_balance).toLocaleString()}
                          </span>
                        </div>

                        {student.branch_name && (
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-gray-600">Branch</span>
                            <span className="font-medium text-gray-900">{student.branch_name}</span>
                          </div>
                        )}
                      </div>

                      {/* View Button */}
                      <Link
                        href={`/school/students/${student.student_id}`}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-school-primary-purple text-white rounded-lg hover:opacity-90 transition-opacity text-sm font-medium"
                      >
                        <Eye className="w-4 h-4" />
                        View Profile
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Change Password Dialog */}
      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>
              Enter your current password and a new password to update your account.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="current_password">Current Password</Label>
              <Input
                id="current_password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
              />
            </div>

            <div>
              <Label htmlFor="new_password">New Password</Label>
              <Input
                id="new_password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password (min 8 characters)"
              />
            </div>

            <div>
              <Label htmlFor="confirm_password">Confirm New Password</Label>
              <Input
                id="confirm_password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPasswordDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleChangePassword} disabled={changingPassword}>
              {changingPassword ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Changing...
                </>
              ) : (
                'Change Password'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </A4Container>
  );
}
