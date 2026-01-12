'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  Shield, 
  Mail, 
  Smartphone, 
  Key,
  CheckCircle,
  User
} from 'lucide-react';
import { toast } from 'sonner';
import type { SuperAdminUser } from '@genar/types';

export default function SettingsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<SuperAdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAuthenticatorModal, setShowAuthenticatorModal] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [settingUp, setSettingUp] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [disabling, setDisabling] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem('auth_token');
    if (!token) {
      router.push('/login');
      return;
    }
    fetchProfile();
  }, [router]);

  const fetchProfile = async () => {
    try {
      const data = await api.get<SuperAdminUser>('/api/superadmin/auth/profile');
      setProfile(data);
    } catch (error) {
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const setupAuthenticator = async () => {
    setSettingUp(true);
    try {
      const data = await api.post<{
        secret: string;
        qr_code: string;
        uri: string;
      }>('/api/superadmin/auth/setup-authenticator', {});
      
      setSecret(data.secret);
      setQrCode(data.qr_code);
      setShowAuthenticatorModal(true);
    } catch (error) {
      toast.error('Failed to setup authenticator');
    } finally {
      setSettingUp(false);
    }
  };

  const verifyAndEnable = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (verifyCode.length !== 6) {
      toast.error('Please enter a 6-digit code');
      return;
    }

    setVerifying(true);

    try {
      // Use PUT method as defined in backend
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'https://api.genar.app'}/api/superadmin/auth/setup-authenticator/`, {
        method: 'PUT',
        headers: {
          'Authorization': `Token ${sessionStorage.getItem('auth_token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ code: verifyCode })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Verification failed');
      }

      const data = await response.json();

      if (data.success) {
        toast.success('Authenticator app enabled successfully!');
        setShowAuthenticatorModal(false);
        setVerifyCode('');
        setQrCode('');
        setSecret('');
        await fetchProfile(); // Refresh profile to show updated state
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Invalid code. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  const disableAuthenticator = async () => {
    if (!confirm('Are you sure you want to disable authenticator app? You will receive OTP via email instead.')) {
      return;
    }

    setDisabling(true);

    try {
      // Use DELETE method as defined in backend
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'https://api.genar.app'}/api/superadmin/auth/setup-authenticator/`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Token ${sessionStorage.getItem('auth_token')}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to disable authenticator');
      }

      const data = await response.json();

      if (data.success) {
        toast.success('Authenticator app disabled');
        await fetchProfile(); // Refresh profile
      }
    } catch (error) {
      toast.error('Failed to disable authenticator');
    } finally {
      setDisabling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading settings...</p>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Account Settings</h1>
        <p className="text-gray-600 mt-1">Manage your account and security preferences</p>
      </div>

      {/* Profile Section */}
      <div className="bg-white rounded-xl p-8 border border-gray-200">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-brandtint100 rounded-lg">
            <User className="w-5 h-5 text-brandtint700" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Profile Information</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label className="text-sm text-gray-600">Email</Label>
            <p className="text-base font-semibold text-gray-900 mt-1">{profile.email}</p>
          </div>
          <div>
            <Label className="text-sm text-gray-600">Name</Label>
            <p className="text-base font-semibold text-gray-900 mt-1">
              {profile.first_name} {profile.last_name}
            </p>
          </div>
          <div>
            <Label className="text-sm text-gray-600">Phone</Label>
            <p className="text-base font-semibold text-gray-900 mt-1">{profile.phone || 'Not set'}</p>
          </div>
          <div>
            <Label className="text-sm text-gray-600">Last Login</Label>
            <p className="text-base font-semibold text-gray-900 mt-1">
              {profile.last_login ? new Date(profile.last_login).toLocaleString() : 'Never'}
            </p>
          </div>
        </div>
      </div>

      {/* Security Section */}
      <div className="bg-white rounded-xl p-8 border border-gray-200">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-green-100 rounded-lg">
            <Shield className="w-5 h-5 text-green-700" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Security & Authentication</h2>
        </div>

        {/* OTP Status */}
        <div className="space-y-6">
          <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Mail className="w-5 h-5 text-blue-700" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Email OTP</p>
                <p className="text-sm text-gray-600">Receive verification codes via email</p>
              </div>
            </div>
            <Badge className="bg-green-100 text-green-700 border-green-200">
              <CheckCircle className="w-3 h-3 mr-1" />
              Always Active
            </Badge>
          </div>

          {/* Authenticator App */}
          <div className="flex items-center justify-between p-4 bg-brandtint50 rounded-lg border border-brandtint200">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-brandtint100 rounded-lg">
                <Smartphone className="w-5 h-5 text-brandtint700" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Authenticator App</p>
                <p className="text-sm text-gray-600">
                  {profile.use_authenticator && profile.otp_enabled
                    ? 'Use app instead of email for OTP codes' 
                    : 'Add extra security with Google Authenticator'}
                </p>
              </div>
            </div>
            {profile.use_authenticator && profile.otp_enabled ? (
              <div className="flex items-center gap-3">
                <Badge className="bg-green-100 text-green-700 border-green-200">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Enabled
                </Badge>
                <Button
                  onClick={disableAuthenticator}
                  disabled={disabling}
                  variant="outline"
                  size="sm"
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  {disabling ? 'Disabling...' : 'Disable'}
                </Button>
              </div>
            ) : (
              <Button
                onClick={setupAuthenticator}
                disabled={settingUp}
                className="bg-school-primary-violet hover:bg-school-primary-blue"
              >
                {settingUp ? 'Setting up...' : 'Enable'}
              </Button>
            )}
          </div>

          {/* Info Box */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="flex gap-3">
              <Key className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-amber-900 mb-1">How 2FA Works</p>
                <ul className="text-sm text-amber-800 space-y-1">
                  <li>• <strong>Email OTP:</strong> Always available. You'll receive a 6-digit code via email.</li>
                  <li>• <strong>Authenticator App:</strong> Once enabled, you'll use your authenticator app instead of email codes.</li>
                  <li>• Setup Google Authenticator, Authy, or any TOTP-compatible app.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Authenticator Setup Modal */}
      <Dialog open={showAuthenticatorModal} onOpenChange={setShowAuthenticatorModal}>
        <DialogContent className="max-w-md bg-white/95 backdrop-blur-xl border-brandtint200">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold flex items-center gap-2">
              <Smartphone className="w-6 h-6 text-school-primary-violet" />
              Setup Authenticator App
            </DialogTitle>
            <DialogDescription>
              Scan the QR code with your authenticator app
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 mt-4">
            {/* QR Code */}
            <div className="bg-white p-6 rounded-lg border-2 border-dashed border-gray-300">
              {qrCode && (
                <img 
                  src={qrCode} 
                  alt="QR Code" 
                  className="w-full max-w-[200px] mx-auto"
                />
              )}
            </div>

            {/* Manual Entry */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-xs text-gray-600 mb-2">Can't scan? Enter this key manually:</p>
              <p className="font-mono text-sm font-semibold text-gray-900 break-all">{secret}</p>
            </div>

            {/* Verify Code */}
            <form onSubmit={verifyAndEnable} className="space-y-4">
              <div>
                <Label htmlFor="verify_code">Enter 6-digit code from app</Label>
                <Input
                  id="verify_code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="text-center text-2xl tracking-widest"
                  required
                  disabled={verifying}
                />
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowAuthenticatorModal(false);
                    setVerifyCode('');
                    setQrCode('');
                    setSecret('');
                  }}
                  disabled={verifying}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={verifyCode.length !== 6 || verifying}
                  className="flex-1 bg-school-primary-violet hover:bg-school-primary-blue"
                >
                  {verifying ? 'Verifying...' : 'Verify & Enable'}
                </Button>
              </div>
            </form>

            {/* Instructions */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-xs font-semibold text-blue-900 mb-2">Recommended Apps:</p>
              <ul className="text-xs text-blue-800 space-y-1">
                <li>• Google Authenticator (iOS/Android)</li>
                <li>• Microsoft Authenticator (iOS/Android)</li>
                <li>• Authy (iOS/Android/Desktop)</li>
              </ul>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}