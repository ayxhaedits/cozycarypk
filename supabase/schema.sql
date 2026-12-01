-- ============================================================================
-- LUXESTORE PRO v4 - MULTI-TENANT ISOLATED SUPABASE SCHEMA
-- Run this in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

DROP TABLE IF EXISTS public.assigned_stores CASCADE;
DROP TABLE IF EXISTS public.traffic_logs CASCADE;
DROP TABLE IF EXISTS public.chat_messages CASCADE;
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.reviews CASCADE;
DROP TABLE IF EXISTS public.orders CASCADE;
DROP TABLE IF EXISTS public.products CASCADE;
DROP TABLE IF EXISTS public.categories CASCADE;
DROP TABLE IF EXISTS public.store_settings CASCADE;
DROP TABLE IF EXISTS public.customers CASCADE;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE public.store_settings (
  id TEXT PRIMARY KEY DEFAULT 'main', -- 'main' or assigned store slug
  store_name TEXT NOT NULL DEFAULT 'CozyCarry PK',
  logo_url TEXT DEFAULT '',
  currency TEXT NOT NULL DEFAULT 'PKR',
  currency_symbol TEXT NOT NULL DEFAULT 'Rs.',
  exchange_rate NUMERIC NOT NULL DEFAULT 1,
  whatsapp_number TEXT NOT NULL DEFAULT '923001234567',
  whatsapp_template TEXT NOT NULL DEFAULT 'Assalam-o-Alaikum! New Order:\n*Order ID:* {{order_id}}\n*Items:*\n{{items}}\n*Total:* {{total}}\n*Customer:* {{name}}\n*Address:* {{address}}\n*Phone:* {{phone}}\n*Alt Phone:* {{phone2}}\n*Note:* {{note}}',
  theme_id TEXT NOT NULL DEFAULT 'grad-aurora-5',
  font_family TEXT NOT NULL DEFAULT 'Plus Jakarta Sans',
  dark_mode BOOLEAN NOT NULL DEFAULT false,
  admin_email TEXT NOT NULL DEFAULT 'admin@luxestore.com',
  admin_password TEXT NOT NULL DEFAULT 'admin123',
  announcement_bar JSONB NOT NULL DEFAULT '{"enabled":true,"text":"Wholesale Prices Rozana • Nationwide Cash on Delivery • Free Shipping Above Rs. 3,000","bg_color":"#0f766e","text_color":"#ffffff","opacity":1,"speed":22}'::jsonb,
  cat_settings JSONB NOT NULL DEFAULT '{"circle_size":88,"scroll_speed":28,"scroll_direction":"left"}'::jsonb,
  hero_settings JSONB NOT NULL DEFAULT '{"interval_sec":5,"transition":"fade","animation":"anim-fade-up"}'::jsonb,
  weekly_offer JSONB NOT NULL DEFAULT '{"enabled":true,"title":"WEEKLY OFFER","end_time":"2026-12-31T23:59:59","subtitle":"Or Till The Stock Last"}'::jsonb,
  contact_info JSONB NOT NULL DEFAULT '{"phone":"(021) 11-11-COZY","email":"support@cozycarry.pk","address":"Main Boulevard, Faisalabad, Pakistan"}'::jsonb,
  hero_slides JSONB NOT NULL DEFAULT '[]'::jsonb,
  partner_deals JSONB NOT NULL DEFAULT '[]'::jsonb,
  sale_banners JSONB NOT NULL DEFAULT '[]'::jsonb,
  custom_sections JSONB NOT NULL DEFAULT '[]'::jsonb,
  section_animations JSONB NOT NULL DEFAULT '{}'::jsonb,
  sections_order JSONB NOT NULL DEFAULT '["hero","categories","main_categories","weekly_offer","featured_products","catalog","affiliate_products","partners","sale_banner"]'::jsonb,
  featured_order JSONB NOT NULL DEFAULT '[]'::jsonb,
  copy_settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  animation_style TEXT NOT NULL DEFAULT 'anim-fade-up',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_slug TEXT NOT NULL DEFAULT 'main',
  name TEXT NOT NULL,
  level INT NOT NULL CHECK (level IN (1, 2, 3)),
  parent_id UUID REFERENCES public.categories(id) ON DELETE CASCADE,
  image_url TEXT DEFAULT '',
  max_products INT NOT NULL DEFAULT 100,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_slug TEXT NOT NULL DEFAULT 'main',
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  cat_level1 UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  cat_level2 UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  cat_level3 UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  actual_price NUMERIC NOT NULL DEFAULT 0,
  sale_price NUMERIC NOT NULL DEFAULT 0,
  rating NUMERIC NOT NULL DEFAULT 4.8,
  quantity INT NOT NULL DEFAULT 10,
  sold_count INT NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_weekly_offer BOOLEAN NOT NULL DEFAULT false,
  buy_now_link TEXT DEFAULT '',
  cover_image TEXT DEFAULT '',
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_slug TEXT NOT NULL DEFAULT 'main',
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  phone TEXT DEFAULT '',
  address TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'customer',
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  wishlist JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_spend NUMERIC NOT NULL DEFAULT 0,
  last_login TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(store_slug, email)
);

CREATE TABLE public.orders (
  id TEXT PRIMARY KEY,
  store_slug TEXT NOT NULL DEFAULT 'main',
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  visitor_tag TEXT DEFAULT '',
  customer_name TEXT NOT NULL,
  customer_email TEXT DEFAULT '',
  address TEXT NOT NULL,
  phone1 TEXT NOT NULL,
  phone2 TEXT DEFAULT '',
  note TEXT DEFAULT '',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_amount NUMERIC NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'PKR',
  order_via TEXT NOT NULL DEFAULT 'web',
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Confirmed', 'On The Way', 'Delivered', 'Returned')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_slug TEXT NOT NULL DEFAULT 'main',
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  reviewer_name TEXT NOT NULL,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  message TEXT NOT NULL,
  image_url TEXT DEFAULT '',
  is_admin_review BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_slug TEXT NOT NULL DEFAULT 'main',
  target_id TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT 'Store Update',
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_slug TEXT NOT NULL DEFAULT 'main',
  session_id TEXT NOT NULL,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('customer', 'visitor', 'admin')),
  sender_name TEXT NOT NULL,
  message TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.traffic_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_slug TEXT NOT NULL DEFAULT 'main',
  visitor_tag TEXT NOT NULL,
  ip_address TEXT DEFAULT '0.0.0.0',
  country TEXT DEFAULT 'Unknown',
  city TEXT DEFAULT 'Unknown',
  browser TEXT DEFAULT 'Chrome',
  os TEXT DEFAULT 'Windows',
  referrer_source TEXT NOT NULL DEFAULT 'Direct',
  referrer_url TEXT DEFAULT '',
  landing_page TEXT DEFAULT '/',
  pages_visited JSONB NOT NULL DEFAULT '["/"]'::jsonb,
  device_type TEXT NOT NULL DEFAULT 'Desktop',
  page_path TEXT DEFAULT '/',
  visited_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.assigned_stores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT UNIQUE NOT NULL,
  store_name TEXT NOT NULL,
  owner_email TEXT NOT NULL,
  owner_password TEXT NOT NULL,
  features JSONB NOT NULL DEFAULT '{"chat":true,"weekly_offer":true,"affiliate":true,"reviews":true,"themes":true,"traffic":true,"reports":true}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.traffic_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assigned_stores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access" ON public.store_settings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON public.categories FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON public.products FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON public.customers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON public.orders FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON public.reviews FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON public.notifications FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON public.chat_messages FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON public.traffic_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON public.assigned_stores FOR ALL USING (true) WITH CHECK (true);

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.store_settings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.categories;
ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.reviews;
ALTER PUBLICATION supabase_realtime ADD TABLE public.traffic_logs;

INSERT INTO public.store_settings (id, store_name, currency, currency_symbol)
VALUES ('main', 'CozyCarry PK', 'PKR', 'Rs.')
ON CONFLICT (id) DO NOTHING;
