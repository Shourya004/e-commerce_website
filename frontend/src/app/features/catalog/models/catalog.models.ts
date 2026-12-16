export interface Category {
  id: number;
  name: string;
  slug: string;
  image?: string | null;
  product_count?: number;
}

export interface PriceBreakup {
  metal_value: number;
  making_charges: number;
  stone_value: number;
  gst: number;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  description: string;
  category: Category;
  metal: string;
  purity: string;
  weight_g: number;
  price: number; // final price in rupees, calculated by the backend
  price_breakup: PriceBreakup;
  images: string[];
  in_stock: boolean;
  is_featured: boolean;
  is_new: boolean;
}

// What GET /products returns: one page of products plus the total count
export interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  limit: number;
}

// The filters a page can ask for (all optional)
export interface ProductQuery {
  category?: string;
  metal?: string;
  q?: string;
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  featured?: boolean;
  new?: boolean;
  sort?: 'newest' | 'price_asc' | 'price_desc';
  page?: number;
  limit?: number;
}

export interface MetalRates {
  gold_24k: number;
  gold_22k: number;
  silver: number;
  updated_at: string;
}
