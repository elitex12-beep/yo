import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
);

export const IMAGE_BUCKET = 'product-images';

export type Product = {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  price: number;
  compare_price: number | null;
  unit: string;
  stock: number;
  image_url: string;
  is_featured: boolean;
  is_active: boolean;
  created_at: string;
};

export type SiteSettings = {
  id: number;
  store_name: string;
  tagline: string;
  announcement: string;
  hero_title: string;
  hero_subtitle: string;
  hero_image_url: string;
  store_status: 'live' | 'maintenance';
  maintenance_message: string;
  contact_email: string;
  contact_phone: string;
  address: string;
  free_shipping_over: number;
  shipping_fee: number;
  order_rate_limit: number;
  rate_window_minutes: number;
};

export type OrderLine = {
  product_id: string;
  name: string;
  unit: string;
  price: number;
  quantity: number;
  image_url: string;
};

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  notes: string;
  items: OrderLine[];
  subtotal: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  client_ip: string;
  created_at: string;
};

export type BlockedIp = { id: string; ip: string; reason: string; created_at: string };

export type SecurityEvent = { id: number; event_type: string; ip: string; detail: string; created_at: string };

export async function updateSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
  const { data, error } = await supabase
    .from('site_settings')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', 1)
    .select()
    .maybeSingle();
  if (error || !data) throw new Error('Could not save settings. Please check the values and try again.');
  return data as SiteSettings;
}

export async function uploadImage(file: File): Promise<string> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowed.includes(file.type)) throw new Error('Please choose a JPG, PNG, WEBP or GIF image.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Image must be smaller than 5 MB.');
  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const path = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw new Error('Upload failed. Please try again.');
  return supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}
