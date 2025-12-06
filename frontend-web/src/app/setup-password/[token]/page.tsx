'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import { Eye, EyeOff, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';
import { getSchoolSubdomain } from '@/lib/context';

interface EmployeeInfo {
  first_name: string;
  last_name: string;
  email: string;
  job_title: string | null;
  branch_name: string | null;
}

interface SchoolBranding {
  school_name: string;
  school_logo_url: string | null;
  primary_color: string;
  secondary_color: string;
}

type PageState = 'loading' | 'valid' | 'invalid' | 'success';

export default function SetupPasswordPage() {
  const [pageState, setPageState] = useState<PageState>('loading');
  const [employee, setEmployee] = useState<EmployeeInfo | null>(null);
  const [branding, setBranding] = useState<SchoolBranding | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [userEmail, setUserEmail] = useState('');

  const router = useRouter();
  const params = useParams();
  const token = params.token as string;
  const subdomain = getSchoolSubdomain();

  // Fetch branding and validate token on load
  useEffect(() => {
    const init = async () => {
      // Fetch branding
      try {
        const brandingData = await api.get<SchoolBranding>('/api/school/branding', { skipAuth: true });
        setBranding(brandingData);
        document.title = `Set Up Your Account - ${brandingData.school_name}`;
      } catch {
        setBranding({
          school_name: subdomain ? subdomain.charAt(0).toUpperCase() + subdomain.slice(1) : 'School',
          school_logo_url: null,
          primary_color: '#24326B',
          secondary_color: '#D0E76A',
        });
      }

      // Validate token
      try {
        const data = await api.get<{ valid: boolean; employee: EmployeeInfo; error?: string }>(
          `/api/school/auth/validate-invite/${token}/`,
          { skipAuth: true }
        );

        if (data.valid && data.employee) {
          setEmployee(data.employee);
          setPageState('valid');
        } else {
          setErrorMessage(data.error || 'Invalid invite link');
          setPageState('invalid');
        }
      } catch (error: unknown) {
        const err = error as { message?: string };
        setErrorMessage(err.message || 'Invalid or expired invite link');
        setPageState('invalid');
      }
    };

    if (token) {
      init();
    }
  }, [token, subdomain]);

  const validatePassword = () => {
    if (password.length < 8) {
      return 'Password must be at least 8 characters long';
    }
    if (password !== confirmPassword) {
      return 'Passwords do not match';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationError = validatePassword();
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setSubmitting(true);

    try {
      const data = await api.post<{ success: boolean; message: string; email: string }>(
        `/api/school/auth/setup-password/${token}/`,
        { password, confirm_password: confirmPassword },
        { skipAuth: true }
      );

      if (data.success) {
        setUserEmail(data.email);
        setPageState('success');
        toast.success('Password set successfully!');
      }
    } catch (error: unknown) {
      const err = error as { message?: string };
      toast.error(err.message || 'Failed to set password');
    } finally {
      setSubmitting(false);
    }
  };

  const goToLogin = () => {
    router.push('/school/portal');
  };

  // Password strength indicator
  const getPasswordStrength = () => {
    if (!password) return { strength: 0, label: '', color: '' };

    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;

    if (strength <= 2) return { strength: 1, label: 'Weak', color: 'bg-red-500' };
    if (strength <= 4) return { strength: 2, label: 'Medium', color: 'bg-yellow-500' };
    return { strength: 3, label: 'Strong', color: 'bg-green-500' };
  };

  const passwordStrength = getPasswordStrength();

  // Loading state
  if (pageState === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-[#24326B] mx-auto" />
          <p className="mt-4 text-slate-600">Validating your invite...</p>
        </div>
      </div>
    );
  }

  // Invalid/expired token
  if (pageState === 'invalid') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
            {branding?.school_logo_url && (
              <div className="mb-6 flex justify-center">
                <Image
                  src={branding.school_logo_url}
                  alt={branding?.school_name || 'School'}
                  width={80}
                  height={80}
                  className="object-contain"
                />
              </div>
            )}

            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="h-8 w-8 text-red-600" />
            </div>

            <h1 className="text-2xl font-bold text-slate-800 mb-2">Invalid Invite Link</h1>
            <p className="text-slate-600 mb-6">{errorMessage}</p>

            <Button
              onClick={goToLogin}
              className="w-full"
              style={{ backgroundColor: branding?.primary_color || '#24326B' }}
            >
              Go to Login
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Success state
  if (pageState === 'success') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
            {branding?.school_logo_url && (
              <div className="mb-6 flex justify-center">
                <Image
                  src={branding.school_logo_url}
                  alt={branding?.school_name || 'School'}
                  width={80}
                  height={80}
                  className="object-contain"
                />
              </div>
            )}

            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>

            <h1 className="text-2xl font-bold text-slate-800 mb-2">Account Setup Complete!</h1>
            <p className="text-slate-600 mb-6">
              Your password has been set successfully. You can now login with your email:
            </p>

            <div className="bg-slate-50 rounded-lg p-3 mb-6">
              <p className="font-medium text-slate-800">{userEmail}</p>
            </div>

            <Button
              onClick={goToLogin}
              className="w-full"
              style={{ backgroundColor: branding?.primary_color || '#24326B' }}
            >
              Go to Login
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Main form
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Header */}
          <div
            className="p-6 text-center text-white"
            style={{
              background: `linear-gradient(135deg, ${branding?.primary_color || '#24326B'} 0%, ${branding?.secondary_color || '#1a2550'} 100%)`,
            }}
          >
            {branding?.school_logo_url && (
              <div className="mb-4 flex justify-center">
                <Image
                  src={branding.school_logo_url}
                  alt={branding?.school_name || 'School'}
                  width={64}
                  height={64}
                  className="object-contain rounded-lg bg-white/10 p-2"
                />
              </div>
            )}
            <h1 className="text-2xl font-bold mb-1">Welcome to {branding?.school_name}</h1>
            <p className="text-white/80 text-sm">Set up your account password</p>
          </div>

          {/* Employee Info */}
          {employee && (
            <div className="px-6 pt-6">
              <div className="bg-slate-50 rounded-lg p-4">
                <p className="text-sm text-slate-500 mb-1">Setting up account for:</p>
                <p className="font-semibold text-slate-800">
                  {employee.first_name} {employee.last_name}
                </p>
                <p className="text-sm text-slate-600">{employee.email}</p>
                {employee.job_title && (
                  <p className="text-sm text-slate-500 mt-1">{employee.job_title}</p>
                )}
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="password">New Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="pr-10"
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {/* Password strength indicator */}
              {password && (
                <div className="space-y-1">
                  <div className="flex gap-1">
                    {[1, 2, 3].map((level) => (
                      <div
                        key={level}
                        className={`h-1 flex-1 rounded-full transition-colors ${
                          level <= passwordStrength.strength ? passwordStrength.color : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-slate-500">
                    Password strength: <span className="font-medium">{passwordStrength.label}</span>
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  className="pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {confirmPassword && password !== confirmPassword && (
                <p className="text-xs text-red-500">Passwords do not match</p>
              )}
            </div>

            <div className="text-xs text-slate-500 space-y-1">
              <p>Password requirements:</p>
              <ul className="list-disc list-inside space-y-0.5">
                <li className={password.length >= 8 ? 'text-green-600' : ''}>
                  At least 8 characters
                </li>
                <li className={/[A-Z]/.test(password) && /[a-z]/.test(password) ? 'text-green-600' : ''}>
                  Mix of uppercase and lowercase letters
                </li>
                <li className={/[0-9]/.test(password) ? 'text-green-600' : ''}>
                  At least one number
                </li>
              </ul>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={submitting || password.length < 8 || password !== confirmPassword}
              style={{ backgroundColor: branding?.primary_color || '#24326B' }}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Setting Password...
                </>
              ) : (
                'Set Password & Continue'
              )}
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-slate-500 mt-4">
          Already have an account?{' '}
          <button onClick={goToLogin} className="text-[#24326B] hover:underline font-medium">
            Login here
          </button>
        </p>
      </div>
    </div>
  );
}
