import {
  CMS_PORTFOLIO_CATEGORIES,
  type CmsPortfolioCategory,
} from '../data/siteConfig';

export { CMS_PORTFOLIO_CATEGORIES, type CmsPortfolioCategory };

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

export const INQUIRY_STATUSES = ['new', 'contacted', 'closed'] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export interface InquiryRow {
  id: string;
  created_at: string;
  name: string;
  phone: string;
  email: string;
  project_type: string;
  budget: string;
  message: string;
  status: InquiryStatus;
}

export interface InquirySubmissionInput {
  name: string;
  phone: string;
  email: string;
  projectType: string;
  budgetRange: string;
  message: string;
  botcheck?: string;
}
