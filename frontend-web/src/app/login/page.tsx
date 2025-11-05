"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Mail, Smartphone, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";

type View = "login" | "choose-method" | "otp";
type Method = "email" | "authenticator" | null;

export default function LoginPage() {
  const [currentView, setCurrentView] = useState<View>("login");
  const [selectedMethod, setSelectedMethod] = useState<Method>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [tempToken, setTempToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [availableMethods, setAvailableMethods] = useState<{
    email: boolean;
    authenticator: boolean;
  }>({ email: true, authenticator: false });
  const router = useRouter();

  // Redirect if already logged in
  useEffect(() => {
    const token = sessionStorage.getItem('auth_token');
    if (token) {
      router.push('/dashboard');
    }
  }, [router]);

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
      }>("/api/superadmin/auth/login/", { email, password });

      if (data.success) {
        setTempToken(data.temp_token);
        
        // Check if user has authenticator enabled
        const hasAuth = data.has_authenticator || false;
        
        setAvailableMethods({
          email: true,
          authenticator: hasAuth
        });

        // If user has authenticator, show choice screen
        // Otherwise, go straight to OTP with email
        if (hasAuth) {
          setCurrentView("choose-method");
        } else {
          setSelectedMethod("email");
          setCurrentView("otp");
        }
        
        toast.success("Login successful! Choose your verification method.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleMethodChoice = async (method: "email" | "authenticator") => {
    setSelectedMethod(method);
    setLoading(true);

    try {
      // Request OTP for the selected method
      await api.post("/api/superadmin/auth/request-otp/", {
        temp_token: tempToken,
        method: method
      });

      if (method === "email") {
        toast.success("Verification code sent to your email");
      } else {
        toast.info("Enter the code from your authenticator app");
      }
      
      setCurrentView("otp");
    } catch (error) {
      toast.error("Failed to send verification code");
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
      const data = await api.post<{
        success: boolean;
        token: string;
        user: { email: string; first_name: string; last_name: string };
      }>("/api/superadmin/auth/verify-otp/", {
        temp_token: tempToken,
        code,
      });

      if (data.success && data.token) {
        sessionStorage.setItem('auth_token', data.token);
        sessionStorage.setItem('user', JSON.stringify(data.user));
        
        toast.success("Login successful!");
        router.push('/dashboard');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Invalid verification code");
      setOtp(["", "", "", "", "", ""]);
      document.getElementById("otp-0")?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!selectedMethod) return;
    
    setLoading(true);
    try {
      await api.post("/api/superadmin/auth/request-otp/", {
        temp_token: tempToken,
        method: selectedMethod
      });
      
      toast.success(selectedMethod === "email" 
        ? "New code sent to your email" 
        : "Use the current code from your authenticator app"
      );
    } catch (error) {
      toast.error("Failed to resend code");
    } finally {
      setLoading(false);
    }
  };

  const maskEmail = (email: string) => {
    const [username, domain] = email.split("@");
    const masked = username.substring(0, 2) + "***" + username.slice(-2);
    return `${masked}@${domain}`;
  };

  const goBack = () => {
    if (currentView === "otp") {
      if (availableMethods.authenticator) {
        setCurrentView("choose-method");
        setOtp(["", "", "", "", "", ""]);
      } else {
        setCurrentView("login");
        setOtp(["", "", "", "", "", ""]);
        setTempToken("");
      }
    } else if (currentView === "choose-method") {
      setCurrentView("login");
      setTempToken("");
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Branded */}
      <div className="hidden lg:flex lg:w-1/2 bg-school-primary-purple relative overflow-hidden">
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
          <div className="relative w-52 h-52 rounded-full bg-white flex items-center justify-center mb-12 shadow-2xl overflow-hidden">
						<Image
							src="/logo.png"
							alt="EskolHub Logo"
							fill
							className="object-contain p-6"
							priority
						/>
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
            <Image src="/logo.png" alt="EskolHub Logo" width={90} height={100} />
          </div>

          {/* Login Form */}
          {currentView === "login" && (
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
                  className="w-full h-12 text-base bg-school-primary-purple hover:bg-school-primary-violet text-white font-medium rounded-md"
                >
                  {loading ? "Signing in..." : "Sign In"}
                </Button>
              </form>
            </div>
          )}

          {/* Choose 2FA Method */}
          {currentView === "choose-method" && (
            <div className="bg-white rounded-lg p-10 shadow-sm">
              <div className="mb-8">
                <button
                  onClick={goBack}
                  className="text-school-primary-blue hover:underline font-medium mb-4 flex items-center gap-2 text-base"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
                <h2 className="text-4xl font-bold text-school-primary-black mb-3">
                  Choose Verification Method
                </h2>
                <p className="text-gray-500 text-base">
                  How would you like to receive your verification code?
                </p>
              </div>

              <div className="space-y-4">
                {/* Email Option */}
                <button
                  onClick={() => handleMethodChoice("email")}
                  disabled={loading}
                  className="w-full p-6 border-2 border-gray-200 rounded-xl hover:border-school-primary-blue hover:bg-brandtint50 transition-all text-left group disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-100 rounded-lg group-hover:bg-blue-200 transition-colors">
                      <Mail className="w-6 h-6 text-blue-700" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-gray-900 mb-1">Email Verification</h3>
                      <p className="text-sm text-gray-600">
                        Get a code sent to {maskEmail(email)}
                      </p>
                    </div>
                    <div className="text-school-primary-blue opacity-0 group-hover:opacity-100 transition-opacity">
                      →
                    </div>
                  </div>
                </button>

                {/* Authenticator App Option */}
                {availableMethods.authenticator && (
                  <button
                    onClick={() => handleMethodChoice("authenticator")}
                    disabled={loading}
                    className="w-full p-6 border-2 border-gray-200 rounded-xl hover:border-school-primary-violet hover:bg-purple-50 transition-all text-left group disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-purple-100 rounded-lg group-hover:bg-purple-200 transition-colors">
                        <Smartphone className="w-6 h-6 text-purple-700" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 mb-1">Authenticator App</h3>
                        <p className="text-sm text-gray-600">
                          Use your authenticator app (Google Authenticator, Authy, etc.)
                        </p>
                      </div>
                      <div className="text-school-primary-violet opacity-0 group-hover:opacity-100 transition-opacity">
                        →
                      </div>
                    </div>
                  </button>
                )}
              </div>

              <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-sm text-blue-900">
                  <strong>Tip:</strong> Authenticator apps are more secure and work offline. 
                  {!availableMethods.authenticator && " You can enable it in Settings after logging in."}
                </p>
              </div>
            </div>
          )}

          {/* OTP Verification */}
          {currentView === "otp" && (
            <div className="bg-white rounded-lg p-10 shadow-sm">
              <div className="mb-8">
                <button
                  onClick={goBack}
                  className="text-school-primary-blue hover:underline font-medium mb-4 flex items-center gap-2 text-base"
                >
                  <ArrowLeft className="w-4 h-4" />
                  {availableMethods.authenticator ? "Change method" : "Back to sign in"}
                </button>
                <h2 className="text-4xl font-bold text-school-primary-black mb-3">
                  Verify Your Identity
                </h2>
                <p className="text-gray-500 text-base">
                  {selectedMethod === "email" 
                    ? `Enter the 6-digit code sent to ${maskEmail(email)}`
                    : "Enter the 6-digit code from your authenticator app"}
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

                {/* Method indicator */}
                <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
                  {selectedMethod === "email" ? (
                    <>
                      <Mail className="w-4 h-4" />
                      <span>Verifying via Email</span>
                    </>
                  ) : (
                    <>
                      <Smartphone className="w-4 h-4" />
                      <span>Verifying via Authenticator App</span>
                    </>
                  )}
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
                    onClick={handleResendCode}
                    disabled={loading || selectedMethod === "authenticator"}
                    className="text-base text-school-primary-blue hover:underline font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {selectedMethod === "email" ? "Resend Code" : "Codes refresh every 30 seconds"}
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