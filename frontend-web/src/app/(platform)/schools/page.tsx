'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogOverlay,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Building2, 
  Plus, 
  Search, 
  MoreVertical,
  CheckCircle,
  XCircle,
  Trash2,
  Sparkles,
	Eye
} from 'lucide-react';
import { toast } from 'sonner';
import type { SchoolListResponse, Organization, CreateSchoolRequest, CreateSchoolResponse } from '@eskolhub/types';

export default function SchoolsPage() {
  const router = useRouter();
  const [schools, setSchools] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [schoolType, setSchoolType] = useState<'single' | 'multi-branch' | 'group'>('single');
	const [selectedSchool, setSelectedSchool] = useState<Organization | null>(null);
	const [showDetailModal, setShowDetailModal] = useState(false);
  
  const [formData, setFormData] = useState<CreateSchoolRequest>({
    name: '',
    code: '',
    subdomain: '',
    is_group: false,
    is_multi_branch: false,
    plan: 'trial',
    max_students: 500,
    max_staff: 50,
    storage_limit_gb: 10,
    admin_email: '',
    admin_password: '',
    admin_first_name: '',
    admin_last_name: '',
  });

  useEffect(() => {
    const token = sessionStorage.getItem('auth_token');
    if (!token) {
      router.push('/login');
      return;
    }
    fetchSchools();
  }, [router, statusFilter, planFilter, searchTerm]);

  const fetchSchools = async () => {
    try {
      const params: Record<string, string> = {};
      if (statusFilter && statusFilter !== 'all') params.status = statusFilter;
      if (planFilter && planFilter !== 'all') params.plan = planFilter;
      if (searchTerm) params.search = searchTerm;

      const queryString = new URLSearchParams(params).toString();
      const data = await api.get<SchoolListResponse>(
        `/api/superadmin/schools${queryString ? `?${queryString}` : ''}`
      );
      setSchools(data.schools);
    } catch (error) {
      toast.error('Failed to fetch schools');
    } finally {
      setLoading(false);
    }
  };

	const viewSchoolDetails = async (schoolId: number) => {
		try {
			const data = await api.get<Organization>(`/api/superadmin/schools/${schoolId}`);
			setSelectedSchool(data);
			setShowDetailModal(true);
		} catch (error) {
			toast.error('Failed to load school details');
		}
	};

  const handleAction = async (schoolId: number, action: 'suspend' | 'activate' | 'delete') => {
    if (action === 'delete' && !confirm('Are you sure? This will permanently delete the school and all its data.')) {
      return;
    }

    try {
      await api.post(`/api/superadmin/schools/${schoolId}/action`, { action });
      toast.success(`School ${action}d successfully`);
      fetchSchools();
    } catch (error) {
      toast.error(`Failed to ${action} school`);
    }
  };

  const validateCode = (code: string) => /^[a-z0-9]+$/.test(code);

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateCode(formData.code)) {
      toast.error('School code must be lowercase alphanumeric only');
      return;
    }

    if (!validateCode(formData.subdomain)) {
      toast.error('Subdomain must be lowercase alphanumeric only');
      return;
    }

    if (formData.admin_password.length < 8) {
      toast.error('Admin password must be at least 8 characters');
      return;
    }

    // Set school type flags
    const dataToSend = {
      ...formData,
      is_group: schoolType === 'group',
      is_multi_branch: schoolType === 'multi-branch',
    };

    setCreating(true);

    try {
      const data = await api.post<CreateSchoolResponse>(
        '/api/superadmin/schools/create',
        dataToSend
      );

      if (data.success) {
        toast.success('School created successfully!');
        setShowCreateModal(false);
        resetForm();
        fetchSchools();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create school');
    } finally {
      setCreating(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      subdomain: '',
      is_group: false,
      is_multi_branch: false,
      plan: 'trial',
      max_students: 500,
      max_staff: 50,
      storage_limit_gb: 10,
      admin_email: '',
      admin_password: '',
      admin_first_name: '',
      admin_last_name: '',
    });
    setSchoolType('single');
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      active: 'bg-green-100 text-green-700 border-green-200',
      trial: 'bg-blue-100 text-blue-700 border-blue-200',
      suspended: 'bg-red-100 text-red-700 border-red-200',
      cancelled: 'bg-gray-100 text-gray-700 border-gray-200',
    };
    return styles[status as keyof typeof styles] || styles.trial;
  };

  const getPlanBadge = (plan: string) => {
    const styles = {
      trial: 'bg-purple-50 text-purple-700',
      starter: 'bg-blue-50 text-blue-700',
      professional: 'bg-indigo-50 text-indigo-700',
      enterprise: 'bg-orange-50 text-orange-700',
    };
    return styles[plan as keyof typeof styles] || styles.trial;
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading schools...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 ">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Schools</h1>
          <p className="text-gray-600 mt-1">Manage all schools on the platform</p>
        </div>
        <Button 
          onClick={() => setShowCreateModal(true)}
          className="bg-school-primary-violet hover:bg-school-primary-blue gap-2"
        >
          <Plus className="w-4 h-4" />
          Add School
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search by name, code, or subdomain..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="trial">Trial</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
          <Select value={planFilter} onValueChange={setPlanFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by plan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Plans</SelectItem>
              <SelectItem value="trial">Trial</SelectItem>
              <SelectItem value="starter">Starter</SelectItem>
              <SelectItem value="professional">Professional</SelectItem>
              <SelectItem value="enterprise">Enterprise</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Schools Grid */}
      <div className="grid grid-cols-1 gap-4">
        {schools.map((school) => (
          <div
            key={school.id}
            className="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-md transition-all"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4 flex-1">
                <div className="p-3 bg-brandtint100 rounded-xl">
                  <Building2 className="w-6 h-6 text-brandtint700" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-900">{school.name}</h3>
                  <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                    <span>Code: <span className="font-mono font-semibold">{school.code}</span></span>
                    <span>•</span>
                    <span>Subdomain: <span className="font-semibold">{school.subdomain}</span></span>
                    <span>•</span>
                    <span>Created: {new Date(school.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-3">
                    <Badge className={getStatusBadge(school.status)}>
                      {school.status}
                    </Badge>
                    <Badge variant="outline" className={getPlanBadge(school.plan)}>
                      {school.plan}
                    </Badge>
                    <span className="text-xs text-gray-500">
                      {school.max_students} students • {school.max_staff} staff
                    </span>
                  </div>
                </div>
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
									<DropdownMenuItem onClick={() => viewSchoolDetails(school.id)}>
										<Eye className="w-4 h-4 mr-2" />
										View Details
									</DropdownMenuItem>
                  {school.status === 'suspended' ? (
                    <DropdownMenuItem onClick={() => handleAction(school.id, 'activate')}>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Activate
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem onClick={() => handleAction(school.id, 'suspend')}>
                      <XCircle className="w-4 h-4 mr-2" />
                      Suspend
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onClick={() => handleAction(school.id, 'delete')}
                    className="text-red-600"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        ))}

        {schools.length === 0 && (
          <div className="text-center py-12">
            <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No schools found</p>
          </div>
        )}
      </div>

      {/* Create School Modal */}
      <Dialog  open={showCreateModal} onOpenChange={setShowCreateModal} >
				<DialogOverlay className="backdrop-blur-xs fixed inset-0 z-40" />
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white/95 border-brandtint200">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-school-primary-violet" />
              Create New School
            </DialogTitle>
            <DialogDescription>
              Add a new school to the platform with custom configuration
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSchool} className="space-y-6 mt-4">
            {/* School Type Selection */}
            <div>
              <Label className="text-base font-semibold mb-3 block">School Type</Label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { value: 'single', label: 'Single School', desc: 'One school, one location' },
                  { value: 'multi-branch', label: 'Multi-Branch', desc: 'One school, multiple campuses' },
                  { value: 'group', label: 'School Group', desc: 'Network of schools' },
                ].map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setSchoolType(type.value as any)}
                    className={`p-4 rounded-lg border-2 text-left transition-all ${
                      schoolType === type.value
                        ? 'border-school-primary-violet bg-brandtint50'
                        : 'border-gray-200 hover:border-brandtint300'
                    }`}
                  >
                    <p className="font-semibold text-sm">{type.label}</p>
                    <p className="text-xs text-gray-600 mt-1">{type.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* School Info */}
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label htmlFor="name">School Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  placeholder="Angaza Academy"
                  required
                />
              </div>
              <div>
                <Label htmlFor="code">Code *</Label>
                <Input
                  id="code"
                  value={formData.code}
                  onChange={(e) => setFormData({...formData, code: e.target.value.toLowerCase()})}
                  placeholder="angaza"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">Lowercase alphanumeric</p>
              </div>
              <div>
                <Label htmlFor="subdomain">Subdomain *</Label>
                <Input
                  id="subdomain"
                  value={formData.subdomain}
                  onChange={(e) => setFormData({...formData, subdomain: e.target.value.toLowerCase()})}
                  placeholder="angaza"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">.eskolhub.com</p>
              </div>
            </div>

            {/* Admin Details */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="admin_first_name">Admin First Name</Label>
                <Input
                  id="admin_first_name"
                  value={formData.admin_first_name}
                  onChange={(e) => setFormData({...formData, admin_first_name: e.target.value})}
                  placeholder="John"
                />
              </div>
              <div>
                <Label htmlFor="admin_last_name">Admin Last Name</Label>
                <Input
                  id="admin_last_name"
                  value={formData.admin_last_name}
                  onChange={(e) => setFormData({...formData, admin_last_name: e.target.value})}
                  placeholder="Doe"
                />
              </div>
              <div className="col-span-2">
                <Label htmlFor="admin_email">Admin Email *</Label>
                <Input
                  id="admin_email"
                  type="email"
                  value={formData.admin_email}
                  onChange={(e) => setFormData({...formData, admin_email: e.target.value})}
                  placeholder="admin@school.com"
                  required
                />
              </div>
              <div className="col-span-2">
                <Label htmlFor="admin_password">Admin Password *</Label>
                <Input
                  id="admin_password"
                  type="password"
                  value={formData.admin_password}
                  onChange={(e) => setFormData({...formData, admin_password: e.target.value})}
                  placeholder="Min 8 characters"
                  required
                  minLength={8}
                />
              </div>
            </div>

            {/* Config */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="plan">Plan</Label>
                <Select value={formData.plan} onValueChange={(value) => setFormData({...formData, plan: value as any})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="trial">Trial</SelectItem>
                    <SelectItem value="starter">Starter</SelectItem>
                    <SelectItem value="professional">Professional</SelectItem>
                    <SelectItem value="enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="max_students">Max Students</Label>
                <Input
                  id="max_students"
                  type="number"
                  value={formData.max_students}
                  onChange={(e) => setFormData({...formData, max_students: parseInt(e.target.value)})}
                />
              </div>
              <div>
                <Label htmlFor="max_staff">Max Staff</Label>
                <Input
                  id="max_staff"
                  type="number"
                  value={formData.max_staff}
                  onChange={(e) => setFormData({...formData, max_staff: parseInt(e.target.value)})}
                />
              </div>
              <div>
                <Label htmlFor="storage_limit_gb">Storage (GB)</Label>
                <Input
                  id="storage_limit_gb"
                  type="number"
                  value={formData.storage_limit_gb}
                  onChange={(e) => setFormData({...formData, storage_limit_gb: parseInt(e.target.value)})}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCreateModal(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={creating}
                className="flex-1 bg-school-primary-violet hover:bg-school-primary-blue"
              >
                {creating ? 'Creating...' : 'Create School'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

			{/* School Detail Modal */}
			<Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
				<DialogContent className="max-w-2xl bg-white/95 backdrop-blur-xl border-brandtint200">
					<DialogHeader>
						<DialogTitle className="text-2xl font-bold flex items-center gap-2">
							<Building2 className="w-6 h-6 text-school-primary-violet" />
							School Details
						</DialogTitle>
					</DialogHeader>

					{selectedSchool && (
						<div className="space-y-6 mt-4">
							<div className="grid grid-cols-2 gap-4">
								<div>
									<Label className="text-sm text-gray-600">School Name</Label>
									<p className="text-base font-semibold">{selectedSchool.name}</p>
								</div>
								<div>
									<Label className="text-sm text-gray-600">Code</Label>
									<p className="text-base font-mono font-semibold">{selectedSchool.code}</p>
								</div>
								<div>
									<Label className="text-sm text-gray-600">Subdomain</Label>
									<p className="text-base font-semibold">{selectedSchool.subdomain}</p>
								</div>
								<div>
									<Label className="text-sm text-gray-600">Status</Label>
									<Badge className={getStatusBadge(selectedSchool.status)}>
										{selectedSchool.status}
									</Badge>
								</div>
								<div>
									<Label className="text-sm text-gray-600">Plan</Label>
									<Badge className={getPlanBadge(selectedSchool.plan)}>
										{selectedSchool.plan}
									</Badge>
								</div>
								<div>
									<Label className="text-sm text-gray-600">Created</Label>
									<p className="text-base">{new Date(selectedSchool.created_at).toLocaleDateString()}</p>
								</div>
								<div>
									<Label className="text-sm text-gray-600">Max Students</Label>
									<p className="text-base font-semibold">{selectedSchool.max_students}</p>
								</div>
								<div>
									<Label className="text-sm text-gray-600">Max Staff</Label>
									<p className="text-base font-semibold">{selectedSchool.max_staff}</p>
								</div>
								<div>
									<Label className="text-sm text-gray-600">Storage Limit</Label>
									<p className="text-base font-semibold">{selectedSchool.storage_limit_gb} GB</p>
								</div>
								<div>
									<Label className="text-sm text-gray-600">Group School</Label>
									<p className="text-base">{selectedSchool.is_group ? 'Yes' : 'No'}</p>
								</div>
							</div>
						</div>
					)}
				</DialogContent>
			</Dialog>
    </div>
  );
}