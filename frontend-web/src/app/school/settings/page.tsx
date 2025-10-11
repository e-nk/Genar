'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Settings, 
  Palette, 
  Building2, 
  Image as ImageIcon,
  Smartphone,
  Check,
  Shield,
  Upload
} from 'lucide-react';
import { toast } from 'sonner';
import AuthenticatorSetup from '@/components/school/AuthenticatorSetup';

interface SchoolSettings {
  id: number;
  // Branding
  school_logo: string | null;
  school_logo_url: string | null;
  school_favicon: string | null;
  school_favicon_url: string | null;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  // School Info
  school_motto: string;
  school_vision: string;
  school_mission: string;
  school_website: string;
  school_email: string;
  school_phone: string;
  school_address: string;
  // Academic
  term_system: string;
  grading_system: string;
  academic_year_start_month: number;
  // Fees
  late_payment_penalty: string;
  early_payment_discount: string;
  // Communication
  sms_sender_name: string;
  email_from_address: string;
  // Notifications
  notify_fee_due: boolean;
  notify_attendance: boolean;
  notify_discipline: boolean;
  // Security
  require_2fa: boolean;
  allow_authenticator: boolean;
}

export default function SchoolSettingsPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<SchoolSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'branding' | 'info' | 'academic' | 'security'>('branding');
  
  // Logo upload states
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [faviconFile, setFaviconFile] = useState<File | null>(null);
  const [faviconPreview, setFaviconPreview] = useState<string | null>(null);
  
  useEffect(() => {
    const token = sessionStorage.getItem('auth_token');
    if (!token) {
      router.push('/portal');
      return;
    }
    
    fetchSettings();
  }, [router]);
  
  const fetchSettings = async () => {
    try {
      const data = await api.get<SchoolSettings>('/api/school/settings');
      setSettings(data);
      
      // Set logo previews from existing URLs
      if (data.school_logo_url) {
        setLogoPreview(data.school_logo_url);
      }
      if (data.school_favicon_url) {
        setFaviconPreview(data.school_favicon_url);
      }
    } catch (error) {
      console.error('Failed to fetch settings:', error);
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };
  
  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handleFaviconChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFaviconFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFaviconPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    
    setSaving(true);
    
    try {
      const formData = new FormData();
      
      // Add files if uploaded
      if (logoFile) {
        formData.append('school_logo', logoFile);
      }
      if (faviconFile) {
        formData.append('school_favicon', faviconFile);
      }
      
      // Add other fields based on active tab
      if (activeTab === 'branding') {
        formData.append('primary_color', settings.primary_color);
        formData.append('secondary_color', settings.secondary_color);
        formData.append('accent_color', settings.accent_color);
      } else if (activeTab === 'info') {
        formData.append('school_motto', settings.school_motto);
        formData.append('school_vision', settings.school_vision);
        formData.append('school_mission', settings.school_mission);
        formData.append('school_website', settings.school_website);
        formData.append('school_email', settings.school_email);
        formData.append('school_phone', settings.school_phone);
        formData.append('school_address', settings.school_address);
      } else if (activeTab === 'academic') {
        formData.append('term_system', settings.term_system);
        formData.append('grading_system', settings.grading_system);
        formData.append('academic_year_start_month', settings.academic_year_start_month.toString());
      } else if (activeTab === 'security') {
        formData.append('require_2fa', settings.require_2fa.toString());
        formData.append('allow_authenticator', settings.allow_authenticator.toString());
      }
      
      // Use fetch directly for FormData
      const token = sessionStorage.getItem('auth_token');
      const response = await fetch('https://api.eskolhub.com/api/school/settings/', {
        method: 'PATCH',
        headers: {
          'Authorization': `Token ${token}`,
          'X-Tenant': window.location.hostname.split('.')[0],
        },
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Failed to update settings');
      }
      
      const data = await response.json();
      setSettings(data);
      
      toast.success('Settings updated successfully!');
      
      // Clear file states
      setLogoFile(null);
      setFaviconFile(null);
      
    } catch (error) {
      console.error('Failed to update settings:', error);
      toast.error('Failed to update settings');
    } finally {
      setSaving(false);
    }
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading settings...</p>
        </div>
      </div>
    );
  }
  
  if (!settings) return null;
  
  const tabs = [
    { id: 'branding', label: 'Branding', icon: Palette },
    { id: 'info', label: 'School Info', icon: Building2 },
    { id: 'security', label: 'Security', icon: Shield },
  ];
  
  return (
    <div className="flex gap-8">
			{/* Sidebar */}
      <div className="w-64 flex-shrink-0">
        <div className="bg-white rounded-xl border border-gray-200 p-4 sticky top-24">
          <h3 className="text-sm font-semibold text-gray-900 mb-4 px-2">Settings</h3>
          <nav className="space-y-1">
            <button
              onClick={() => setActiveTab('branding')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-base transition-colors text-left ${
                activeTab === 'branding'
                  ? 'bg-school-primary-blue text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Palette className="w-5 h-5" />
              Branding
            </button>
            
            <button
              onClick={() => setActiveTab('info')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-base transition-colors text-left ${
                activeTab === 'info'
                  ? 'bg-school-primary-blue text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Building2 className="w-5 h-5" />
              School Info
            </button>
            
            <button
              onClick={() => setActiveTab('security')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-base transition-colors text-left ${
                activeTab === 'security'
                  ? 'bg-school-primary-blue text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Shield className="w-5 h-5" />
              Security
            </button>
          </nav>
        </div>
      </div>    
      
      {/* Content */}
			<div className="flex-1">
        {loading ? (
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-gray-600">Loading settings...</p>
            </div>
          </div>
        ) : (
      <form onSubmit={handleSubmit}>
        <div className="bg-white rounded-xl p-8 border border-gray-200">
          {/* Branding Tab */}
          {activeTab === 'branding' && (
            <div className="space-y-8">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-1">School Branding</h2>
                <p className="text-gray-600">Customize your school's visual identity</p>
              </div>
              
              {/* Logo Upload */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label className="text-base font-semibold mb-3 block">School Logo</Label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-school-primary-violet transition-colors">
                    {logoPreview ? (
                      <div className="space-y-4">
                        <img
                          src={logoPreview}
                          alt="School Logo"
                          className="max-h-32 mx-auto object-contain"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => document.getElementById('logo-upload')?.click()}
                        >
                          Change Logo
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <ImageIcon className="w-16 h-16 text-gray-400 mx-auto" />
                        <div>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => document.getElementById('logo-upload')?.click()}
                          >
                            <Upload className="w-4 h-4 mr-2" />
                            Upload Logo
                          </Button>
                          <p className="text-sm text-gray-500 mt-2">PNG, JPG up to 5MB</p>
                        </div>
                      </div>
                    )}
                    <input
                      id="logo-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleLogoChange}
                      className="hidden"
                    />
                  </div>
                </div>
                
                {/* Favicon Upload */}
                <div>
                  <Label className="text-base font-semibold mb-3 block">Favicon</Label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-school-primary-violet transition-colors">
                    {faviconPreview ? (
                      <div className="space-y-4">
                        <img
                          src={faviconPreview}
                          alt="Favicon"
                          className="max-h-16 mx-auto object-contain"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => document.getElementById('favicon-upload')?.click()}
                        >
                          Change Favicon
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <ImageIcon className="w-12 h-12 text-gray-400 mx-auto" />
                        <div>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => document.getElementById('favicon-upload')?.click()}
                          >
                            <Upload className="w-4 h-4 mr-2" />
                            Upload Favicon
                          </Button>
                          <p className="text-sm text-gray-500 mt-2">ICO, PNG 32x32px</p>
                        </div>
                      </div>
                    )}
                    <input
                      id="favicon-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleFaviconChange}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>
              
              {/* Color Pickers */}
              <div>
                <Label className="text-base font-semibold mb-4 block">Brand Colors</Label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <Label htmlFor="primary_color" className="mb-2 block">Primary Color</Label>
                    <div className="flex gap-3 items-center">
                      <input
                        id="primary_color"
                        type="color"
                        value={settings.primary_color}
                        onChange={(e) => setSettings({...settings, primary_color: e.target.value})}
                        className="w-20 h-12 rounded border border-gray-300 cursor-pointer"
                      />
                      <Input
                        value={settings.primary_color}
                        onChange={(e) => setSettings({...settings, primary_color: e.target.value})}
                        placeholder="#0F1932"
                        className="flex-1"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="secondary_color" className="mb-2 block">Secondary Color</Label>
                    <div className="flex gap-3 items-center">
                      <input
                        id="secondary_color"
                        type="color"
                        value={settings.secondary_color}
                        onChange={(e) => setSettings({...settings, secondary_color: e.target.value})}
                        className="w-20 h-12 rounded border border-gray-300 cursor-pointer"
                      />
                      <Input
                        value={settings.secondary_color}
                        onChange={(e) => setSettings({...settings, secondary_color: e.target.value})}
                        placeholder="#24326B"
                        className="flex-1"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="accent_color" className="mb-2 block">Accent Color</Label>
                    <div className="flex gap-3 items-center">
                      <input
                        id="accent_color"
                        type="color"
                        value={settings.accent_color}
                        onChange={(e) => setSettings({...settings, accent_color: e.target.value})}
                        className="w-20 h-12 rounded border border-gray-300 cursor-pointer"
                      />
                      <Input
                        value={settings.accent_color}
                        onChange={(e) => setSettings({...settings, accent_color: e.target.value})}
                        placeholder="#EFF6FF"
                        className="flex-1"
                      />
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Preview */}
              <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                <Label className="text-base font-semibold mb-4 block">Preview</Label>
                <div 
                  className="rounded-lg p-6 text-center"
                  style={{
                    backgroundColor: settings.primary_color,
                    color: '#ffffff'
                  }}
                >
                  <div className="inline-block">
                    {logoPreview && (
                      <img src={logoPreview} alt="Preview" className="h-16 mb-4" />
                    )}
                    <h3 className="text-2xl font-bold">Your School Name</h3>
                    <Button
                      type="button"
                      style={{
                        backgroundColor: settings.secondary_color
                      }}
                      className="mt-4"
                    >
                      Sample Button
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {/* School Info Tab */}
          {activeTab === 'info' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-1">School Information</h2>
                <p className="text-gray-600">Basic information about your school</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <Label htmlFor="school_motto">School Motto</Label>
                  <Input
                    id="school_motto"
                    value={settings.school_motto}
                    onChange={(e) => setSettings({...settings, school_motto: e.target.value})}
                    placeholder="Excellence in Education"
                  />
                </div>
                
                <div className="md:col-span-2">
                  <Label htmlFor="school_vision">Vision Statement</Label>
                  <Textarea
                    id="school_vision"
                    value={settings.school_vision}
                    onChange={(e) => setSettings({...settings, school_vision: e.target.value})}
                    placeholder="Our vision for the future..."
                    rows={3}
                  />
                </div>
                
                <div className="md:col-span-2">
                  <Label htmlFor="school_mission">Mission Statement</Label>
                  <Textarea
                    id="school_mission"
                    value={settings.school_mission}
                    onChange={(e) => setSettings({...settings, school_mission: e.target.value})}
                    placeholder="Our mission..."
                    rows={3}
                  />
                </div>
                
                <div>
                  <Label htmlFor="school_email">School Email</Label>
                  <Input
                    id="school_email"
                    type="email"
                    value={settings.school_email}
                    onChange={(e) => setSettings({...settings, school_email: e.target.value})}
                    placeholder="info@school.com"
                  />
                </div>
                
                <div>
                  <Label htmlFor="school_phone">School Phone</Label>
                  <Input
                    id="school_phone"
                    value={settings.school_phone}
                    onChange={(e) => setSettings({...settings, school_phone: e.target.value})}
                    placeholder="+254 700 000000"
                  />
                </div>
                
                <div>
                  <Label htmlFor="school_website">Website</Label>
                  <Input
                    id="school_website"
                    type="url"
                    value={settings.school_website}
                    onChange={(e) => setSettings({...settings, school_website: e.target.value})}
                    placeholder="https://school.com"
                  />
                </div>
                
                <div className="md:col-span-2">
                  <Label htmlFor="school_address">Physical Address</Label>
                  <Textarea
                    id="school_address"
                    value={settings.school_address}
                    onChange={(e) => setSettings({...settings, school_address: e.target.value})}
                    placeholder="123 School Street, City, Country"
                    rows={2}
                  />
                </div>
              </div>
            </div>
          )}
          
          {/* Academic Tab */}
          {activeTab === 'academic' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-1">Academic Settings</h2>
                <p className="text-gray-600">Configure academic year and grading systems</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="term_system">Term System</Label>
                  <select
                    id="term_system"
                    value={settings.term_system}
                    onChange={(e) => setSettings({...settings, term_system: e.target.value})}
                    className="w-full h-10 px-3 border border-gray-300 rounded-md"
                  >
                    <option value="3_terms">3 Terms</option>
                    <option value="2_semesters">2 Semesters</option>
                  </select>
                </div>
                
                <div>
                  <Label htmlFor="grading_system">Grading System</Label>
                  <select
                    id="grading_system"
                    value={settings.grading_system}
                    onChange={(e) => setSettings({...settings, grading_system: e.target.value})}
                    className="w-full h-10 px-3 border border-gray-300 rounded-md"
                  >
                    <option value="percentage">Percentage</option>
                    <option value="gpa">GPA</option>
                    <option value="letter">Letter Grades</option>
                  </select>
                </div>
                
                <div>
                  <Label htmlFor="academic_year_start_month">Academic Year Start Month</Label>
                  <select
                    id="academic_year_start_month"
                    value={settings.academic_year_start_month}
                    onChange={(e) => setSettings({...settings, academic_year_start_month: parseInt(e.target.value)})}
                    className="w-full h-10 px-3 border border-gray-300 rounded-md"
                  >
                    {Array.from({length: 12}, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {new Date(2000, i, 1).toLocaleString('default', { month: 'long' })}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
          
          {/* Security Tab */}
					{activeTab === 'security' && (
						<div className="space-y-8">
							<div>
								<h2 className="text-2xl font-bold text-gray-900 mb-1">Security Settings</h2>
								<p className="text-gray-600">Configure authentication and security options</p>
							</div>
							
							{/* 2FA Settings */}
							<div className="space-y-4">
								<label className="flex items-start gap-3 p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
									<input
										type="checkbox"
										checked={settings.require_2fa}
										onChange={(e) => setSettings({...settings, require_2fa: e.target.checked})}
										className="mt-1"
									/>
									<div>
										<div className="font-semibold text-gray-900">Require 2FA for All Users</div>
										<div className="text-sm text-gray-600">Force all users to enable two-factor authentication</div>
									</div>
								</label>
								
								<label className="flex items-start gap-3 p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
									<input
										type="checkbox"
										checked={settings.allow_authenticator}
										onChange={(e) => setSettings({...settings, allow_authenticator: e.target.checked})}
										className="mt-1"
									/>
									<div>
										<div className="font-semibold text-gray-900">Allow Authenticator Apps</div>
										<div className="text-sm text-gray-600">Enable Google Authenticator and other TOTP apps</div>
									</div>
								</label>
							</div>

							{/* Authenticator Setup */}
							<div className="border-t border-gray-200 pt-8">
								<h3 className="text-xl font-bold text-gray-900 mb-4">Your Authenticator App</h3>
								<AuthenticatorSetup/>
							</div>
						</div>
					)}
          
          {/* Save Button */}
          <div className="flex justify-end pt-6 border-t border-gray-200 mt-8">
            <Button
              type="submit"
              disabled={saving}
              className="bg-school-primary-violet hover:bg-school-primary-blue px-8"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </form>
		)}			
    </div>
		</div>
  );
}