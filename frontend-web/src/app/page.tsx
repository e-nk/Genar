// import Image from "next/image";

// export default function Home() {
//   return (
//     <div className="min-h-screen bg-school-primary-white flex items-center justify-center p-6">
//       <div className="text-center flex flex-col items-center gap-8 max-w-xl">
//         <Image
//           src="/logo.png"
//           alt="EskolHub Logo"
//           width={150}
//           height={150}
//           className="w-40 h-auto"
//           priority
//         />
//         <h1 className="text-3xl sm:text-4xl font-garamond font-semibold text-school-primary-violet">
//           We're launching soon!
//         </h1>
//         <p className="text-school-primary-black text-base sm:text-lg">
//           Our website is under construction. If you have any queries, feel free to contact us at
//           <br />
//           <a
//             href="mailto:eskolhub@gmail.com"
//             className="text-school-primary-murrey font-medium underline hover:text-school-primary-blue"
//           >
//             eskolhub@gmail.com
//           </a>
//         </p>
//       </div>
//     </div>
//   );
// }

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAppContext } from '@/lib/context';

export default function HomePage() {
  const router = useRouter();
  
  useEffect(() => {
    const context = getAppContext();
    const token = sessionStorage.getItem('auth_token');
    const schoolContext = sessionStorage.getItem('school_context');
    
    if (token) {
      // Already logged in - redirect to appropriate dashboard
      if (schoolContext === 'school' || context === 'school') {
        router.push('/home'); // School dashboard
      } else {
        router.push('/dashboard'); // Platform dashboard
      }
    } else {
      // Not logged in - redirect to appropriate login
      if (context === 'school') {
        router.push('/portal'); // School login ✅
      } else {
        router.push('/login'); // Platform login ✅
      }
    }
  }, [router]);
  
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-600">Loading...</p>
      </div>
    </div>
  );
}