'use client';

import { useState, useEffect } from 'react';
import {
  Upload,
  FileSpreadsheet,
  Users,
  GraduationCap,
  UserCircle,
  Building2,
  Download,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Info,
  Lock,
} from 'lucide-react';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';
import { usePermissions } from '@/lib/permissions';

interface ImportOption {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  endpoint: string;
  templateColumns: string[];
}

interface Branch {
  id: number;
  name: string;
}

export default function DataImportPage() {
  const { hasPermission, loading: permissionsLoading } = usePermissions();
  const [activeBranch, setActiveBranch] = useState<Branch | null>(null);
  const [selectedImport, setSelectedImport] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [importResult, setImportResult] = useState<{
    success: boolean;
    message: string;
    details?: {
      total: number;
      imported: number;
      skipped: number;
      errors: string[];
    };
  } | null>(null);

  const canView = hasPermission('view_data_import');
  const canManage = hasPermission('manage_data_import');

  useEffect(() => {
    const branchData = localStorage.getItem('active_branch');
    if (branchData) {
      try {
        setActiveBranch(JSON.parse(branchData));
      } catch (e) {
        console.error('Failed to parse active branch:', e);
      }
    }
  }, []);

  const importOptions: ImportOption[] = [
    {
      id: 'students',
      name: 'Students',
      description: 'Student records',
      icon: <Users className="w-4 h-4" />,
      endpoint: '/api/school/students/import/',
      templateColumns: [
        'first_name*', 'last_name*', 'middle_name', 'gender*', 'date_of_birth*',
        'admission_date*', 'mode_of_learning*', 'status', 'country', 'religion',
        'birth_certificate_number', 'unique_personal_id'
      ],
    },
    {
      id: 'employees',
      name: 'Employees',
      description: 'Staff and teacher records',
      icon: <GraduationCap className="w-4 h-4" />,
      endpoint: '/api/school/employees/import/',
      templateColumns: [
        'first_name*', 'last_name*', 'middle_name', 'gender*', 'email',
        'phone', 'date_of_birth', 'employment_type', 'job_title', 'department'
      ],
    },
    {
      id: 'parents',
      name: 'Parents/Guardians',
      description: 'Parent records linked to students',
      icon: <UserCircle className="w-4 h-4" />,
      endpoint: '/api/school/parents/import/',
      templateColumns: [
        'first_name*', 'last_name*', 'relationship*', 'phone*', 'email',
        'student_admission_number*', 'occupation', 'address'
      ],
    },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    const validTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
    ];

    if (!validTypes.includes(selectedFile.type)) {
      toast.error('Please select a valid Excel (.xlsx, .xls) or CSV file');
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      return;
    }

    setFile(selectedFile);
    setImportResult(null);
  };

  const handleImport = async () => {
    if (!file || !selectedImport) {
      toast.error('Please select a file to import');
      return;
    }

    if (!canManage) {
      toast.error('You do not have permission to import data');
      return;
    }

    const importOption = importOptions.find(opt => opt.id === selectedImport);
    if (!importOption) return;

    setUploading(true);
    setImportResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const token = localStorage.getItem('auth_token');
      const branchData = localStorage.getItem('active_branch');
      const branchId = branchData ? JSON.parse(branchData).id : null;

      const hostname = window.location.hostname;
      let tenant = null;
      if (hostname.includes('.localhost') && hostname !== 'localhost') {
        tenant = hostname.split('.')[0];
      } else if (hostname.includes('.eskolhub.com') &&
                 hostname !== 'eskolhub.com' &&
                 hostname !== 'www.eskolhub.com') {
        tenant = hostname.split('.')[0];
      }

      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Token ${token}`;
      if (tenant) headers['X-Tenant'] = tenant;
      if (branchId) headers['X-Branch'] = branchId.toString();

      const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || 'https://api.eskolhub.com';
      const response = await fetch(`${apiBaseUrl}${importOption.endpoint}`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: formData,
      });

      const result = await response.json();

      if (response.ok) {
        setImportResult({
          success: true,
          message: result.message || 'Import completed successfully',
          details: result.details,
        });
        toast.success('Import completed successfully');
        setFile(null);
        const fileInput = document.getElementById('file-input') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
      } else {
        setImportResult({
          success: false,
          message: result.error || result.message || 'Import failed',
          details: result.details,
        });
        toast.error(result.error || 'Import failed');
      }
    } catch (error: any) {
      console.error('Import error:', error);
      setImportResult({
        success: false,
        message: error.message || 'Failed to import data',
      });
      toast.error('Failed to import data');
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadTemplate = (importId: string) => {
    const importOption = importOptions.find(opt => opt.id === importId);
    if (!importOption) return;

    // Create CSV content with headers
    const headers = importOption.templateColumns.map(col => col.replace('*', ''));

    // Sample data for each import type
    const sampleData: Record<string, string[]> = {
      students: [
        'John', 'Doe', 'Michael', 'male', '2010-05-15',
        '2024-01-10', 'day', 'active', 'Kenya', 'christian',
        'BC123456', 'UPI001'
      ],
      employees: [
        'Jane', 'Smith', 'Ann', 'female', 'jane.smith@school.com',
        '+254712345678', '1985-03-20', 'full_time', 'Teacher', 'Mathematics'
      ],
      parents: [
        'Peter', 'Doe', 'father', '+254700123456', 'peter.doe@email.com',
        'ADM001', 'Engineer', '123 Main Street, Nairobi'
      ],
    };

    const sample = sampleData[importId] || [];
    const csvContent = headers.join(',') + '\n' + sample.join(',') + '\n';

    // Download CSV
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${importId}_import_template.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    toast.success('Template downloaded');
  };

  // Loading state
  if (permissionsLoading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center min-h-[40vh]">
          <div className="text-center">
            <div className="w-10 h-10 border-4 border-gray-300 border-t-gray-800 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-gray-600">Loading...</p>
          </div>
        </div>
      </A4Container>
    );
  }

  // Permission denied
  if (!canView) {
    return (
      <A4Container>
        <div className="flex items-center justify-center min-h-[40vh]">
          <div className="text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-3">
              <Lock className="w-6 h-6 text-red-600" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900 mb-1">Access Denied</h2>
            <p className="text-sm text-gray-600">You don't have permission to view data import.</p>
          </div>
        </div>
      </A4Container>
    );
  }

  return (
    <A4Container>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Upload className="w-5 h-5 text-gray-700" />
            <div>
              <h1 className="text-xl font-bold text-gray-900">Data Import</h1>
              <p className="text-xs text-gray-600">Import data from Excel or CSV files</p>
            </div>
          </div>
          {activeBranch && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium" style={{ backgroundColor: '#D0E76A' }}>
              <Building2 className="w-3.5 h-3.5 text-gray-800" />
              <span className="text-gray-800">{activeBranch.name}</span>
            </div>
          )}
        </div>

        {/* Branch Warning - Compact */}
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2">
          <Info className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <p className="text-xs text-amber-800">
            All imported data will be associated with <strong>{activeBranch?.name || 'your current branch'}</strong>
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Import Options - Compact */}
          <div className="lg:col-span-1 space-y-2">
            <p className="text-xs font-medium text-gray-700 uppercase tracking-wider">Select Data Type</p>
            {importOptions.map((option) => (
              <button
                key={option.id}
                onClick={() => {
                  setSelectedImport(option.id);
                  setFile(null);
                  setImportResult(null);
                }}
                className={`w-full p-3 rounded-lg border transition-all text-left ${
                  selectedImport === option.id
                    ? 'border-gray-900 bg-gray-50'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="p-1.5 rounded-lg flex-shrink-0"
                    style={{ backgroundColor: selectedImport === option.id ? '#D0E76A' : '#F3F4F6' }}
                  >
                    {option.icon}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-medium text-gray-900">{option.name}</h3>
                    <p className="text-xs text-gray-500 truncate">{option.description}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Upload Section */}
          <div className="lg:col-span-2">
            {selectedImport ? (
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                {/* Section Header */}
                <div className="px-4 py-3 flex items-center justify-between" style={{ backgroundColor: '#D0E76A' }}>
                  <h2 className="text-sm font-semibold text-gray-900">
                    Import {importOptions.find(o => o.id === selectedImport)?.name}
                  </h2>
                  <button
                    onClick={() => handleDownloadTemplate(selectedImport)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg bg-white/60 hover:bg-white transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Template
                  </button>
                </div>

                <div className="p-4 space-y-4">
                  {/* Required Columns Info */}
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-xs font-medium text-blue-800 mb-1">Required columns (* = mandatory):</p>
                    <p className="text-xs text-blue-700">
                      {importOptions.find(o => o.id === selectedImport)?.templateColumns.join(', ')}
                    </p>
                  </div>

                  {/* File Upload Area - Compact */}
                  <label
                    htmlFor="file-input"
                    className={`block border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                      file
                        ? 'border-green-300 bg-green-50'
                        : 'border-gray-300 hover:border-gray-400 bg-gray-50'
                    }`}
                  >
                    <input
                      id="file-input"
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    {file ? (
                      <div className="flex flex-col items-center">
                        <FileSpreadsheet className="w-8 h-8 text-green-500 mb-2" />
                        <p className="text-sm font-medium text-gray-900">{file.name}</p>
                        <p className="text-xs text-gray-600">{(file.size / 1024).toFixed(1)} KB</p>
                        <p className="text-xs text-green-600 mt-1">Click to change</p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center">
                        <Upload className="w-8 h-8 text-gray-400 mb-2" />
                        <p className="text-sm font-medium text-gray-900">Drop file or click to browse</p>
                        <p className="text-xs text-gray-500 mt-0.5">Excel or CSV up to 10MB</p>
                      </div>
                    )}
                  </label>

                  {/* Import Button */}
                  <button
                    onClick={handleImport}
                    disabled={!file || uploading || !canManage}
                    className="w-full px-4 py-2.5 rounded-lg text-white text-sm font-medium transition-opacity disabled:opacity-50"
                    style={{ backgroundColor: '#1E293B' }}
                  >
                    {uploading ? (
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Importing...
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-2">
                        <Upload className="w-4 h-4" />
                        Import Data
                      </span>
                    )}
                  </button>

                  {!canManage && (
                    <p className="text-xs text-red-600 text-center">You don't have permission to import data</p>
                  )}

                  {/* Import Result */}
                  {importResult && (
                    <div className={`p-3 rounded-lg ${
                      importResult.success
                        ? 'bg-green-50 border border-green-200'
                        : 'bg-red-50 border border-red-200'
                    }`}>
                      <div className="flex items-start gap-2">
                        {importResult.success ? (
                          <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium ${
                            importResult.success ? 'text-green-800' : 'text-red-800'
                          }`}>
                            {importResult.message}
                          </p>
                          {importResult.details && (
                            <div className="mt-1 text-xs">
                              <p className={importResult.success ? 'text-green-700' : 'text-red-700'}>
                                Total: {importResult.details.total} | Imported: {importResult.details.imported} | Skipped: {importResult.details.skipped}
                              </p>
                              {importResult.details.errors && importResult.details.errors.length > 0 && (
                                <ul className="list-disc list-inside text-red-600 mt-1">
                                  {importResult.details.errors.slice(0, 3).map((error, idx) => (
                                    <li key={idx}>{error}</li>
                                  ))}
                                  {importResult.details.errors.length > 3 && (
                                    <li>+{importResult.details.errors.length - 3} more errors</li>
                                  )}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Instructions - Compact */}
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs font-medium text-gray-700 mb-1">Instructions</p>
                    <ol className="text-xs text-gray-600 space-y-0.5 list-decimal list-inside">
                      <li>Download the template to see the required format</li>
                      <li>Fill in your data following the template structure</li>
                      <li>Upload the file and review import results</li>
                    </ol>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3"
                  style={{ backgroundColor: '#D0E76A' }}
                >
                  <FileSpreadsheet className="w-6 h-6 text-gray-800" />
                </div>
                <h3 className="text-sm font-semibold text-gray-900">Select a data type</h3>
                <p className="text-xs text-gray-600 mt-1">Choose from the options on the left to begin</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </A4Container>
  );
}
