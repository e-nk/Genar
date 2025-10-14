'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  DollarSign,
  Calendar,
  FileText,
  Settings,
  Bell,
  LogOut,
  ChevronDown,
  Building2,
  Check,
  BookOpenText, // New icon for Curricula/general academic items
  UserCheck, // New icon for Attendance
  DoorOpen, // New icon for Classrooms
	Shield
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
// import router from 'next/router'; // Removed unused import

interface SchoolBranding {
  school_logo_url: string | null;
  primary_color: string;
  secondary_color: string;
}

// --- NEW MENU STRUCTURE ---
interface SubMenuItem {
  label: string;
  href: string;
}

interface MenuSection {
  label: string;
  icon: any; // Lucide icon component
  items: SubMenuItem[];
}

const sidebarMenus: Record<string, MenuSection> = {
  dashboard: {
    label: 'Dashboard',
    icon: LayoutDashboard,
    items: [{ label: 'Home', href: '/school/home' }], // Added a dummy item for consistent rendering/logic
  },
  academics: {
    label: 'Academics',
    icon: GraduationCap,
    items: [
      { label: 'Curricula', href: '/school/academics/curricula' },
      { label: 'Classrooms', href: '/school/academics/classrooms' },
      { label: 'Attendance', href: '/school/academics/attendance' },
      // Added a few more for the old structure's paths to be accessible
      // { label: 'Classes', href: '/school/academics/classes' },
      // { label: 'Subjects', href: '/school/academics/subjects' },
      // { label: 'Terms', href: '/school/academics/terms' },
    ],
  },
  people: {
    label: 'People',
    icon: Users,
    items: [
      { label: 'Students', href: '/school/students' },
      { label: 'Staff', href: '/school/staff' },
      { label: 'Parents', href: '/school/parents' },
    ],
  },
  finance: {
    label: 'Finance',
    icon: DollarSign,
    items: [
      { label: 'Fee Structures', href: '/school/finance/fee-structures' },
      { label: 'Invoices', href: '/school/finance/invoices' },
      { label: 'Receipts', href: '/school/finance/receipts' },
      { label: 'Reports', href: '/school/finance/reports' },
    ],
  },
  settings: {
    label: 'Settings',
    icon: Settings,
    items: [
      { label: 'School Settings', href: '/school/settings' },
      { label: 'Branches', href: '/school/branches' },
			{ label: 'Roles & Permissions', href: '/school/settings/roles'},
    ],
  },
};

// --- Helper to determine the main nav items for the top bar ---
const mainNavItems = [
  sidebarMenus.dashboard,
  sidebarMenus.academics,
  sidebarMenus.people,
  sidebarMenus.finance,
  sidebarMenus.settings,
];


// --- Helper to map icon names for the grid layout ---
const getSubItemIcon = (label: string) => {
  switch (label) {
    case 'Curricula':
    case 'Subjects':
      return BookOpenText;
    case 'Classrooms':
    case 'Classes':
      return DoorOpen;
    case 'Attendance':
      return UserCheck;
    case 'Fee Structures':
    case 'Invoices':
    case 'Receipts':
      return FileText;
    case 'Reports':
      return FileText; // You can change this
    case 'Students':
    case 'Staff':
    case 'Parents':
    case 'All Students':
    case 'All Staff':
    case 'All Parents':
      return Users;
    case 'Branches':
      return Building2;
    case 'School Settings':
    case 'Branding':
    case 'School Info':
    case 'Security':
      return Settings;
		case 'Roles & Permissions':
      return Shield;
    default:
      return Check; // Default fallback icon
  }
};


export default function SchoolTopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [branding, setBranding] = useState<SchoolBranding | null>(null);
  const [user, setUser] = useState<any>(null);
  const [branches, setBranches] = useState<any[]>([]);
	const [activeBranch, setActiveBranch] = useState<any>(null);
	const [showBranchMenu, setShowBranchMenu] = useState(false);
	const [isMultiBranch, setIsMultiBranch] = useState(false);

  useEffect(() => {
    // Fetch branding
    const fetchBranding = async () => {
      try {
        const data = await api.get<SchoolBranding>('/api/school/branding');
        setBranding(data);
      } catch (error) {
        console.error('Failed to fetch branding:', error);
      }
    };

    // Fetch branches
		const fetchBranches = async () => {
			try {
				const data = await api.get<{ branches: any[] }>('/api/school/branches');
				setBranches(data.branches);
				setIsMultiBranch(data.branches.length > 1);
				
				// Set active branch - try to get from session storage or default to main branch
				const storedBranch = sessionStorage.getItem('active_branch');
				if (storedBranch) {
					setActiveBranch(JSON.parse(storedBranch));
				} else {
					// Default to main branch
					const mainBranch = data.branches.find((b: any) => b.is_main);
					if (mainBranch) {
						setActiveBranch(mainBranch);
						sessionStorage.setItem('active_branch', JSON.stringify(mainBranch));
					}
				}
			} catch (error) {
				console.error('Failed to fetch branches:', error);
			}
		};

    // Get user from session
    const userStr = sessionStorage.getItem('user');
    if (userStr) {
      setUser(JSON.parse(userStr));
    }

    fetchBranding();
		fetchBranches();
  }, []);

	
  const handleLogout = async () => {
    try {
      await api.post('/api/school/auth/logout');
      sessionStorage.clear();
      toast.success('Logged out successfully');
      router.push('/school/portal');
    } catch (error) {
      console.error('Logout failed:', error);
      sessionStorage.clear();
      router.push('/school/portal');
    }
  };

	const switchBranch = async (branch: any) => {
		try {
			await api.post('/api/school/branches/switch', { branch_id: branch.id });
			setActiveBranch(branch);
			sessionStorage.setItem('active_branch', JSON.stringify(branch));
			setShowBranchMenu(false);
			toast.success(`Switched to ${branch.name}`);
			
			// Refresh the page to reload data for the new branch
			window.location.reload();
		} catch (error) {
			toast.error('Failed to switch branch');
		}
	};

  const logoUrl = branding?.school_logo_url || '/logo.png';
  const primaryColor = branding?.primary_color || '#0F1932';

  return (
    <>
      {/* Backdrop */}
      {(openMenu || showBranchMenu) && (
				<div
					className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
					onMouseEnter={() => {
						setOpenMenu(null);
						setShowBranchMenu(false);
					}}
				/>
			)}

      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="px-6 py-3">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <Link href="/school/home" className="flex items-center gap-3">
              <Image
                src={logoUrl}
                alt="School Logo"
                width={150}
                height={80}
                className="object-contain max-h-12"
              />
            </Link>

            {/* Navigation Menu */}
            <div className="flex items-center gap-2">
              {mainNavItems.map((item) => {
                const Icon = item.icon;
                
                // Determine if the current main menu item is active
                const isActive = item.items.some((sub) => pathname.startsWith(sub.href));
                const isOpen = openMenu === item.label;

                // Dashboard is a direct link, others are dropdowns
                if (item.label === 'Dashboard') {
                  return (
                    <Link
                      key={item.label}
                      href="/school/home" // Use explicit home link
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-base font-medium transition-all ${
                        pathname === item.items[0].href // Only active if exact match for dashboard
                          ? 'text-white'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                      style={
                        pathname === item.items[0].href
                          ? { backgroundColor: primaryColor }
                          : undefined
                      }
                    >
                      <Icon className="w-5 h-5" />
                      {item.label}
                    </Link>
                  );
                }

                // Dropdown menu items
                return (
                  <div
                    key={item.label}
                    className="relative"
                    onMouseEnter={() => setOpenMenu(item.label)}
                    onMouseLeave={() => setOpenMenu(null)}
                  >
                    <button
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-base font-medium transition-all ${
                        isActive || isOpen
                          ? 'text-white'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                      style={
                        isActive || isOpen
                          ? { backgroundColor: primaryColor }
                          : undefined
                      }
                    >
                      <Icon className="w-5 h-5" />
                      {item.label}
                      <ChevronDown className="w-4 h-4" />
                    </button>

                    {/* Dropdown with padding bridge */}
										{isOpen && item.items && (
											<>
												{/* Invisible bridge to prevent gap hover issues */}
												<div className="absolute top-full left-0 right-0 h-2" />

												<div className="absolute top-full left-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-200 p-6 z-50 min-w-[600px]">
													<div className="mb-4 flex items-center gap-3 pb-4 border-b border-gray-200">
														<div
															className="p-2 rounded-lg"
															style={{ backgroundColor: `${primaryColor}20` }}
														>
															<Icon
																className="w-6 h-6"
																style={{ color: primaryColor }}
															/>
														</div>
														<div>
															<h3 className="text-xl font-bold text-gray-900">
																{item.label}
															</h3>
															<p className="text-sm text-gray-500">
																Navigate {item.label.toLowerCase()} sections
															</p>
														</div>
													</div>

													{/* Grid layout for sub-items - now based on the flat 'items' array */}
													<div className="grid grid-cols-3 gap-3">
														{item.items.map((subItem) => {
															// Use the helper to get the icon
															const SubIcon = getSubItemIcon(subItem.label);
															
															// Check if this sub-item is the currently active one
															const isSubItemActive = pathname === subItem.href || pathname.startsWith(subItem.href + '/');

															return (
																<Link
																	key={subItem.href}
																	href={subItem.href}
																	className={`flex flex-col items-center gap-2 p-4 rounded-xl transition-all group text-center ${
																		isSubItemActive ? 'bg-blue-50' : 'hover:bg-gray-50'
																	}`}
																>
																	<div
																		className="p-3 rounded-lg transition-colors"
																		style={{
																			backgroundColor: isSubItemActive ? primaryColor : `${primaryColor}20`,
																		}}
																	>
																		<SubIcon
																			className={`w-6 h-6 transition-colors ${isSubItemActive ? 'text-white' : ''}`}
																			style={isSubItemActive ? undefined : { color: primaryColor }}
																		/>
																	</div>
																	<div>
																		<h4 className="text-sm font-semibold text-gray-900 mb-1">
																			{subItem.label}
																		</h4>
																		{/* Removed description since the new data structure doesn't include it */}
																		<p className="text-xs text-gray-500 leading-snug">
																			Go to {subItem.label.toLowerCase()}
																		</p>
																	</div>
																</Link>
															);
														})}
													</div>
												</div>
											</>
										)}
                  </div>
                );
              })}
            </div>

           {/* Right Side - Branch Selector + Actions */}
						<div className="flex items-center gap-4">
							{/* Branch Selector - Show if multi-branch */}
							{isMultiBranch && activeBranch && (
								<div className="relative">
									<button
										onClick={() => setShowBranchMenu(!showBranchMenu)}
										className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
									>
										<Building2 className="w-5 h-5 text-gray-600" />
										<div className="text-left">
											<p className="text-xs text-gray-500">Branch</p>
											<p className="text-sm font-medium text-gray-900">
												{activeBranch.name}
											</p>
										</div>
										<ChevronDown className="w-4 h-4 text-gray-500" />
									</button>

									{showBranchMenu && (
										<div className="absolute top-full right-0 mt-2 bg-white rounded-xl shadow-2xl border border-gray-200 p-3 z-50 min-w-[280px]">
											<div className="mb-3 px-2">
												<p className="text-xs font-semibold text-gray-500 uppercase">
													Switch Branch
												</p>
											</div>
											<div className="space-y-1">
												{branches.map((branch) => (
													<button
														key={branch.id}
														onClick={() => switchBranch(branch)}
														className={`w-full text-left px-3 py-2.5 rounded-lg hover:bg-gray-100 transition-colors ${
															activeBranch?.id === branch.id ? 'bg-blue-50' : ''
														}`}
													>
														<div className="flex items-center gap-3">
															{activeBranch?.id === branch.id && (
																<Check className="w-4 h-4 text-blue-600 flex-shrink-0" />
															)}
															{activeBranch?.id !== branch.id && (
																<div className="w-4 h-4 flex-shrink-0" />
															)}
															<div className="flex-1">
																<p className="text-sm font-medium text-gray-900">
																	{branch.name}
																</p>
																<div className="flex items-center gap-2 mt-0.5">
																	<p className="text-xs text-gray-500">
																		{branch.code}
																	</p>
																	{branch.is_main && (
																		<span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
																			Main
																		</span>
																	)}
																</div>
															</div>
														</div>
													</button>
												))}
											</div>
										</div>
									)}
								</div>
							)}

							{/* Divider */}
							{isMultiBranch && <div className="w-px h-8 bg-gray-200" />}

							{/* Notifications */}
							<button className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors">
								<Bell className="w-5 h-5 text-gray-600" />
								<span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
							</button>

							{/* Settings */}
							<Link
								href="/school/settings"
								className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
							>
								<Settings className="w-5 h-5 text-gray-600" />
							</Link>

							{/* User Menu */}
							<div className="flex items-center gap-3 pl-4 border-l border-gray-200">
								<div className="text-right">
									<p className="text-sm font-semibold text-gray-900">
										{user?.first_name} {user?.last_name}
									</p>
									<p className="text-xs text-gray-500 capitalize">
										{user?.role}
									</p>
								</div>
								<div
									className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
									style={{ backgroundColor: primaryColor }}
								>
									{user?.first_name?.[0]}
									{user?.last_name?.[0]}
								</div>
								<button
									onClick={handleLogout}
									className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
									title="Logout"
								>
									<LogOut className="w-5 h-5 text-gray-600" />
								</button>
							</div>
						</div>
					</div>
				</div>
			</nav>
		</>
	);
}