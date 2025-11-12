// 'use client';

// import { useState, useEffect } from 'react';
// import Image from 'next/image';
// import Link from 'next/link';
// import { usePathname, useRouter } from 'next/navigation';
// import {
//   LayoutDashboard,
//   Users,
//   GraduationCap,
//   DollarSign,
//   Settings,
//   Bell,
//   LogOut,
//   ChevronDown,
//   Building2,
//   Check,
//   BookOpenText,
//   UserCheck,
//   DoorOpen,
//   Shield,
//   UserCircle,
//   UserPlus,
//   FileText,
//   Menu,
//   X,
// 	Calendar,
// } from 'lucide-react';
// import { api } from '@/lib/api';
// import { toast } from 'sonner';
// import { usePermissions } from '@/lib/permissions';

// interface SchoolBranding {
//   school_logo_url: string | null;
//   primary_color: string;
//   secondary_color: string;
// }

// interface SubMenuItem {
//   label: string;
//   href: string;
//   permissions: string[];
// }

// interface MenuSection {
//   label: string;
//   icon: any;
//   items: SubMenuItem[];
//   permissions: string[];
// }

// const sidebarMenus: Record<string, MenuSection> = {
//   dashboard: {
//     label: 'Dashboard',
//     icon: LayoutDashboard,
//     permissions: [],
//     items: [{ label: 'Home', href: '/school/home', permissions: [] }],
//   },
//   academics: {
//     label: 'Academics',
//     icon: GraduationCap,
//     permissions: ['view_academics', 'view_classroom', 'view_assessment'],
//     items: [
//       { label: 'Curricula', href: '/school/academics/curricula', permissions: ['view_academics'] },
// 			{ label: 'Academic Years', href: '/school/academics/academic-years', permissions: ['view_academic_year', 'create_academic_year'] },
// 			{ label: 'Streams', href: '/school/academics/streams', permissions: ['view_stream', 'create_stream'] },
//       { label: 'Classrooms', href: '/school/academics/classrooms', permissions: ['view_classroom'] },
//       { label: 'Attendance', href: '/school/academics/attendance', permissions: ['view_attendance', 'take_attendance'] },
// 			{ label: 'Assessments', href: '/school/academics/assessments', permissions: ['view_assessment'] },
//     ],
//   },
//   people: {
//     label: 'People',
//     icon: Users,
//     permissions: ['view_student', 'view_parent', 'view_staff', 'view_people'],
//     items: [
//       { label: 'Students', href: '/school/students', permissions: ['view_student'] },
//       { label: 'Parents', href: '/school/parents', permissions: ['view_parent'] },
//       { label: 'Employees', href: '/school/people/employees', permissions: ['view_staff'] },
//     ],
//   },
//   finance: {
//     label: 'Finance',
//     icon: DollarSign,
//     permissions: ['view_finance', 'view_invoice', 'view_receipt'],
//     items: [
//       { label: 'Fee Structures', href: '/school/finance/fee-structures', permissions: ['view_fee_structure', 'create_fee_structure'] },
//       { label: 'Invoices', href: '/school/finance/invoices', permissions: ['view_invoice'] },
//       { label: 'Receipts', href: '/school/finance/receipts', permissions: ['view_receipt'] },
//       { label: 'Reports', href: '/school/finance/reports', permissions: ['view_finance_reports'] },
//     ],
//   },
//   settings: {
//     label: 'Settings',
//     icon: Settings,
//     permissions: [],
//     items: [
//       { label: 'School Settings', href: '/school/settings', permissions: [] },
//       { label: 'Branches', href: '/school/settings/branches', permissions: ['view_branch', 'create_branch'] },
//       { label: 'Roles & Permissions', href: '/school/settings/roles', permissions: ['view_role', 'manage_role'] },
//     ],
//   },
// };

// const getSubItemIcon = (label: string) => {
//   switch (label) {
// 		case 'Academic Years':
// 			return Calendar;
//     case 'Curricula':
//     case 'Subjects':
//       return BookOpenText;
//     case 'Classrooms':
//     case 'Classes':
//       return DoorOpen;
//     case 'Attendance':
//       return UserCheck;
//     case 'Fee Structures':
//     case 'Invoices':
//     case 'Receipts':
//     case 'Reports':
//       return FileText;
//     case 'Students':
//     case 'All Students':
//       return GraduationCap;
//     case 'Parents':
//     case 'All Parents':
//       return UserCircle;
//     case 'Employees':
//     case 'Staff':
//     case 'All Staff':
//       return UserPlus;
//     case 'Branches':
//       return Building2;
//     case 'School Settings':
//     case 'Branding':
//     case 'School Info':
//     case 'Security':
//       return Settings;
//     case 'Roles & Permissions':
//       return Shield;
//     default:
//       return Check;
//   }
// };

// // Helper function to check if user has any of the required permissions
// function hasAnyPermission(userPermissions: string[], requiredPermissions: string[], isSuperAdmin: boolean): boolean {
//   if (isSuperAdmin) return true;
//   if (requiredPermissions.length === 0) return true;
//   return requiredPermissions.some(perm => userPermissions.includes(perm));
// }

// export default function SchoolTopNav() {
//   const pathname = usePathname();
//   const router = useRouter();
//   const [openMenu, setOpenMenu] = useState<string | null>(null);
//   const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
//   const [branding, setBranding] = useState<SchoolBranding | null>(null);
//   const [user, setUser] = useState<any>(null);
//   const [branches, setBranches] = useState<any[]>([]);
//   const [activeBranch, setActiveBranch] = useState<any>(null);
//   const [showBranchMenu, setShowBranchMenu] = useState(false);
//   const [isMultiBranch, setIsMultiBranch] = useState(false);
  
//   const { permissions, isSuperAdmin, loading: permissionsLoading } = usePermissions();
//   const [filteredMainNav, setFilteredMainNav] = useState<MenuSection[]>([]);

//   useEffect(() => {
//     const fetchBranding = async () => {
//       try {
//         const data = await api.get<SchoolBranding>('/api/school/branding');
//         setBranding(data);
//       } catch (error) {
//         console.error('Failed to fetch branding:', error);
//       }
//     };

//     const fetchBranches = async () => {
//       try {
//         const data = await api.get<{ branches: any[] }>('/api/school/branches');
//         setBranches(data.branches);
//         setIsMultiBranch(data.branches.length > 1);
        
//         const storedBranch = sessionStorage.getItem('active_branch');
//         if (storedBranch) {
//           setActiveBranch(JSON.parse(storedBranch));
//         } else {
//           const mainBranch = data.branches.find((b: any) => b.is_main);
//           if (mainBranch) {
//             setActiveBranch(mainBranch);
//             sessionStorage.setItem('active_branch', JSON.stringify(mainBranch));
//           }
//         }
//       } catch (error) {
//         console.error('Failed to fetch branches:', error);
//       }
//     };

//     const userStr = sessionStorage.getItem('user');
//     if (userStr) {
//       setUser(JSON.parse(userStr));
//     }

//     fetchBranding();
//     fetchBranches();
//   }, []);

//   useEffect(() => {
//     if (!permissionsLoading) {
//       const allNavItems = [
//         sidebarMenus.dashboard,
//         sidebarMenus.academics,
//         sidebarMenus.people,
//         sidebarMenus.finance,
//         sidebarMenus.settings,
//       ];
      
//       const filtered = allNavItems
//         .map(section => {
//           const hasSectionPermission = hasAnyPermission(permissions, section.permissions, isSuperAdmin);
//           if (!hasSectionPermission) return null;
          
//           const filteredItems = section.items.filter(item =>
//             hasAnyPermission(permissions, item.permissions, isSuperAdmin)
//           );
          
//           if (filteredItems.length === 0 && section.permissions.length > 0) return null;
          
//           return { ...section, items: filteredItems };
//         })
//         .filter((section): section is MenuSection => section !== null);
      
//       setFilteredMainNav(filtered);
//     }
//   }, [permissions, isSuperAdmin, permissionsLoading]);

//   const handleLogout = async () => {
//     try {
//       await api.post('/api/school/auth/logout');
//       sessionStorage.clear();
//       toast.success('Logged out successfully');
//       router.push('/school/portal');
//     } catch (error) {
//       console.error('Logout failed:', error);
//       sessionStorage.clear();
//       router.push('/school/portal');
//     }
//   };

//   const switchBranch = async (branch: any) => {
//     try {
//       await api.post('/api/school/branches/switch', { branch_id: branch.id });
//       setActiveBranch(branch);
//       sessionStorage.setItem('active_branch', JSON.stringify(branch));
//       setShowBranchMenu(false);
//       toast.success(`Switched to ${branch.name}`);
//       window.location.reload();
//     } catch (error) {
//       toast.error('Failed to switch branch');
//     }
//   };

//   const logoUrl = branding?.school_logo_url || '/logo.png';
//   const primaryColor = branding?.primary_color || '#0F1932';

//   return (
//     <>
//       {/* Backdrop */}
//       {(openMenu || showBranchMenu || mobileMenuOpen) && (
//         <div
//           className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
//           onClick={() => {
//             setOpenMenu(null);
//             setShowBranchMenu(false);
//             setMobileMenuOpen(false);
//           }}
//         />
//       )}

//       <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
//         <div className="px-4 lg:px-6 py-2.5">
//           <div className="flex items-center justify-between">
//             {/* Logo - Bigger */}
//             <Link href="/school/home" className="flex items-center gap-3 flex-shrink-0">
//               <Image
//                 src={logoUrl}
//                 alt="School Logo"
//                 width={180}
//                 height={90}
//                 className="object-contain max-h-14"
//                 priority
//               />
//             </Link>

//             {/* Desktop Navigation Menu */}
//             <div className="hidden lg:flex items-center gap-1.5">
//               {filteredMainNav.map((item) => {
//                 const Icon = item.icon;
//                 const isActive = item.items.some((sub) => pathname.startsWith(sub.href));
//                 const isOpen = openMenu === item.label;

//                 if (item.label === 'Dashboard') {
//                   return (
//                     <Link
//                       key={item.label}
//                       href="/school/home"
//                       className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
//                         pathname === item.items[0].href
//                           ? 'text-white'
//                           : 'text-gray-700 hover:bg-gray-100'
//                       }`}
//                       style={
//                         pathname === item.items[0].href
//                           ? { backgroundColor: primaryColor }
//                           : undefined
//                       }
//                     >
//                       <Icon className="w-4 h-4" />
//                       {item.label}
//                     </Link>
//                   );
//                 }

//                 return (
//                   <div key={item.label} className="relative">
//                     <button
//                       onMouseEnter={() => setOpenMenu(item.label)}
//                       className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
//                         isActive
//                           ? 'text-white'
//                           : 'text-gray-700 hover:bg-gray-100'
//                       }`}
//                       style={
//                         isActive
//                           ? { backgroundColor: primaryColor }
//                           : undefined
//                       }
//                     >
//                       <Icon className="w-4 h-4" />
//                       {item.label}
//                       <ChevronDown className="w-3.5 h-3.5" />
//                     </button>

//                     {isOpen && (
//                       <>
//                         <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-xl shadow-2xl border border-gray-200 p-3 z-50">
//                           <div 
//                             className="mb-2 px-3 py-2 rounded-lg"
//                             style={{ backgroundColor: '#D0E76A' }}
//                           >
//                             <p className="text-xs font-semibold text-gray-800 uppercase">
//                               {item.label}
//                             </p>
//                           </div>
//                           <div className="space-y-1">
//                             {item.items.map((subItem) => {
//                               const SubIcon = getSubItemIcon(subItem.label);
//                               const isSubItemActive = pathname.startsWith(subItem.href);

//                               return (
//                                 <Link
//                                   key={subItem.label}
//                                   href={subItem.href}
//                                   className={`flex items-center gap-3 p-2.5 rounded-lg transition-colors ${
//                                     isSubItemActive ? 'bg-blue-50' : 'hover:bg-gray-50'
//                                   }`}
//                                 >
//                                   <div
//                                     className="p-2 rounded-lg transition-colors"
//                                     style={{
//                                       backgroundColor: isSubItemActive ? primaryColor : `${primaryColor}20`,
//                                     }}
//                                   >
//                                     <SubIcon
//                                       className={`w-5 h-5 transition-colors ${isSubItemActive ? 'text-white' : ''}`}
//                                       style={isSubItemActive ? undefined : { color: primaryColor }}
//                                     />
//                                   </div>
//                                   <div>
//                                     <h4 className="text-sm font-semibold text-gray-900">
//                                       {subItem.label}
//                                     </h4>
//                                     <p className="text-xs text-gray-500">
//                                       Go to {subItem.label.toLowerCase()}
//                                     </p>
//                                   </div>
//                                 </Link>
//                               );
//                             })}
//                           </div>
//                         </div>
//                       </>
//                     )}
//                   </div>
//                 );
//               })}
//             </div>

//             {/* Right Side */}
//             <div className="flex items-center gap-2">
//               {/* Compact Branch Selector */}
//               {isMultiBranch && activeBranch && (
//                 <div className="relative hidden lg:block">
//                   <button
//                     onClick={() => setShowBranchMenu(!showBranchMenu)}
//                     className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
//                     title="Switch Branch"
//                   >
//                     <Building2 className="w-4 h-4 text-gray-600" />
//                     <span className="text-sm font-medium text-gray-900 max-w-[120px] truncate">
//                       {activeBranch.name}
//                     </span>
//                     <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
//                   </button>

//                   {showBranchMenu && (
//                     <div className="absolute top-full right-0 mt-2 bg-white rounded-xl shadow-2xl border border-gray-200 p-2 z-50 min-w-[240px]">
//                       <div 
//                         className="mb-2 px-2 py-1.5 rounded-lg"
//                         style={{ backgroundColor: '#D0E76A' }}
//                       >
//                         <p className="text-xs font-semibold text-gray-800 uppercase">
//                           Switch Branch
//                         </p>
//                       </div>
//                       <div className="space-y-0.5">
//                         {branches.map((branch) => (
//                           <button
//                             key={branch.id}
//                             onClick={() => switchBranch(branch)}
//                             className={`w-full text-left px-2 py-2 rounded-lg transition-colors ${
//                               activeBranch?.id === branch.id
//                                 ? 'bg-blue-50'
//                                 : 'hover:bg-gray-50'
//                             }`}
//                           >
//                             <div className="flex items-center gap-2">
//                               {activeBranch?.id === branch.id ? (
//                                 <Check className="w-4 h-4 text-blue-600 flex-shrink-0" />
//                               ) : (
//                                 <div className="w-4 h-4 flex-shrink-0" />
//                               )}
//                               <div className="flex-1 min-w-0">
//                                 <p className="text-sm font-medium text-gray-900 truncate">
//                                   {branch.name}
//                                 </p>
//                                 <div className="flex items-center gap-2">
//                                   <p className="text-xs text-gray-500">{branch.code}</p>
//                                   {branch.is_main && (
//                                     <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
//                                       Main
//                                     </span>
//                                   )}
//                                 </div>
//                               </div>
//                             </div>
//                           </button>
//                         ))}
//                       </div>
//                     </div>
//                   )}
//                 </div>
//               )}

//               {isMultiBranch && <div className="hidden lg:block w-px h-6 bg-gray-200" />}

//               {/* Notifications */}
//               <button className="hidden lg:flex relative p-2 rounded-lg hover:bg-gray-100 transition-colors">
//                 <Bell className="w-5 h-5 text-gray-600" />
//                 <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
//               </button>

//               {/* Settings */}
//               <Link
//                 href="/school/settings"
//                 className="hidden lg:flex p-2 rounded-lg hover:bg-gray-100 transition-colors"
//               >
//                 <Settings className="w-5 h-5 text-gray-600" />
//               </Link>

//               {/* User Menu - Desktop */}
//               <div className="hidden lg:flex items-center gap-2 pl-2 border-l border-gray-200">
//                 <div className="text-right">
//                   <p className="text-sm font-semibold text-gray-900">
//                     {user?.first_name} {user?.last_name}
//                   </p>
//                   <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
//                 </div>
//                 <div
//                   className="w-9 h-9 rounded-full flex items-center justify-center text-white font-semibold text-sm"
//                   style={{ backgroundColor: primaryColor }}
//                 >
//                   {user?.first_name?.[0]}
//                   {user?.last_name?.[0]}
//                 </div>
//                 <button
//                   onClick={handleLogout}
//                   className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
//                   title="Logout"
//                 >
//                   <LogOut className="w-5 h-5 text-gray-600" />
//                 </button>
//               </div>

//               {/* Mobile Menu Button */}
//               <button
//                 onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
//                 className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
//               >
//                 {mobileMenuOpen ? (
//                   <X className="w-6 h-6 text-gray-600" />
//                 ) : (
//                   <Menu className="w-6 h-6 text-gray-600" />
//                 )}
//               </button>
//             </div>
//           </div>
//         </div>

//         {/* Mobile Menu */}
//         {mobileMenuOpen && (
//           <div className="lg:hidden border-t border-gray-200 bg-white absolute top-full left-0 right-0 z-50 shadow-xl max-h-[calc(100vh-4rem)] overflow-y-auto">
//             <div className="p-4 space-y-2">
//               {/* Branch Selector - Mobile */}
//               {isMultiBranch && activeBranch && (
//                 <div className="mb-4 pb-4 border-b border-gray-200">
//                   <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Branch</p>
//                   <select
//                     value={activeBranch.id}
//                     onChange={(e) => {
//                       const branch = branches.find(b => b.id === parseInt(e.target.value));
//                       if (branch) switchBranch(branch);
//                     }}
//                     className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
//                   >
//                     {branches.map((branch) => (
//                       <option key={branch.id} value={branch.id}>
//                         {branch.name} {branch.is_main ? '(Main)' : ''}
//                       </option>
//                     ))}
//                   </select>
//                 </div>
//               )}

//               {/* Navigation Items - Mobile */}
//               {filteredMainNav.map((item) => {
//                 const Icon = item.icon;
                
//                 return (
//                   <div key={item.label}>
//                     <div 
//                       className="px-3 py-2 rounded-lg mb-1"
//                       style={{ backgroundColor: '#D0E76A' }}
//                     >
//                       <div className="flex items-center gap-2">
//                         <Icon className="w-4 h-4 text-gray-800" />
//                         <p className="text-sm font-semibold text-gray-800">{item.label}</p>
//                       </div>
//                     </div>
//                     <div className="space-y-1 mb-3">
//                       {item.items.map((subItem) => (
//                         <Link
//                           key={subItem.label}
//                           href={subItem.href}
//                           onClick={() => setMobileMenuOpen(false)}
//                           className={`block px-3 py-2 rounded-lg text-sm ${
//                             pathname.startsWith(subItem.href)
//                               ? 'bg-blue-50 text-blue-600 font-medium'
//                               : 'text-gray-700 hover:bg-gray-50'
//                           }`}
//                         >
//                           {subItem.label}
//                         </Link>
//                       ))}
//                     </div>
//                   </div>
//                 );
//               })}

//               {/* User Info - Mobile */}
//               <div className="pt-4 border-t border-gray-200">
//                 <div className="flex items-center gap-3 mb-3">
//                   <div
//                     className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
//                     style={{ backgroundColor: primaryColor }}
//                   >
//                     {user?.first_name?.[0]}
//                     {user?.last_name?.[0]}
//                   </div>
//                   <div>
//                     <p className="text-sm font-semibold text-gray-900">
//                       {user?.first_name} {user?.last_name}
//                     </p>
//                     <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
//                   </div>
//                 </div>
//                 <button
//                   onClick={handleLogout}
//                   className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
//                 >
//                   <LogOut className="w-4 h-4" />
//                   Logout
//                 </button>
//               </div>
//             </div>
//           </div>
//         )}
//       </nav>
//     </>
//   );
// }