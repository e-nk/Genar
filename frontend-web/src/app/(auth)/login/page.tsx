"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";

type View = "login" | "otp";

export default function LoginPage() {
  const [currentView, setCurrentView] = useState<View>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [tempToken, setTempToken] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = await api.post<{
        success: boolean;
        message: string;
        temp_token: string;
        method: string;
      }>("/api/superadmin/auth/login/", { email, password });

      if (data.success) {
        setTempToken(data.temp_token);
        setCurrentView("otp");
        toast.success(data.message);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Login failed");
    } finally {
      setLoading(false);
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
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      document.getElementById(`otp-${index - 1}`)?.focus();
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
		e.preventDefault();
		const code = otp.join("");
		
		if (code.length !== 6) {
			toast.error("Please enter all 6 digits");
			return;
		}

		setLoading(true);

		try {
			const response = await fetch('https://e-skolhub-dev-production.up.railway.app/api/superadmin/auth/verify-otp/', {
				method: 'POST',
				credentials: 'include',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					temp_token: tempToken,
					code,
				})
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || 'Invalid OTP');
			}

			const data = await response.json();
			
			// Check if cookie was set
			const cookies = document.cookie;
			console.log('Cookies after OTP:', cookies);

			if (data.success) {
				toast.success("Login successful!");
				// Small delay to ensure cookie is set
				setTimeout(() => {
					router.push('/dashboard');
					router.refresh(); // Force refresh to check middleware
				}, 100);
			}
		} catch (error) {
			console.error("OTP Error:", error);
			toast.error(error instanceof Error ? error.message : "Invalid OTP code");
			setOtp(["", "", "", "", "", ""]);
			document.getElementById("otp-0")?.focus();
		} finally {
			setLoading(false);
		}
	};

  const maskEmail = (email: string) => {
    const [username, domain] = email.split("@");
    const masked = username.substring(0, 2) + "***" + username.slice(-2);
    return `${masked}@${domain}`;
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
            <Image src="/logo.png" alt="EskolHub Logo" width={130} height={130} priority />
          </div>

          <h1 className="text-5xl font-bold text-white text-center mb-2">
            Effortlessly Manage Your
          </h1>
          <h1 className="text-5xl font-bold text-[#60A5FA] text-center mb-6">
            School Platform
          </h1>

          <p className="text-white/90 text-center text-lg max-w-md leading-relaxed">
            Super Admin Dashboard - Manage schools, track revenue, and oversee your entire platform
          </p>
        </div>

        <div className="absolute bottom-8 left-0 right-0 text-center">
          <p className="text-white/70 text-base">
            Designed & Developed By <span className="font-semibold text-white">EskolHub</span>
          </p>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-[#F5F5F5]">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex justify-center">
            <Image src="/logo.png" alt="EskolHub Logo" width={80} height={80} />
          </div>

          {currentView === "login" ? (
            <div className="bg-white rounded-lg p-10 shadow-sm">
              <div className="mb-8">
                <h2 className="text-4xl font-bold text-school-primary-black mb-3">
                  Platform Admin
                </h2>
                <p className="text-gray-500 text-base">
                  Sign in to access the super admin dashboard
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
          ) : (
            <div className="bg-white rounded-lg p-10 shadow-sm">
              <div className="mb-8">
                <button
                  onClick={() => setCurrentView("login")}
                  className="text-school-primary-blue hover:underline font-medium mb-4 flex items-center gap-2 text-base"
                >
                  <span>←</span> Back to sign in
                </button>
                <h2 className="text-4xl font-bold text-school-primary-black mb-3">
                  Verify Your Identity
                </h2>
                <p className="text-gray-500 text-base">
                  Enter the 6-digit code sent to {maskEmail(email)}
                </p>
              </div>

              <form onSubmit={handleVerifyOtp} className="space-y-6">
                <div className="space-y-3">
                  <Label className="text-base font-medium text-gray-700">
                    Verification Code
                  </Label>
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
                        className="w-12 h-14 text-center text-xl font-semibold border-gray-300 focus:border-school-primary-blue focus:ring-school-primary-blue"
                      />
                    ))}
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loading || otp.some((d) => !d)}
                  className="w-full h-12 text-base bg-school-primary-blue hover:bg-school-primary-violet text-white font-medium rounded-md"
                >
                  {loading ? "Verifying..." : "Verify & Continue"}
                </Button>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentView("login");
                      setOtp(["", "", "", "", "", ""]);
                    }}
                    className="text-base text-school-primary-blue hover:underline font-medium"
                  >
                    Resend Code
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}