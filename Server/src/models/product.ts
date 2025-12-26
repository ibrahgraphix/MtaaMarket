// src/models/product.model.ts
export type ProductRow = {
  id?: string;
  seller_id: string;
  category_id: string;
  title: string;
  price: number;
  description: string;
  is_active?: boolean;
  is_blocked?: boolean;
  views_count?: number;
  created_at?: string;
  updated_at?: string;
};

export type ProductImageRow = {
  id?: string;
  product_id?: string;
  image_url: string;
  position?: number;
  created_at?: string;
};

export type CategoryRow = {
  id: string;
  name: string;
  slug?: string;
  is_active?: boolean;
  created_at?: string;
};

export type SellerRow = {
  id: string;
  shop_name?: string;
  whatsapp_number?: string | null;
  bio?: string | null;
  // add other seller columns you have
};
