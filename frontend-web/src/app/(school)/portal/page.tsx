'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';
import { getSchoolSubdomain } from '@/lib/context';

export default function SchoolLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  
  const subdomain = getSchoolSubdomain();
  const schoolName = subdomain ? subdomain.charAt(0).toUpperCase() + subdomain.slice(1) : 'School';
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const data = await api.post<{
        success: boolean;
        token: string;
        user: {
          email: string;
          first_name: string;
          last_name: string;
          role: string;
        };
        branch: any;
      }>('/api/school/auth/login', { email, password });
      
      if (data.success && data.token) {
        sessionStorage.setItem('auth_token', data.token);
        sessionStorage.setItem('user', JSON.stringify(data.user));
        sessionStorage.setItem('school_context', 'school');
        
        toast.success('Login successful!');
        router.push('/home');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="min-h-screen flex">
      {/* Left Side - Branded */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-school-primary-blue via-school-primary-violet to-school-primary-violet relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]">
          <div className="absolute top-10 left-10">
            <Image src="/logo.png" alt="" width={120} height={120} className="opacity-50" />
          </div>
          <div className="absolute bottom-20 right-20">
            <Image src="/logo.png" alt="" width={100} height={100} className="opacity-50" />
          </div>
          <div className="absolute top-1/3 right-10">
            <Image src="/logo.png" alt="" width={80} height={80} className="opacity-50" />
          </div>
        </div>

        <div className="relative z-10 flex flex-col justify-center items-center w-full px-12">
          <div className="w-52 h-52 rounded-full bg-white flex items-center justify-center mb-12 shadow-2xl">
            <Image src="/logo.png" alt="School Logo" width={130} height={130} priority />
          </div>

          <h1 className="text-5xl font-bold text-white text-center mb-2">
            Welcome to
          </h1>
          <h1 className="text-5xl font-bold text-[#60A5FA] text-center mb-6">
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
            <Image src="/logo.png" alt="School Logo" width={80} height={80} />
          </div>

          <div className="bg-white rounded-lg p-10 shadow-sm">
            <div className="mb-8">
              <h2 className="text-4xl font-bold text-school-primary-black mb-3">
                {schoolName} Portal
              </h2>
              <p className="text-gray-500 text-base">
                Sign in to access your school account
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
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
                  className="h-12 text-base border-gray-300 focus:border-school-primary-blue focus:ring-school-primary-blue"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-base font-medium text-gray-700">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={loading}
                    className="h-12 text-base border-gray-300 focus:border-school-primary-blue focus:ring-school-primary-blue pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 text-base bg-school-primary-blue hover:bg-school-primary-violet text-white font-medium rounded-md"
              >
                {loading ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}