export const SITE_CONFIG = {
  brandName: 'Arka 3D Design',
  wordmarkMain: 'ARKA',
  wordmarkSub: '3D DESIGN',
  tagline: 'Design it in 3D. Live it in real life.',
  locationShort: 'Kerala, India',
  address: 'Parappallil Building, Cherukole, Kozhencherry, Pathanamthitta - 689650',
  phoneDisplay: '+91 7025313189',
  phoneHref: 'tel:+917025313189',
  whatsappNumber: '917025313189',
  whatsappPrefill:
    'Hello Arka 3D Design, I would like to book an interior design & 3D visualization consultation.',
  email: 'arka3ddesigns@gmail.com',
  mapsEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d15750.32!2d76.7356747!3d9.3374566!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3b063ef500762c81%3A0x22feefc8ea0a7302!2sCherukole%2C%20Kerala!5e0!3m2!1sen!2sin!4v1700000000000',
  mapsExternalUrl:
    'https://www.google.com/maps/place/Cherukole,+Keralam/@9.3374566,76.7356747,14z/data=!3m1!4b1!4m15!1m8!3m7!1s0x3b0872c7abe6c9e7:0x7138a08633b8c9dd!2sPanampilly+Nagar,+Kochi,+Ernakulam,+Keralam+682036!3b1!8m2!3d9.9588628!4d76.2956985!16s%2Fm%2F0g57y6k!3m5!1s0x3b063ef500762c81:0x22feefc8ea0a7302!8m2!3d9.3415191!4d76.7480805!16s%2Fm%2F051y2k2?entry=ttu&g_ep=EgoyMDI2MTEyMy4wIKXMDSoASAFQAw%3D%3D',
  socials: {
    instagram: 'https://www.instagram.com/arka_3d_designs_/',
    youtube: 'https://youtube.com/@arka3ddesignplaceholder',
  },
  heroImage: '/media/WhatsApp Image 2026-11-30 at 1.06.55 AM (1).jpeg',
  aboutImage: '/media/WhatsApp Image 2026-11-30 at 1.06.51 AM (1).jpeg',
  copyrightYear: 2026,
} as const;

export const STUDIO_STATS = [
  { label: 'Projects Completed', value: 140, suffix: '+' },
  { label: 'Happy Clients', value: 120, suffix: '+' },
  { label: 'Photorealistic 3D Renders', value: 850, suffix: '+' },
  { label: 'Cities Served in Kerala', value: 14, suffix: '' },
] as const;

export const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Portfolio', href: '#portfolio' },
  { label: 'Process', href: '#process' },
  { label: 'Testimonials', href: '#testimonials' },
  { label: 'Contact', href: '#contact' },
] as const;

/**
 * Single source of truth for portfolio categories.
 * Both the public filter chips and the admin panel dropdown derive from this list
 * so public filters and CMS options never go out of sync.
 */
export const PORTFOLIO_CATEGORIES = [
  'All',
  'Living Room',
  'Bedroom',
  'Kitchen',
  'Office',
  'Exterior',
  '3D Renders',
] as const;

export type PortfolioCategory = (typeof PORTFOLIO_CATEGORIES)[number];
export type PortfolioProjectCategory = Exclude<PortfolioCategory, 'All' | '3D Renders'>;
export type CmsPortfolioCategory = PortfolioProjectCategory | '3D Render' | 'Other';

/**
 * Assignable categories for the Admin CMS and Supabase `portfolio_projects.category`.
 * Derived from `PORTFOLIO_CATEGORIES` (excluding `'All'`, mapping `'3D Renders'` -> `'3D Render'`,
 * and appending `'Other'`) so public and admin categories stay synchronized.
 */
export const CMS_PORTFOLIO_CATEGORIES: readonly CmsPortfolioCategory[] = [
  ...PORTFOLIO_CATEGORIES.flatMap((category): CmsPortfolioCategory[] => {
    if (category === 'All') return [];
    if (category === '3D Renders') return ['3D Render'];
    return [category];
  }),
  'Other',
];
