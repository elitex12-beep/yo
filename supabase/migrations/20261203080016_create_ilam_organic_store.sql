/*
# Ilam Organic store: catalog, orders, admin, firewall and rate limiting

1. New Tables
- `admins` - users allowed to manage the store (user_id -> auth.users)
- `site_settings` - single row (id = 1) with store name, hero text/image, announcement,
  store status (live / maintenance), contact details and rate-limit config
- `products` - catalog items (name, slug, category, description, price, compare_price,
  stock, unit, image_url, is_featured, is_active)
- `orders` - customer orders; written ONLY through `place_order()` which prices items server-side
- `blocked_ips` - firewall deny list managed by admins
- `security_events` - audit log of blocked / rate-limited / bot requests
- `rate_limit_hits` - internal counter table for per-IP rate limiting (no client access)

2. Functions
- `is_admin()` - true when the caller is in `admins`
- `admin_exists()` - lets the admin screen know if first-time setup is needed
- `claim_admin()` - first signed-in user becomes admin; atomic, works only while no admin exists
- `place_order(customer, items, honeypot)` - public checkout RPC: firewall check, honeypot bot check,
  per-IP rate limit, input validation, server-side pricing, stock locking + decrement

3. Security
- RLS enabled on every table. Public can read settings and active products only.
- All writes to products/settings/orders/firewall are admin-only (is_admin()).
- Orders cannot be inserted directly; only via place_order.
- Storage bucket `product-images`: public read, admin-only write.

4. Notes
1. Errors in place_order are returned as `{ok:false,error}` instead of raised, so security log rows persist.
*/

CREATE TABLE IF NOT EXISTS admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON admins TO authenticated;
DROP POLICY IF EXISTS "Admins can read own row" ON admins;
CREATE POLICY "Admins can read own row" ON admins FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.admins WHERE user_id = auth.uid());
$$;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_exists() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.admins);
$$;
GRANT EXECUTE ON FUNCTION public.admin_exists() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.claim_admin() RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;
  LOCK TABLE public.admins IN EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM public.admins) THEN
    RETURN EXISTS (SELECT 1 FROM public.admins WHERE user_id = auth.uid());
  END IF;
  INSERT INTO public.admins (user_id) VALUES (auth.uid());
  RETURN true;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.claim_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_admin() TO authenticated;

CREATE TABLE IF NOT EXISTS site_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name text NOT NULL DEFAULT 'Ilam Organic',
  tagline text NOT NULL DEFAULT 'From the hills of Ilam',
  announcement text NOT NULL DEFAULT '',
  hero_title text NOT NULL DEFAULT '',
  hero_subtitle text NOT NULL DEFAULT '',
  hero_image_url text NOT NULL DEFAULT '',
  store_status text NOT NULL DEFAULT 'live' CHECK (store_status IN ('live','maintenance')),
  maintenance_message text NOT NULL DEFAULT 'We are tending the gardens. Back shortly.',
  contact_email text NOT NULL DEFAULT '',
  contact_phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  free_shipping_over numeric(10,2) NOT NULL DEFAULT 2000,
  shipping_fee numeric(10,2) NOT NULL DEFAULT 150,
  order_rate_limit int NOT NULL DEFAULT 5 CHECK (order_rate_limit BETWEEN 1 AND 1000),
  rate_window_minutes int NOT NULL DEFAULT 10 CHECK (rate_window_minutes BETWEEN 1 AND 1440),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON site_settings TO anon, authenticated;
GRANT UPDATE ON site_settings TO authenticated;
DROP POLICY IF EXISTS "Public can read settings" ON site_settings;
CREATE POLICY "Public can read settings" ON site_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admins update settings" ON site_settings;
CREATE POLICY "Admins update settings" ON site_settings FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

INSERT INTO site_settings (id, announcement, hero_title, hero_subtitle, hero_image_url, contact_email, contact_phone, address)
VALUES (1,
  'Free delivery across Nepal on orders over Rs. 2,000',
  'Grown slow in the hills of Ilam.',
  'Hand-picked orthodox tea, wild honey, cardamom and spices from family farms in eastern Nepal. Certified organic, shipped fresh.',
  'https://images.pexels.com/photos/16886358/pexels-photo-16886358.jpeg?auto=compress&cs=tinysrgb&w=1920',
  'hello@ilamorganic.com', '+977 27-520000', 'Ilam Bazaar, Ilam 57300, Koshi Province, Nepal')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  category text NOT NULL DEFAULT 'Tea',
  description text NOT NULL DEFAULT '',
  price numeric(10,2) NOT NULL CHECK (price >= 0),
  compare_price numeric(10,2) CHECK (compare_price IS NULL OR compare_price >= 0),
  unit text NOT NULL DEFAULT '',
  stock int NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image_url text NOT NULL DEFAULT '',
  is_featured boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS products_category_idx ON products (category);
CREATE INDEX IF NOT EXISTS products_active_idx ON products (is_active);
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON products TO authenticated;
DROP POLICY IF EXISTS "Public reads active products" ON products;
CREATE POLICY "Public reads active products" ON products FOR SELECT TO anon, authenticated USING (is_active OR public.is_admin());
DROP POLICY IF EXISTS "Admins insert products" ON products;
CREATE POLICY "Admins insert products" ON products FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins update products" ON products;
CREATE POLICY "Admins update products" ON products FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins delete products" ON products;
CREATE POLICY "Admins delete products" ON products FOR DELETE TO authenticated USING (public.is_admin());

INSERT INTO products (name, slug, category, description, price, compare_price, unit, stock, image_url, is_featured) VALUES
('Ilam Orthodox Black Tea', 'ilam-orthodox-black-tea', 'Tea', 'Second-flush leaves rolled by hand and slow-oxidised. Malty, honeyed cup with a muscatel finish.', 850, 1000, '250 g', 120, 'https://images.pexels.com/photos/34917509/pexels-photo-34917509.jpeg?auto=compress&cs=tinysrgb&w=800', true),
('Himalayan Green Tea', 'himalayan-green-tea', 'Tea', 'Pan-fired spring leaves from 1,800 m gardens. Bright, grassy and gently sweet.', 720, NULL, '200 g', 90, 'https://images.pexels.com/photos/5275234/pexels-photo-5275234.jpeg?auto=compress&cs=tinysrgb&w=800', true),
('First Flush Herbal Blend', 'first-flush-herbal-blend', 'Tea', 'Early-season tea with chamomile and tulsi from our kitchen gardens. Calm, floral, caffeine-light.', 650, NULL, '150 g', 60, 'https://images.pexels.com/photos/27385918/pexels-photo-27385918.jpeg?auto=compress&cs=tinysrgb&w=800', false),
('Wild Himalayan Honey', 'wild-himalayan-honey', 'Honey', 'Raw, unfiltered honey from rhododendron forests above Mai Pokhari. Never heated.', 1200, 1400, '500 g', 40, 'https://images.pexels.com/photos/9228574/pexels-photo-9228574.jpeg?auto=compress&cs=tinysrgb&w=800', true),
('Raw Honeycomb', 'raw-honeycomb', 'Honey', 'Whole comb cut straight from the frame. Chew it, spread it, pair it with cheese.', 1500, NULL, '350 g', 15, 'https://images.pexels.com/photos/38773865/pexels-photo-38773865.jpeg?auto=compress&cs=tinysrgb&w=800', false),
('Large Black Cardamom', 'large-black-cardamom', 'Spices', 'Smoke-dried alaichi from Ilam, the cardamom capital of Nepal. Deep, resinous and camphor-cool.', 950, NULL, '200 g', 75, 'https://images.pexels.com/photos/7829483/pexels-photo-7829483.jpeg?auto=compress&cs=tinysrgb&w=800', true),
('Ilam Masala Collection', 'ilam-masala-collection', 'Spices', 'Six hand-ground spices in a gift box: turmeric, timur, cumin, coriander, cinnamon and cardamom.', 1650, 1900, 'Gift box', 30, 'https://images.pexels.com/photos/32038446/pexels-photo-32038446.jpeg?auto=compress&cs=tinysrgb&w=800', false),
('Akabare Dalle Chili', 'akabare-dalle-chili', 'Spices', 'The famous round chili of Ilam, sun-dried whole. Fiercely hot with a fruity snap.', 480, NULL, '100 g', 100, 'https://images.pexels.com/photos/32446431/pexels-photo-32446431.jpeg?auto=compress&cs=tinysrgb&w=800', false),
('Ilam Hill Kiwi', 'ilam-hill-kiwi', 'Fresh Produce', 'Seasonal organic kiwi from terraced orchards. Tart, juicy and picked to order.', 400, NULL, '1 kg', 50, 'https://images.pexels.com/photos/7819385/pexels-photo-7819385.jpeg?auto=compress&cs=tinysrgb&w=800', false)
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE NOT NULL,
  customer_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  city text NOT NULL,
  notes text NOT NULL DEFAULT '',
  items jsonb NOT NULL,
  subtotal numeric(10,2) NOT NULL,
  shipping numeric(10,2) NOT NULL,
  total numeric(10,2) NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','shipped','delivered','cancelled')),
  client_ip text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS orders_created_idx ON orders (created_at DESC);
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
GRANT SELECT, UPDATE, DELETE ON orders TO authenticated;
DROP POLICY IF EXISTS "Admins read orders" ON orders;
CREATE POLICY "Admins read orders" ON orders FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "No direct order inserts" ON orders;
CREATE POLICY "No direct order inserts" ON orders FOR INSERT TO authenticated WITH CHECK (false);
DROP POLICY IF EXISTS "Admins update orders" ON orders;
CREATE POLICY "Admins update orders" ON orders FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins delete orders" ON orders;
CREATE POLICY "Admins delete orders" ON orders FOR DELETE TO authenticated USING (public.is_admin());

CREATE TABLE IF NOT EXISTS blocked_ips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip text UNIQUE NOT NULL,
  reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE blocked_ips ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON blocked_ips TO authenticated;
DROP POLICY IF EXISTS "Admins read blocked ips" ON blocked_ips;
CREATE POLICY "Admins read blocked ips" ON blocked_ips FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Admins insert blocked ips" ON blocked_ips;
CREATE POLICY "Admins insert blocked ips" ON blocked_ips FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins update blocked ips" ON blocked_ips;
CREATE POLICY "Admins update blocked ips" ON blocked_ips FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins delete blocked ips" ON blocked_ips;
CREATE POLICY "Admins delete blocked ips" ON blocked_ips FOR DELETE TO authenticated USING (public.is_admin());

CREATE TABLE IF NOT EXISTS security_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_type text NOT NULL,
  ip text NOT NULL DEFAULT '',
  detail text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS security_events_created_idx ON security_events (created_at DESC);
ALTER TABLE security_events ENABLE ROW LEVEL SECURITY;
GRANT SELECT, DELETE ON security_events TO authenticated;
DROP POLICY IF EXISTS "Admins read security events" ON security_events;
CREATE POLICY "Admins read security events" ON security_events FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Admins delete security events" ON security_events;
CREATE POLICY "Admins delete security events" ON security_events FOR DELETE TO authenticated USING (public.is_admin());

CREATE TABLE IF NOT EXISTS rate_limit_hits (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ip text NOT NULL,
  action text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rate_limit_hits_lookup_idx ON rate_limit_hits (ip, action, created_at);
ALTER TABLE rate_limit_hits ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.place_order(p_customer jsonb, p_items jsonb, p_honeypot text DEFAULT '')
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_ip text;
  v_settings site_settings%ROWTYPE;
  v_hits int;
  v_item jsonb;
  v_qty int;
  v_product products%ROWTYPE;
  v_lines jsonb := '[]'::jsonb;
  v_subtotal numeric(10,2) := 0;
  v_shipping numeric(10,2);
  v_number text;
  v_name text := btrim(coalesce(p_customer->>'name', ''));
  v_email text := lower(btrim(coalesce(p_customer->>'email', '')));
  v_phone text := btrim(coalesce(p_customer->>'phone', ''));
  v_address text := btrim(coalesce(p_customer->>'address', ''));
  v_city text := btrim(coalesce(p_customer->>'city', ''));
  v_notes text := left(btrim(coalesce(p_customer->>'notes', '')), 500);
BEGIN
  v_ip := btrim(split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', 'unknown'), ',', 1));

  IF coalesce(p_honeypot, '') <> '' THEN
    INSERT INTO security_events (event_type, ip, detail) VALUES ('bot_detected', v_ip, 'Checkout honeypot field was filled');
    RETURN jsonb_build_object('ok', false, 'error', 'Your request could not be processed.');
  END IF;

  IF EXISTS (SELECT 1 FROM blocked_ips WHERE ip = v_ip) THEN
    INSERT INTO security_events (event_type, ip, detail) VALUES ('firewall_block', v_ip, 'Blocked IP attempted checkout');
    RETURN jsonb_build_object('ok', false, 'error', 'Your request could not be processed.');
  END IF;

  SELECT * INTO v_settings FROM site_settings WHERE id = 1;
  IF NOT FOUND OR v_settings.store_status <> 'live' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'The store is not accepting orders right now.');
  END IF;

  DELETE FROM rate_limit_hits WHERE ip = v_ip AND created_at < now() - interval '1 day';
  SELECT count(*) INTO v_hits FROM rate_limit_hits
    WHERE ip = v_ip AND action = 'order' AND created_at > now() - make_interval(mins => v_settings.rate_window_minutes);
  IF v_hits >= v_settings.order_rate_limit THEN
    INSERT INTO security_events (event_type, ip, detail) VALUES ('rate_limited', v_ip, format('Exceeded %s orders per %s min', v_settings.order_rate_limit, v_settings.rate_window_minutes));
    RETURN jsonb_build_object('ok', false, 'error', 'Too many orders from your network. Please wait a few minutes.');
  END IF;
  INSERT INTO rate_limit_hits (ip, action) VALUES (v_ip, 'order');

  IF length(v_name) < 2 OR length(v_name) > 100 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Please enter your full name.');
  END IF;
  IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(v_email) > 200 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Please enter a valid email.');
  END IF;
  IF v_phone !~ '^[0-9+\-\s()]{7,20}$' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Please enter a valid phone number.');
  END IF;
  IF length(v_address) < 4 OR length(v_address) > 300 OR length(v_city) < 2 OR length(v_city) > 100 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Please enter your delivery address and city.');
  END IF;

  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 30 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Your cart is empty or invalid.');
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_qty := CASE WHEN (v_item->>'quantity') ~ '^[0-9]{1,3}$' THEN (v_item->>'quantity')::int ELSE 0 END;
    IF v_qty < 1 OR v_qty > 20 THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Each item quantity must be between 1 and 20.');
    END IF;
    IF (v_item->>'product_id') !~ '^[0-9a-fA-F-]{36}$' THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Your cart contains an unknown product.');
    END IF;
    SELECT * INTO v_product FROM products WHERE id = (v_item->>'product_id')::uuid AND is_active FOR UPDATE;
    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', false, 'error', 'A product in your cart is no longer available.');
    END IF;
    IF v_product.stock < v_qty THEN
      RETURN jsonb_build_object('ok', false, 'error', format('Only %s left of %s.', v_product.stock, v_product.name));
    END IF;
    v_subtotal := v_subtotal + v_product.price * v_qty;
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'product_id', v_product.id, 'name', v_product.name, 'unit', v_product.unit,
      'price', v_product.price, 'quantity', v_qty, 'image_url', v_product.image_url));
  END LOOP;

  FOR v_item IN SELECT * FROM jsonb_array_elements(v_lines) LOOP
    UPDATE products SET stock = stock - (v_item->>'quantity')::int, updated_at = now()
      WHERE id = (v_item->>'product_id')::uuid;
  END LOOP;

  v_shipping := CASE WHEN v_subtotal >= v_settings.free_shipping_over THEN 0 ELSE v_settings.shipping_fee END;
  v_number := 'ILM-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 5));

  INSERT INTO orders (order_number, customer_name, email, phone, address, city, notes, items, subtotal, shipping, total, client_ip)
  VALUES (v_number, v_name, v_email, v_phone, v_address, v_city, v_notes, v_lines, v_subtotal, v_shipping, v_subtotal + v_shipping, v_ip);

  RETURN jsonb_build_object('ok', true, 'order_number', v_number, 'total', v_subtotal + v_shipping);
END;
$$;
GRANT EXECUTE ON FUNCTION public.place_order(jsonb, jsonb, text) TO anon, authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg','image/png','image/webp','image/gif'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read product images" ON storage.objects;
CREATE POLICY "Public read product images" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'product-images');
DROP POLICY IF EXISTS "Admins upload product images" ON storage.objects;
CREATE POLICY "Admins upload product images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-images' AND public.is_admin());
DROP POLICY IF EXISTS "Admins update product images" ON storage.objects;
CREATE POLICY "Admins update product images" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'product-images' AND public.is_admin()) WITH CHECK (bucket_id = 'product-images' AND public.is_admin());
DROP POLICY IF EXISTS "Admins delete product images" ON storage.objects;
CREATE POLICY "Admins delete product images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'product-images' AND public.is_admin());
