export interface Product {
  id: string;
  sellerId: string;
  name: string;
  price: number;
  images: string[];
  description: string;
  category: 'Clothes' | 'Phones' | 'Electronics' | 'Accessories';
  isActive: boolean;
  createdAt: string;
  views: number;
}

export interface Seller {
  id: string;
  phoneNumber: string;
  whatsappNumber: string;
  shopName: string;
  bio: string;
  region: string;
  city: string;
  street: string;
  profileViews: number;
  productCount: number;
  isBlocked: boolean;
  createdAt: string;
}

export interface FilterOptions {
  category: string;
  minPrice: string;
  maxPrice: string;
  sortBy: 'latest' | 'price-low' | 'price-high';
}
