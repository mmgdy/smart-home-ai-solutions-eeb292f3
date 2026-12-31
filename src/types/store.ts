export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order?: number;
  is_active?: boolean;
  created_at: string;
}

export interface Product {
  recoveryGroupImage?: boolean;
  id: string;
  name: string;
  slug: string;
  sku?: string | null;
  description: string | null;
  description_ar?: string | null;
  price: number;
  original_price: number | null;
  category_id: string | null;
  image_url: string | null;
  images: string[];
  brand: string | null;
  protocol: string | null;
  specifications: Record<string, string>;
  stock: number;
  featured: boolean;
  is_published?: boolean;
  created_at: string;
  updated_at: string;
  video_url?: string | null;
  category?: Category;
  parent_id?: string | null;
  variant_axis?: string | null;
  variant_label?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  seo_keywords?: string[] | null;
  tags?: string[] | null;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Cart {
  items: CartItem[];
  total: number;
}
