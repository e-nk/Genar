'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Eye, EyeOff, ArrowLeft, Mail, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';
import { getSchoolSubdomain } from '@/lib/context';

type View = 'login' | 'choose-method' | 'otp' | 'forgot-password' | 'verify-reset-otp' | 'reset-password';
type Method = 'email' | 'authenticator' | null;

interface SchoolBranding {
  school_name: string;
  school_logo_url: string | null;
  school_favicon_url: string | null;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
}

export default function SchoolLoginPage() {
  const [currentView, setCurrentView] = useState<View>('login');
  const [selectedMethod, setSelectedMethod] = useState<Method>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [tempToken, setTempToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasAuthenticator, setHasAuthenticator] = useState(false);
  const [branding, setBranding] = useState<SchoolBranding | null>(null);
  const [brandingLoading, setBrandingLoading] = useState(true);
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const router = useRouter();
  
  const subdomain = getSchoolSubdomain();
  
  // Fetch school branding
  useEffect(() => {
    const fetchBranding = async () => {
      try {
        // Skip auth for branding endpoint as it's public
        const data = await api.get<SchoolBranding>('/api/school/branding', { skipAuth: true });
        setBranding(data);
        
        // Apply favicon if available
        if (data.school_favicon_url) {
          const link = document.querySelector("link[rel*='icon']") as HTMLLinkElement || document.createElement('link');
          link.type = 'image/x-icon';
          link.rel = 'shortcut icon';
          link.href = data.school_favicon_url;
          document.getElementsByTagName('head')[0].appendChild(link);
        }
        
        // Update page title
        document.title = `${data.school_name} - School Portal`;
        
      } catch (error) {
        console.error('Failed to fetch branding:', error);
        // Use defaults if branding fetch fails
        setBranding({
          school_name: subdomain ? subdomain.charAt(0).toUpperCase() + subdomain.slice(1) : 'School',
          school_logo_url: null,
          school_favicon_url: null,
          primary_color: '#623CA7',
          secondary_color: '#D0E76A',
          accent_color: '#EFF6FF',
        });
      } finally {
        setBrandingLoading(false);
      }
    };
    
    fetchBranding();
  }, [subdomain]);
  
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const data = await api.post<{
        success: boolean;
        message: string;
        temp_token: string;
        method: string;
        has_authenticator?: boolean;
      }>('/api/school/auth/login', { email, password });
      
      if (data.success) {
        setTempToken(data.temp_token);
        setHasAuthenticator(data.has_authenticator || false);
        
        if (data.has_authenticator) {
          setCurrentView('choose-method');
        } else {
          setSelectedMethod('email');
          setCurrentView('otp');
        }
        
        toast.success(data.message);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };
  
  const handleMethodChoice = (method: 'email' | 'authenticator') => {
		setSelectedMethod(method);
		
		if (method === 'email') {
			// Re-trigger login with force_email flag
			setLoading(true);
			api.post<{
				success: boolean;
				message: string;
				temp_token: string;
			}>('/api/school/auth/login', { 
				email, 
				password,
				force_email: true  // Force email OTP
			})
			.then((data) => {
				if (data.success) {
					setTempToken(data.temp_token);
					setCurrentView('otp');
					toast.success(data.message);
				}
			})
			.catch((error) => {
				toast.error('Failed to send OTP');
			})
			.finally(() => {
				setLoading(false);
			});
		} else {
			// Authenticator - just show OTP input
			setCurrentView('otp');
			toast.info('Enter the code from your authenticator app');
		}
	};
  
  const handleOtpChange = (index: number, value: string) => {
    if (value.length <= 1 && /^\d*$/.test(value)) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);
      
      if (value && index < 5) {
        document.getElementById(`otp-${index + 1}`)?.focus();
      }
    }
  };
  
  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      document.getElementById(`otp-${index - 1}`)?.focus();
    }
  };
  
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('');
    
    if (code.length !== 6) {
      toast.error('Please enter all 6 digits');
      return;
    }
    
    setLoading(true);
    
    try {
      const data = await api.post<{
        success: boolean;
        token: string;
        user: any;
        branch: any;
      }>('/api/school/auth/verify-otp', {
        temp_token: tempToken,
        code,
      });
      
      if (data.success && data.token) {
        localStorage.setItem('auth_token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('school_context', 'school');
        // Store subdomain for tenant isolation validation
        if (subdomain) {
          localStorage.setItem('school_subdomain', subdomain);
        }

        // Store active branch from login response - CRITICAL for branch isolation
        if (data.branch) {
          localStorage.setItem('active_branch', JSON.stringify(data.branch));
        }

        toast.success('Login successful!');

        // Redirect based on role
        // Admin users go to dashboard, all other users go to their profile
        if (data.user.role === 'admin') {
          router.push('/school/home');
        } else {
          router.push('/school/profile');
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Invalid verification code');
      setOtp(['', '', '', '', '', '']);
      document.getElementById('otp-0')?.focus();
    } finally {
      setLoading(false);
    }
  };
  
  const handleResendCode = async () => {
    if (!selectedMethod || selectedMethod === 'authenticator') return;
    
    setLoading(true);
    try {
      const data = await api.post<{
        success: boolean;
        message: string;
        temp_token: string;
      }>('/api/school/auth/login', { email, password });
      
      if (data.success) {
        setTempToken(data.temp_token);
        setOtp(['', '', '', '', '', '']);
        document.getElementById('otp-0')?.focus();
        toast.success('New code sent to your email');
      }
    } catch (error) {
      toast.error('Failed to resend code');
    } finally {
      setLoading(false);
    }
  };
  
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = await api.post<{
        success: boolean;
        message: string;
        temp_token: string;
      }>('/api/school/auth/forgot-password/', { email: resetEmail });

      if (data.success) {
        setTempToken(data.temp_token);
        setCurrentView('verify-reset-otp');
        toast.success(data.message);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to send reset code');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyResetOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const otpCode = resetOtp.join('');

      if (otpCode.length !== 6) {
        toast.error('Please enter the complete 6-digit code');
        setLoading(false);
        return;
      }

      const data = await api.post<{
        success: boolean;
        message: string;
      }>('/api/school/auth/verify-reset-otp/', {
        temp_token: tempToken,
        otp_code: otpCode,
      });

      if (data.success) {
        toast.success(data.message);
        setCurrentView('reset-password');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Invalid or expired code');
      setResetOtp(['', '', '', '', '', '']);
      document.getElementById('reset-otp-0')?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }

    setLoading(true);
    try {
      const otpCode = resetOtp.join('');
      const data = await api.post<{
        success: boolean;
        message: string;
      }>('/api/school/auth/reset-password/', {
        temp_token: tempToken,
        otp_code: otpCode,
        new_password: newPassword,
      });

      if (data.success) {
        toast.success(data.message);
        setCurrentView('login');
        setResetEmail('');
        setResetOtp(['', '', '', '', '', '']);
        setNewPassword('');
        setConfirmPassword('');
        setTempToken('');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to reset password');
      // Go back to verification step if there's an error
      setCurrentView('verify-reset-otp');
      setResetOtp(['', '', '', '', '', '']);
      setNewPassword('');
      setConfirmPassword('');
    } finally {
      setLoading(false);
    }
  };

  const goBack = () => {
    if (currentView === 'otp') {
      if (hasAuthenticator) {
        setCurrentView('choose-method');
        setOtp(['', '', '', '', '', '']);
      } else {
        setCurrentView('login');
        setOtp(['', '', '', '', '', '']);
        setTempToken('');
      }
    } else if (currentView === 'choose-method') {
      setCurrentView('login');
      setTempToken('');
    } else if (currentView === 'verify-reset-otp') {
      setCurrentView('forgot-password');
      setResetOtp(['', '', '', '', '', '']);
    } else if (currentView === 'reset-password') {
      setCurrentView('verify-reset-otp');
      setNewPassword('');
      setConfirmPassword('');
    } else if (currentView === 'forgot-password') {
      setCurrentView('login');
      setResetEmail('');
    }
  };

  const maskEmail = (email: string) => {
    const [username, domain] = email.split('@');
    const masked = username.substring(0, 2) + '***' + username.slice(-2);
    return `${masked}@${domain}`;
  };
  
  if (brandingLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }
  
  if (!branding) return null;
  
  const logoUrl = branding.school_logo_url || '/logo.png';
  const schoolName = branding.school_name;
  
  return (
    <div className="min-h-screen flex">
      {/* Left Side - Branded */}
      <div 
        className="hidden lg:flex lg:w-1/2 relative overflow-hidden"
        style={{
          background: `linear-gradient(to bottom right, ${branding.primary_color}, ${branding.secondary_color})`
        }}
      >
        <div className="absolute inset-0 opacity-[0.03]">
          <div className="absolute top-10 left-10">
            <Image src={logoUrl} alt="" width={120} height={120} className="opacity-50" />
          </div>
          <div className="absolute bottom-20 right-20">
            <Image src={logoUrl} alt="" width={100} height={100} className="opacity-50" />
          </div>
        </div>

        <div className="relative z-10 flex flex-col justify-center items-center w-full px-12">
          <div 
            className="w-52 h-52 rounded-full flex items-center justify-center mb-12 shadow-2xl"
            style={{ backgroundColor: 'white' }}
          >
            <Image 
              src={logoUrl} 
              alt="School Logo" 
              width={130} 
              height={130} 
              priority 
              className="object-contain"
            />
          </div>

          <h1 className="text-5xl font-bold text-white text-center mb-2">
            Welcome to
          </h1>
          <h1 
            className="text-5xl font-bold text-center mb-6"
            style={{ color: branding.accent_color }}
          >
            {schoolName} Portal
          </h1>

          <p className="text-white/90 text-center text-lg max-w-md leading-relaxed">
            Access your school dashboard, manage students, track attendance, and more.
          </p>
        </div>

        <div className="absolute bottom-8 left-0 right-0 text-center">
          <p className="text-white/70 text-base">
            Powered by <span className="font-semibold text-white">EskolHub</span>
          </p>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-[#F5F5F5]">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex justify-center">
            <Image src={logoUrl} alt="School Logo" width={80} height={80} className="object-contain" />
          </div>

          {/* Login Form */}
          {currentView === 'login' && (
            <div className="bg-white rounded-lg p-10 shadow-sm">
              <div className="mb-8">
                <h2 className="text-4xl font-bold text-school-primary-black mb-3">
                  {schoolName} Portal
                </h2>
                <p className="text-gray-500 text-base">
                  Sign in to access your school account
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-base font-medium text-gray-700">
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="example@mail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={loading}
                    className="h-12 text-base"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-base font-medium text-gray-700">
                      Password
                    </Label>
                    <button
                      type="button"
                      onClick={() => setCurrentView('forgot-password')}
                      className="text-sm hover:underline"
                      style={{ color: branding.primary_color }}
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={loading}
                      className="h-12 text-base pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 text-base"
                  style={{
                    backgroundColor: branding.primary_color,
                  }}
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </Button>
              </form>
            </div>
          )}

          {/* Forgot Password */}
          {currentView === 'forgot-password' && (
            <div className="bg-white rounded-lg p-10 shadow-sm">
              <button
                onClick={goBack}
                className="hover:underline mb-4 flex items-center gap-2"
                style={{ color: branding.primary_color }}
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>

              <div className="mb-8">
                <h2 className="text-4xl font-bold text-school-primary-black mb-3">
                  Forgot Password
                </h2>
                <p className="text-gray-500 text-base">
                  Enter your email address and we'll send you a code to reset your password
                </p>
              </div>

              <form onSubmit={handleForgotPassword} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="reset-email" className="text-base font-medium text-gray-700">
                    Email Address
                  </Label>
                  <Input
                    id="reset-email"
                    type="email"
                    placeholder="example@mail.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                    disabled={loading}
                    className="h-12 text-base"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 text-base"
                  style={{
                    backgroundColor: branding.primary_color,
                  }}
                >
                  {loading ? 'Sending Code...' : 'Send Reset Code'}
                </Button>
              </form>
            </div>
          )}

          {/* Verify Reset OTP */}
          {currentView === 'verify-reset-otp' && (
            <div className="bg-white rounded-lg p-10 shadow-sm">
              <button
                onClick={goBack}
                className="hover:underline mb-4 flex items-center gap-2"
                style={{ color: branding.primary_color }}
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>

              <div className="mb-8">
                <h2 className="text-4xl font-bold text-school-primary-black mb-3">
                  Verify Code
                </h2>
                <p className="text-gray-500 text-base">
                  Enter the 6-digit code sent to your email
                </p>
              </div>

              <form onSubmit={handleVerifyResetOTP} className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-base font-medium text-gray-700">
                    Verification Code
                  </Label>
                  <div className="flex gap-2 justify-between">
                    {resetOtp.map((digit, index) => (
                      <Input
                        key={index}
                        id={`reset-otp-${index}`}
                        type="text"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => {
                          const value = e.target.value;
                          if (!/^\d*$/.test(value)) return;

                          const newOtp = [...resetOtp];
                          newOtp[index] = value;
                          setResetOtp(newOtp);

                          if (value && index < 5) {
                            document.getElementById(`reset-otp-${index + 1}`)?.focus();
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Backspace' && !resetOtp[index] && index > 0) {
                            document.getElementById(`reset-otp-${index - 1}`)?.focus();
                          }
                        }}
                        disabled={loading}
                        className="h-14 text-center text-2xl font-semibold"
                      />
                    ))}
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loading || resetOtp.join('').length !== 6}
                  className="w-full h-12 text-base font-medium"
                  style={{ backgroundColor: branding.primary_color }}
                >
                  {loading ? 'Verifying...' : 'Verify Code'}
                </Button>
              </form>
            </div>
          )}

          {/* Reset Password */}
          {currentView === 'reset-password' && (
            <div className="bg-white rounded-lg p-10 shadow-sm">
              <button
                onClick={goBack}
                className="hover:underline mb-4 flex items-center gap-2"
                style={{ color: branding.primary_color }}
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>

              <div className="mb-8">
                <h2 className="text-4xl font-bold text-school-primary-black mb-3">
                  Create New Password
                </h2>
                <p className="text-gray-500 text-base">
                  Enter your new password
                </p>
              </div>

              <form onSubmit={handleResetPassword} className="space-y-5">

                <div className="space-y-2">
                  <Label htmlFor="new-password" className="text-base font-medium text-gray-700">
                    New Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="new-password"
                      type={showNewPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      disabled={loading}
                      className="h-12 text-base pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                      {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm-password" className="text-base font-medium text-gray-700">
                    Confirm Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      disabled={loading}
                      className="h-12 text-base pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <p className="text-sm text-gray-500">Password must be at least 8 characters</p>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 text-base"
                  style={{
                    backgroundColor: branding.primary_color,
                  }}
                >
                  {loading ? 'Resetting Password...' : 'Reset Password'}
                </Button>
              </form>
            </div>
          )}

          {/* Choose Method */}
          {currentView === 'choose-method' && (
            <div className="bg-white rounded-lg p-10 shadow-sm">
              <button
                onClick={goBack}
                className="hover:underline mb-4 flex items-center gap-2"
                style={{ color: branding.primary_color }}
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              
              <div className="mb-8">
                <h2 className="text-3xl font-bold text-school-primary-black mb-3">
                  Choose Verification Method
                </h2>
                <p className="text-gray-500">
                  How would you like to receive your verification code?
                </p>
              </div>

              <div className="space-y-4">
                <button
                  onClick={() => handleMethodChoice('email')}
                  disabled={loading}
                  className="w-full p-6 border-2 border-gray-200 rounded-xl hover:bg-blue-50 transition-all text-left group"
                  style={{
                    borderColor: branding.accent_color,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = branding.primary_color;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = branding.accent_color;
                  }}
                >
                  <div className="flex items-center gap-4">
                    <div 
                      className="p-3 rounded-lg"
                      style={{ backgroundColor: `${branding.primary_color}20` }}
                    >
                      <Mail className="w-6 h-6" style={{ color: branding.primary_color }} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">Email Verification</h3>
                      <p className="text-sm text-gray-600">Get code sent to {maskEmail(email)}</p>
                    </div>
                  </div>
                </button>

                {hasAuthenticator && (
                  <button
                    onClick={() => handleMethodChoice('authenticator')}
                    disabled={loading}
                    className="w-full p-6 border-2 border-gray-200 rounded-xl hover:bg-purple-50 transition-all text-left group"
                    style={{
                      borderColor: branding.accent_color,
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = branding.secondary_color;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = branding.accent_color;
                    }}
                  >
                    <div className="flex items-center gap-4">
                      <div 
                        className="p-3 rounded-lg"
                        style={{ backgroundColor: `${branding.secondary_color}20` }}
                      >
                        <Smartphone className="w-6 h-6" style={{ color: branding.secondary_color }} />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">Authenticator App</h3>
                        <p className="text-sm text-gray-600">Use your authenticator app</p>
                      </div>
                    </div>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* OTP Verification */}
          {currentView === 'otp' && (
            <div className="bg-white rounded-lg p-10 shadow-sm">
              <button
                onClick={goBack}
                className="hover:underline mb-4 flex items-center gap-2"
                style={{ color: branding.primary_color }}
              >
                <ArrowLeft className="w-4 h-4" />
                {hasAuthenticator ? 'Change method' : 'Back to sign in'}
              </button>

              <div className="mb-8">
                <h2 className="text-3xl font-bold text-school-primary-black mb-3">
                  Verify Your Identity
                </h2>
                <p className="text-gray-500">
                  {selectedMethod === 'email' 
                    ? `Enter the 6-digit code sent to ${maskEmail(email)}`
                    : 'Enter the 6-digit code from your authenticator app'}
                </p>
              </div>

              <form onSubmit={handleVerifyOtp} className="space-y-6">
                <div className="flex gap-2 justify-between">
                  {otp.map((digit, index) => (
                    <Input
                      key={index}
                      id={`otp-${index}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      disabled={loading}
                      className="w-12 h-14 text-center text-xl font-semibold"
                    />
                  ))}
                </div>

                <Button
                  type="submit"
                  disabled={loading || otp.some((d) => !d)}
                  className="w-full h-12"
                  style={{
                    backgroundColor: branding.primary_color,
                  }}
                >
                  {loading ? 'Verifying...' : 'Verify & Continue'}
                </Button>

                {/* Resend Button */}
                {selectedMethod === 'email' && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={handleResendCode}
                      disabled={loading}
                      className="text-sm font-medium hover:underline"
                      style={{ color: branding.primary_color }}
                    >
                      Didn't receive code? Resend
                    </button>
                  </div>
                )}
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}