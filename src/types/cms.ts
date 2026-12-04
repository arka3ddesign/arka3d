export const CMS_PORTFOLIO_CATEGORIES = [
  'Living Room',
  'Bedroom',
  'Kitchen',
  'Office',
  '3D Render',
  'Other',
] as const;

export type CmsPortfolioCategory = (typeof CMS_PORTFOLIO_CATEGORIES)[number];

export interface PortfolioProjectRow {
  id: string;
  title: string;
  category: CmsPortfolioCategory;
  description: string;
  location: string;
  year: string;
  cover_image_url: string;
  gallery_image_urls: string[];
  featured: boolean;
  sort_order: number;
  created_at: string;
}

export interface PortfolioProjectInput {
  title: string;
  category: CmsPortfolioCategory;
  description: string;
  location: string;
  year: string;
  cover_image_url: string;
  gallery_image_urls: string[];
  featured: boolean;
  sort_order?: number;
}

export interface ClientPerspectiveRow {
  id: string;
  client_name: string;
  client_role_or_location: string;
  quote: string;
  rating: number | null;
  photo_url: string | null;
  published: boolean;
  sort_order: number;
  created_at: string;
}

export interface ClientPerspectiveInput {
  client_name: string;
  client_role_or_location: string;
  quote: string;
  rating: number | null;
  photo_url: string | null;
  published: boolean;
  sort_order?: number;
}

/** Normalized item rendered on the public Selected Portfolio grid and lightbox. */
export interface PublicPortfolioItem {
  id: string;
  title: string;
  category: string;
  image: string;
  galleryImages: string[];
  alt: string;
  summary: string;
  location: string;
  year: string;
  area?: string;
  scope?: string;
  materials?: string[];
  is3DRender: boolean;
}

/** Normalized item rendered in the public Client Perspectives carousel. */
export interface PublicPerspectiveItem {
  id: string;
  clientName: string;
  clientRoleOrLocation: string;
  quote: string;
  rating: number | null;
  photoUrl: string | null;
}
