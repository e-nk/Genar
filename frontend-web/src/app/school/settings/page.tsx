'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useTheme } from '@/contexts/ThemeContext';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Palette,
  Building2,
  Shield,
  Upload,
  RefreshCw,
  Save,
  AlertTriangle,
  Image as ImageIcon,
  Info,
} from 'lucide-react';
import { toast } from 'sonner';
import { SchoolSettings } from '@/types/branding';
import AuthenticatorSetup from '@/components/school/AuthenticatorSetup';

export default function SchoolSettingsPage() {
  const router = useRouter();
  const { refreshBranding } = useTheme();
  const [settings, setSettings] = useState<SchoolSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'branding' | 'info' | 'security'>('branding');
  const [showResetDialog, setShowResetDialog] = useState(false);
  
  // Logo upload states
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [faviconFile, setFaviconFile] = useState<File | null>(null);
  const [faviconPreview, setFaviconPreview] = useState<string | null>(null);
  
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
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
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    setLogoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setLogoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFaviconChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 1 * 1024 * 1024) {
      toast.error('Favicon must be less than 1MB');
      return;
    }

    setFaviconFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setFaviconPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    
    setSaving(true);
    
    try {
      const formData = new FormData();
      
      Object.entries(settings).forEach(([key, value]) => {
        if (key === 'school_logo' || key === 'school_favicon' || 
            key === 'school_logo_url' || key === 'school_favicon_url') {
          return;
        }
        if (value !== null && value !== undefined) {
          formData.append(key, String(value));
        }
      });
      
      if (logoFile) {
        formData.append('school_logo', logoFile);
      }
      if (faviconFile) {
        formData.append('school_favicon', faviconFile);
      }

      const token = localStorage.getItem('auth_token');
      const tenant = window.location.hostname.split('.')[0];
      
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'https://api.genar.app'}/api/school/settings/`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Token ${token}`,
          'X-Tenant': tenant,
        },
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Failed to update settings');
      }
      
      const data = await response.json();
      setSettings(data);
      
      await refreshBranding();
      
      toast.success('Settings updated successfully!');
      
      setLogoFile(null);
      setFaviconFile(null);
      
    } catch (error) {
      console.error('Failed to update settings:', error);
      toast.error('Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  const handleResetConfirm = () => {
    if (!settings) return;
    
    setSettings({
      ...settings,
      primary_color: '#623CA7',
      secondary_color: '#4C1D95',
      accent_color: '#D0E76A',
      button_primary_bg: '#623CA7',
      button_primary_text: '#FFFFFF',
      button_secondary_bg: '#F1F5F9',
      button_secondary_text: '#623CA7',
      heading_color: '#1E293B',
      subheading_color: '#475569',
      body_text_color: '#64748B',
      card_header_bg: '#D0E76A',
      card_header_text: '#1E293B',
    });
    
    setShowResetDialog(false);
    toast.success('Colors reset to defaults. Click Save to apply changes.');
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading settings...</p>
        </div>
      </div>
    );
  }
  
  if (!settings) return null;
  
  return (
    <>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">School Settings</h1>
          <p className="text-gray-600 mt-1">Manage your school's configuration and preferences</p>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg border border-gray-200 mb-6">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('branding')}
              className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors border-b-2 ${
                activeTab === 'branding'
                  ? 'border-school-primary-purple text-school-primary-purple'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <Palette className="w-5 h-5" />
              Branding
            </button>
            
            <button
              onClick={() => setActiveTab('info')}
              className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors border-b-2 ${
                activeTab === 'info'
                  ? 'border-school-primary-purple text-school-primary-purple'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <Building2 className="w-5 h-5" />
              School Info
            </button>
            
            <button
              onClick={() => setActiveTab('security')}
              className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors border-b-2 ${
                activeTab === 'security'
                  ? 'border-school-primary-purple text-school-primary-purple'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <Shield className="w-5 h-5" />
              Security
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Branding Tab */}
          {activeTab === 'branding' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Colors */}
              <div className="lg:col-span-2 space-y-6">
                {/* Logos */}
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Logos & Assets</h3>
                  <div className="grid grid-cols-2 gap-6">
                    {/* School Logo */}
                    <div>
                      <Label className="mb-3 block font-medium">School Logo</Label>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-school-primary-purple transition-colors">
                        {logoPreview ? (
                          <div className="space-y-3">
                            <img src={logoPreview} alt="Logo" className="h-20 mx-auto object-contain" />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => { setLogoFile(null); setLogoPreview(null); }}
                            >
                              Remove
                            </Button>
                          </div>
                        ) : (
                          <>
                            <ImageIcon className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                            <p className="text-sm text-gray-600 mb-1">Upload logo</p>
                            <p className="text-xs text-gray-500">PNG, JPG up to 5MB</p>
                          </>
                        )}
                        <input type="file" accept="image/*" onChange={handleLogoChange} className="hidden" id="logo-upload" />
                        <label htmlFor="logo-upload" className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer text-sm font-medium transition-colors">
                          <Upload className="w-4 h-4" />
                          Choose File
                        </label>
                      </div>
                    </div>

                    {/* Favicon */}
                    <div>
                      <Label className="mb-3 block font-medium">Favicon</Label>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-school-primary-purple transition-colors">
                        {faviconPreview ? (
                          <div className="space-y-3">
                            <img src={faviconPreview} alt="Favicon" className="h-16 mx-auto object-contain" />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => { setFaviconFile(null); setFaviconPreview(null); }}
                            >
                              Remove
                            </Button>
                          </div>
                        ) : (
                          <>
                            <ImageIcon className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                            <p className="text-sm text-gray-600 mb-1">Upload favicon</p>
                            <p className="text-xs text-gray-500">PNG, ICO up to 1MB</p>
                          </>
                        )}
                        <input type="file" accept="image/*" onChange={handleFaviconChange} className="hidden" id="favicon-upload" />
                        <label htmlFor="favicon-upload" className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer text-sm font-medium transition-colors">
                          <Upload className="w-4 h-4" />
                          Choose File
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Brand Colors */}
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">Brand Colors</h3>
                      <p className="text-sm text-gray-600">Define your school's color palette</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowResetDialog(true)}
                    >
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Reset
                    </Button>
                  </div>

                  <div className="space-y-4">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex gap-3">
                      <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-blue-900">
                        Primary color sets your sidebar background. Secondary color can be used for alternative UI elements.
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      {/* Primary Color */}
                      <div>
                        <Label htmlFor="primary_color" className="mb-2 block text-sm font-medium">Primary</Label>
                        <div className="flex gap-2">
                          <input
                            id="primary_color"
                            type="color"
                            value={settings.primary_color}
                            onChange={(e) => setSettings({...settings, primary_color: e.target.value})}
                            className="w-14 h-10 rounded border border-gray-300 cursor-pointer"
                          />
                          <Input
                            value={settings.primary_color}
                            onChange={(e) => setSettings({...settings, primary_color: e.target.value})}
                            className="flex-1 font-mono text-sm"
                          />
                        </div>
                      </div>

                      {/* Secondary Color */}
                      <div>
                        <Label htmlFor="secondary_color" className="mb-2 block text-sm font-medium">Secondary</Label>
                        <div className="flex gap-2">
                          <input
                            id="secondary_color"
                            type="color"
                            value={settings.secondary_color}
                            onChange={(e) => setSettings({...settings, secondary_color: e.target.value})}
                            className="w-14 h-10 rounded border border-gray-300 cursor-pointer"
                          />
                          <Input
                            value={settings.secondary_color}
                            onChange={(e) => setSettings({...settings, secondary_color: e.target.value})}
                            className="flex-1 font-mono text-sm"
                          />
                        </div>
                      </div>

                      {/* Accent Color */}
                      <div>
                        <Label htmlFor="accent_color" className="mb-2 block text-sm font-medium">Accent</Label>
                        <div className="flex gap-2">
                          <input
                            id="accent_color"
                            type="color"
                            value={settings.accent_color}
                            onChange={(e) => setSettings({...settings, accent_color: e.target.value})}
                            className="w-14 h-10 rounded border border-gray-300 cursor-pointer"
                          />
                          <Input
                            value={settings.accent_color}
                            onChange={(e) => setSettings({...settings, accent_color: e.target.value})}
                            className="flex-1 font-mono text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Button Colors */}
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Button Colors</h3>
                  <div className="grid grid-cols-2 gap-6">
                    {/* Primary Buttons */}
                    <div>
                      <Label className="mb-3 block font-medium">Primary Buttons</Label>
                      <div className="space-y-3">
                        <div>
                          <Label htmlFor="button_primary_bg" className="mb-1.5 block text-xs">Background</Label>
                          <div className="flex gap-2">
                            <input
                              type="color"
                              value={settings.button_primary_bg}
                              onChange={(e) => setSettings({...settings, button_primary_bg: e.target.value})}
                              className="w-12 h-9 rounded border border-gray-300 cursor-pointer"
                            />
                            <Input
                              value={settings.button_primary_bg}
                              onChange={(e) => setSettings({...settings, button_primary_bg: e.target.value})}
                              className="flex-1 font-mono text-xs"
                            />
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="button_primary_text" className="mb-1.5 block text-xs">Text</Label>
                          <div className="flex gap-2">
                            <input
                              type="color"
                              value={settings.button_primary_text}
                              onChange={(e) => setSettings({...settings, button_primary_text: e.target.value})}
                              className="w-12 h-9 rounded border border-gray-300 cursor-pointer"
                            />
                            <Input
                              value={settings.button_primary_text}
                              onChange={(e) => setSettings({...settings, button_primary_text: e.target.value})}
                              className="flex-1 font-mono text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Secondary Buttons */}
                    <div>
                      <Label className="mb-3 block font-medium">Secondary Buttons</Label>
                      <div className="space-y-3">
                        <div>
                          <Label htmlFor="button_secondary_bg" className="mb-1.5 block text-xs">Background</Label>
                          <div className="flex gap-2">
                            <input
                              type="color"
                              value={settings.button_secondary_bg}
                              onChange={(e) => setSettings({...settings, button_secondary_bg: e.target.value})}
                              className="w-12 h-9 rounded border border-gray-300 cursor-pointer"
                            />
                            <Input
                              value={settings.button_secondary_bg}
                              onChange={(e) => setSettings({...settings, button_secondary_bg: e.target.value})}
                              className="flex-1 font-mono text-xs"
                            />
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="button_secondary_text" className="mb-1.5 block text-xs">Text</Label>
                          <div className="flex gap-2">
                            <input
                              type="color"
                              value={settings.button_secondary_text}
                              onChange={(e) => setSettings({...settings, button_secondary_text: e.target.value})}
                              className="w-12 h-9 rounded border border-gray-300 cursor-pointer"
                            />
                            <Input
                              value={settings.button_secondary_text}
                              onChange={(e) => setSettings({...settings, button_secondary_text: e.target.value})}
                              className="flex-1 font-mono text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Typography Colors */}
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Typography</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label className="mb-2 block text-sm font-medium">Headings</Label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={settings.heading_color}
                          onChange={(e) => setSettings({...settings, heading_color: e.target.value})}
                          className="w-12 h-9 rounded border border-gray-300 cursor-pointer"
                        />
                        <Input
                          value={settings.heading_color}
                          onChange={(e) => setSettings({...settings, heading_color: e.target.value})}
                          className="flex-1 font-mono text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <Label className="mb-2 block text-sm font-medium">Subheadings</Label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={settings.subheading_color}
                          onChange={(e) => setSettings({...settings, subheading_color: e.target.value})}
                          className="w-12 h-9 rounded border border-gray-300 cursor-pointer"
                        />
                        <Input
                          value={settings.subheading_color}
                          onChange={(e) => setSettings({...settings, subheading_color: e.target.value})}
                          className="flex-1 font-mono text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <Label className="mb-2 block text-sm font-medium">Body Text</Label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={settings.body_text_color}
                          onChange={(e) => setSettings({...settings, body_text_color: e.target.value})}
                          className="w-12 h-9 rounded border border-gray-300 cursor-pointer"
                        />
                        <Input
                          value={settings.body_text_color}
                          onChange={(e) => setSettings({...settings, body_text_color: e.target.value})}
                          className="flex-1 font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Headers */}
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Card Headers</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="mb-2 block text-sm font-medium">Background</Label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={settings.card_header_bg}
                          onChange={(e) => setSettings({...settings, card_header_bg: e.target.value})}
                          className="w-12 h-9 rounded border border-gray-300 cursor-pointer"
                        />
                        <Input
                          value={settings.card_header_bg}
                          onChange={(e) => setSettings({...settings, card_header_bg: e.target.value})}
                          className="flex-1 font-mono text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <Label className="mb-2 block text-sm font-medium">Text</Label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={settings.card_header_text}
                          onChange={(e) => setSettings({...settings, card_header_text: e.target.value})}
                          className="w-12 h-9 rounded border border-gray-300 cursor-pointer"
                        />
                        <Input
                          value={settings.card_header_text}
                          onChange={(e) => setSettings({...settings, card_header_text: e.target.value})}
                          className="flex-1 font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column - Preview */}
              <div className="lg:col-span-1">
                <div className="bg-white rounded-lg border border-gray-200 p-6 sticky top-24">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Live Preview</h3>
                  <div className="space-y-4">
                    {/* Sidebar Preview */}
                    <div>
                      <Label className="mb-2 block text-sm font-medium text-gray-600">Sidebar</Label>
                      <div 
                        className="rounded-lg p-3 text-white"
                        style={{ backgroundColor: settings.primary_color }}
                      >
                        <div className="space-y-2">
                          <div className="px-3 py-2 rounded-lg text-sm bg-white/20 font-medium">
                            Active Item
                          </div>
                          <div className="px-3 py-2 rounded-lg text-sm text-white/80">
                            Inactive Item
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Card Preview */}
                    <div>
                      <Label className="mb-2 block text-sm font-medium text-gray-600">Card</Label>
                      <div className="rounded-lg border border-gray-200 overflow-hidden">
                        <div 
                          className="p-3"
                          style={{
                            backgroundColor: settings.card_header_bg,
                            color: settings.card_header_text
                          }}
                        >
                          <h4 className="font-semibold text-sm">Card Header</h4>
                        </div>
                        <div className="p-3 space-y-2">
                          <h5 className="font-semibold text-sm" style={{ color: settings.heading_color }}>
                            Heading
                          </h5>
                          <p className="text-xs" style={{ color: settings.body_text_color }}>
                            Body text example
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Buttons Preview */}
                    <div>
                      <Label className="mb-2 block text-sm font-medium text-gray-600">Buttons</Label>
                      <div className="space-y-2">
                        <button
                          type="button"
                          className="w-full px-3 py-2 rounded-lg text-sm font-medium"
                          style={{
                            backgroundColor: settings.button_primary_bg,
                            color: settings.button_primary_text
                          }}
                        >
                          Primary Button
                        </button>
                        <button
                          type="button"
                          className="w-full px-3 py-2 rounded-lg text-sm font-medium"
                          style={{
                            backgroundColor: settings.button_secondary_bg,
                            color: settings.button_secondary_text
                          }}
                        >
                          Secondary Button
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* School Info Tab */}
          {activeTab === 'info' && (
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">School Information</h3>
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
                    placeholder="Our vision..."
                    rows={4}
                  />
                </div>
                
                <div className="md:col-span-2">
                  <Label htmlFor="school_mission">Mission Statement</Label>
                  <Textarea
                    id="school_mission"
                    value={settings.school_mission}
                    onChange={(e) => setSettings({...settings, school_mission: e.target.value})}
                    placeholder="Our mission..."
                    rows={4}
                  />
                </div>
                
                <div>
                  <Label htmlFor="school_website">Website</Label>
                  <Input
                    id="school_website"
                    type="url"
                    value={settings.school_website}
                    onChange={(e) => setSettings({...settings, school_website: e.target.value})}
                    placeholder="https://www.yourschool.com"
                  />
                </div>
                
                <div>
                  <Label htmlFor="school_email">Email</Label>
                  <Input
                    id="school_email"
                    type="email"
                    value={settings.school_email}
                    onChange={(e) => setSettings({...settings, school_email: e.target.value})}
                    placeholder="info@yourschool.com"
                  />
                </div>
                
                <div>
                  <Label htmlFor="school_phone">Phone</Label>
                  <Input
                    id="school_phone"
                    value={settings.school_phone}
                    onChange={(e) => setSettings({...settings, school_phone: e.target.value})}
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
                
                <div className="md:col-span-2">
                  <Label htmlFor="school_address">Address</Label>
                  <Textarea
                    id="school_address"
                    value={settings.school_address}
                    onChange={(e) => setSettings({...settings, school_address: e.target.value})}
                    placeholder="123 Education Street, City, State, ZIP"
                    rows={3}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Security Settings</h3>
              
              <div className="space-y-4 mb-6">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <h4 className="font-semibold text-gray-900">Require Two-Factor Authentication</h4>
                    <p className="text-sm text-gray-600">Force all users to enable 2FA</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.require_2fa}
                    onChange={(e) => setSettings({...settings, require_2fa: e.target.checked})}
                    className="w-5 h-5 rounded border-gray-300"
                  />
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <h4 className="font-semibold text-gray-900">Allow Authenticator Apps</h4>
                    <p className="text-sm text-gray-600">Enable Google Authenticator, Authy, etc.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.allow_authenticator}
                    onChange={(e) => setSettings({...settings, allow_authenticator: e.target.checked})}
                    className="w-5 h-5 rounded border-gray-300"
                  />
                </div>
              </div>

              {settings.allow_authenticator && <AuthenticatorSetup />}
            </div>
          )}

          {/* Save Button - Fixed at bottom */}
          <div className="flex items-center justify-end gap-4 mt-6 sticky bottom-0 bg-white p-4 rounded-lg border border-gray-200 shadow-lg">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </form>
      </div>

      {/* Reset Confirmation Dialog */}
      <Dialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-500" />
              Reset Colors to Default?
            </DialogTitle>
            <DialogDescription>
              This will reset all color customizations to the default purple theme. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowResetDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleResetConfirm}>
              Reset Colors
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}