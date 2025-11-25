'use client';

import { useState, useEffect } from 'react';
import { Smartphone, Check, Copy } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { useConfirm } from '@/components/ui/confirm-dialog';
import QRCode from 'qrcode';

export default function AuthenticatorSetup() {
  const confirm = useConfirm();
  const [hasAuthenticator, setHasAuthenticator] = useState(false);
  const [setupMode, setSetupMode] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkAuthenticatorStatus();
  }, []);

  const checkAuthenticatorStatus = async () => {
    try {
      const data = await api.get<{ use_authenticator: boolean }>('/api/school/auth/profile');
      setHasAuthenticator(data.use_authenticator);
    } catch (error) {
      console.error('Failed to check authenticator status:', error);
    }
  };

  const setupAuthenticator = async () => {
    setLoading(true);
    try {
      const data = await api.post<{ qr_code: string; secret: string }>(
        '/api/school/auth/setup-authenticator'
      );
      
      // Generate QR code
      const qrDataUrl = await QRCode.toDataURL(data.qr_code);
      setQrCode(qrDataUrl);
      setSecret(data.secret);
      setSetupMode(true);
      
      toast.success('Scan the QR code with your authenticator app');
    } catch (error) {
      toast.error('Failed to setup authenticator');
    } finally {
      setLoading(false);
    }
  };

  const verifyAndEnable = async () => {
    if (verifyCode.length !== 6) {
      toast.error('Please enter a 6-digit code');
      return;
    }

    setLoading(true);
    try {
      await api.post('/api/school/auth/verify-authenticator', {
        code: verifyCode,
      });
      
      setHasAuthenticator(true);
      setSetupMode(false);
      toast.success('Authenticator app enabled successfully!');
    } catch (error) {
      toast.error('Invalid code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const disableAuthenticator = async () => {
    const confirmed = await confirm({
      title: 'Disable Authenticator',
      message: 'Are you sure you want to disable authenticator app? You will receive OTP via email instead.',
      confirmText: 'Disable',
      variant: 'warning',
    });

    if (!confirmed) return;

    setLoading(true);
    try {
      await api.post('/api/school/auth/disable-authenticator');
      setHasAuthenticator(false);
      toast.success('Authenticator app disabled');
    } catch (error) {
      toast.error('Failed to disable authenticator');
    } finally {
      setLoading(false);
    }
  };

  const copySecret = () => {
    navigator.clipboard.writeText(secret);
    toast.success('Secret key copied to clipboard');
  };

  if (hasAuthenticator) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-6">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-green-100 rounded-lg">
            <Check className="w-6 h-6 text-green-600" />
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-gray-900 mb-1">Authenticator App Enabled</h4>
            <p className="text-sm text-gray-600 mb-4">
              You're using an authenticator app for two-factor authentication.
            </p>
            <Button
              onClick={disableAuthenticator}
              disabled={loading}
              variant="outline"
              size="sm"
            >
              Disable Authenticator
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (setupMode) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h4 className="font-semibold text-gray-900 mb-4">Setup Authenticator App</h4>
        
        <div className="space-y-6">
          {/* Step 1 */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Step 1: Scan QR Code</p>
            <div className="bg-white p-4 rounded-lg border border-gray-200 inline-block">
              <img src={qrCode} alt="QR Code" className="w-48 h-48" />
            </div>
          </div>

          {/* Step 2 */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">
              Step 2: Or enter this code manually
            </p>
            <div className="flex gap-2">
              <Input value={secret} readOnly className="font-mono" />
              <Button onClick={copySecret} variant="outline" size="icon">
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Step 3 */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">
              Step 3: Enter 6-digit code from your app
            </p>
            <div className="flex gap-2">
              <Input
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="max-w-xs font-mono text-center text-lg"
                maxLength={6}
              />
              <Button onClick={verifyAndEnable} disabled={loading || verifyCode.length !== 6}>
                {loading ? 'Verifying...' : 'Verify & Enable'}
              </Button>
            </div>
          </div>

          <Button onClick={() => setSetupMode(false)} variant="ghost">
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
      <div className="flex items-start gap-4">
        <div className="p-3 bg-blue-100 rounded-lg">
          <Smartphone className="w-6 h-6 text-blue-600" />
        </div>
        <div className="flex-1">
          <h4 className="font-semibold text-gray-900 mb-1">Authenticator App</h4>
          <p className="text-sm text-gray-600 mb-4">
            Use an authenticator app like Google Authenticator for more secure two-factor authentication.
          </p>
          <Button onClick={setupAuthenticator} disabled={loading}>
            Setup Authenticator App
          </Button>
        </div>
      </div>
    </div>
  );
}