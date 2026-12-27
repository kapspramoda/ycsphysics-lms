import AdminShell from '@/components/admin/AdminShell';
import { siteConfig } from '@/config/siteConfig';

export const metadata = {
  title: `Admin | ${siteConfig.brandName} LMS`,
  description: `${siteConfig.brandName} LMS පද්ධති කළමනාකරණ පුවරුව`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }) {
  return <AdminShell>{children}</AdminShell>;
}