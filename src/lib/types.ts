export type Category = { id: string; slug: string; name: string; icon: string | null; description: string | null; position: number };

export type Product = {
  id: string;
  sku: string;
  slug: string;
  name: string;
  description: string;
  category_id: string | null;
  category_slug?: string;
  price: number;
  compare_at_price: number | null;
  stock: number;
  weight_g: number;
  age_range: string | null;
  tags: string[];
  legal_note: string | null;
  images: string[];
  status: "draft" | "active" | "archived";
  featured: boolean;
  needs_review: boolean;
  created_at?: string;
  /** preço cheio antes da promoção (quando há promoção ativa) */
  regular_price?: number;
  promo_ends_at?: string | null;
  ncm?: string | null;
  origin?: number;
};

export type CartLine = { productId: string; slug: string; name: string; price: number; image: string; quantity: number; weight_g: number; stock: number };

export type Order = {
  id: string;
  number: number;
  user_id: string | null;
  access_token: string;
  email: string;
  customer_name: string;
  phone: string | null;
  shipping_address: Address;
  shipping_method: string;
  shipping_days: number | null;
  items_subtotal: number;
  discount: number;
  shipping_cost: number;
  total: number;
  coupon_code: string | null;
  gift_message: string | null;
  status: string;
  payment_status: string | null;
  payment_method: string | null;
  tracking_code: string | null;
  tracking_url: string | null;
  invoice_number?: string | null;
  invoice_key?: string | null;
  invoice_url?: string | null;
  created_at: string;
  order_items?: OrderItem[];
  order_events?: OrderEvent[];
};
export type OrderItem = { id: string; product_id: string | null; sku: string; name: string; image: string | null; unit_price: number; quantity: number };
export type OrderEvent = { id: string; status: string; message: string; created_at: string; visible_to_customer: boolean };

export type Address = {
  recipient: string;
  cep: string;
  street: string;
  number: string;
  complement?: string | null;
  district: string;
  city: string;
  state: string;
  phone?: string | null;
};
