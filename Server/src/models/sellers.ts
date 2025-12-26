// models/sellers.ts
export interface SellerRow {
  id: number;
  shop_name: string | null;
  shop_slug: string | null;
  owner_name: string;
  phone: string;
  whatsapp_number: string | null;
  email: string;
  password_hash: string;
  max_products: number;
  is_verified: boolean;
  is_blocked: boolean;
  is_profile_complete: boolean;
  bio?: string | null;
  region?: string | null;
  city?: string | null;
  street?: string | null;
  created_at: string;
  updated_at: string;
}

export interface SellerInsertRow {
  shop_name?: string | null;
  shop_slug?: string | null;
  owner_name: string;
  phone: string;
  whatsapp_number?: string | null;
  email: string;
  password_hash: string;
  max_products?: number;
  is_verified?: boolean;
  is_blocked?: boolean;
  is_profile_complete?: boolean;
  bio?: string | null;
  region?: string | null;
  city?: string | null;
  street?: string | null;
}
