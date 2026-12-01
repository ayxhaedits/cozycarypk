import { SUPABASE_CONFIG } from './config.js';

export function getStoreSlug() {
  const slug = new URLSearchParams(window.location.search).get('store');
  return slug ? slug.toLowerCase().replace(/[^a-z0-9-]/g, '') : 'main';
}

const DEFAULT_SETTINGS = (slug = 'main') => ({
  id: slug,
  store_name: slug === 'main' ? 'CozyCarry PK' : slug.toUpperCase(),
  logo_url: '',
  currency: 'PKR', currency_symbol: 'Rs.', exchange_rate: 1,
  whatsapp_number: '923001234567',
  whatsapp_template: 'Assalam-o-Alaikum! New Order:\n*Order ID:* {{order_id}}\n*Items:*\n{{items}}\n*Total:* {{total}}\n*Customer:* {{name}}\n*Address:* {{address}}\n*Phone:* {{phone}}\n*Alt Phone:* {{phone2}}\n*Note:* {{note}}',
  theme_id: 'grad-aurora-5', font_family: 'Plus Jakarta Sans', dark_mode: false,
  admin_email: 'admin@luxestore.com', admin_password: 'admin123',
  announcement_bar: { enabled: true, text: 'Wholesale Prices Rozana • Nationwide Cash on Delivery • Free Shipping Above Rs. 3,000', bg_color: '#0f766e', text_color: '#ffffff', opacity: 1, speed: 22 },
  cat_settings: { circle_size: 88, scroll_speed: 28, scroll_direction: 'left' },
  hero_settings: { interval_sec: 5, transition: 'fade', animation: 'anim-fade-up' },
  weekly_offer: { enabled: true, title: 'WEEKLY OFFER', end_time: '2026-12-31T23:59:59', subtitle: 'Or Till The Stock Last' },
  contact_info: { phone: '(021) 11-11-COZY', email: 'support@cozycarry.pk', address: 'Main Boulevard, Faisalabad, Pakistan' },
  hero_slides: [
    { title: 'Elevate Your Everyday Style', subtitle: 'Curated footwear, apparel, and luxury essentials.', cta: 'Shop Collection', image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1080&q=80' },
    { title: 'New Season Footwear Drop', subtitle: 'Iconic silhouettes delivered to your doorstep.', cta: 'Explore Shoes', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1080&q=80' }
  ],
  partner_deals: [
    { name: 'Nike Official', offer: 'Up to 25% Off Running', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80', link: '#' },
    { name: 'Adidas Originals', offer: 'Flat 20% Weekend Deal', image: 'https://images.unsplash.com/photo-1518002171953-a080ee817e1f?w=600&q=80', link: '#' },
    { name: 'Bata Heritage', offer: 'Buy 2 Get 1 Free', image: 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=600&q=80', link: '#' }
  ],
  sale_banners: [
    { title: 'FLASH MEGA SALE — UP TO 40% OFF', subtitle: 'Limited time offer on featured collections.', badge: 'LIMITED OFFER', cta: 'Grab Deal Now', image: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1080&q=80' }
  ],
  custom_sections: [],
  section_animations: {},
  sections_order: ['hero', 'categories', 'main_categories', 'weekly_offer', 'featured_products', 'catalog', 'affiliate_products', 'partners', 'sale_banner'],
  featured_order: [],
  copy_settings: {
    hero_heading: 'Elevate Your Everyday Style', categories_heading: 'Top Categories',
    categories_subheading: 'Explore trending 3rd-level collections', catalog_heading: 'All Products',
    catalog_subheading: 'Handpicked quality products with instant checkout', partners_heading: 'Our Partner Deals',
    footer_text: 'Premium quality products delivered nationwide with 24/7 live support.'
  },
  animation_style: 'anim-fade-up'
});

function getEmptyDB(slug) {
  return {
    settings: DEFAULT_SETTINGS(slug),
    categories: [], products: [], customers: [], orders: [],
    reviews: [], notifications: [], chat_messages: [], traffic_logs: [], assigned_stores: []
  };
}

class DataClient {
  constructor() {
    this.sb = null;
    this.isSupabase = false;
    this.initClient();
  }

  get slug() { return getStoreSlug(); }
  get lsKey() { return `luxestore_pro_db_v4_${this.slug}`; }

  initClient() {
    const url = SUPABASE_CONFIG.url;
    const key = SUPABASE_CONFIG.anonKey;
    if (window.supabase && url && key && url.startsWith('http')) {
      try { this.sb = window.supabase.createClient(url, key); this.isSupabase = true; }
      catch { this.isSupabase = false; }
    }
  }

  getLocal() {
    const raw = localStorage.getItem(this.lsKey);
    if (!raw) {
      const empty = getEmptyDB(this.slug);
      localStorage.setItem(this.lsKey, JSON.stringify(empty));
      return empty;
    }
    try {
      const parsed = JSON.parse(raw);
      return { ...getEmptyDB(this.slug), ...parsed, settings: { ...DEFAULT_SETTINGS(this.slug), ...(parsed.settings || {}) } };
    } catch { return getEmptyDB(this.slug); }
  }

  saveLocal(db) { localStorage.setItem(this.lsKey, JSON.stringify(db)); }
  uid() { return crypto.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2, 11); }

  async loadAll() {
    const sl = this.slug;
    if (!this.isSupabase) return this.getLocal();
    try {
      const [s, c, p, cu, o, r, n, ch, t, as] = await Promise.all([
        this.sb.from('store_settings').select('*').eq('id', sl).maybeSingle(),
        this.sb.from('categories').select('*').eq('store_slug', sl).order('sort_order', { ascending: true }),
        this.sb.from('products').select('*').eq('store_slug', sl).order('created_at', { ascending: false }),
        this.sb.from('customers').select('*').eq('store_slug', sl).order('created_at', { ascending: false }),
        this.sb.from('orders').select('*').eq('store_slug', sl).order('created_at', { ascending: false }),
        this.sb.from('reviews').select('*').eq('store_slug', sl).order('created_at', { ascending: false }),
        this.sb.from('notifications').select('*').eq('store_slug', sl).order('created_at', { ascending: false }),
        this.sb.from('chat_messages').select('*').eq('store_slug', sl).order('created_at', { ascending: true }),
        this.sb.from('traffic_logs').select('*').eq('store_slug', sl).order('visited_at', { ascending: false }).limit(250),
        this.sb.from('assigned_stores').select('*').order('created_at', { ascending: false })
      ]);
      const data = {
        settings: s.data ? { ...DEFAULT_SETTINGS(sl), ...s.data } : DEFAULT_SETTINGS(sl),
        categories: c.data || [], products: p.data || [], customers: cu.data || [],
        orders: o.data || [], reviews: r.data || [], notifications: n.data || [],
        chat_messages: ch.data || [], traffic_logs: t.data || [], assigned_stores: as.data || []
      };
      this.saveLocal(data);
      return data;
    } catch { return this.getLocal(); }
  }

  async updateSettings(patch) {
    const db = this.getLocal();
    db.settings = { ...db.settings, ...patch, id: this.slug, updated_at: new Date().toISOString() };
    this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('store_settings').upsert({ ...db.settings, id: this.slug });
    return db.settings;
  }

  async saveCategory(cat) {
    const db = this.getLocal();
    const record = {
      id: cat.id || this.uid(), store_slug: this.slug, name: cat.name, level: Number(cat.level),
      parent_id: cat.parent_id || null, image_url: cat.image_url || '',
      max_products: Number(cat.max_products || 100), sort_order: Number(cat.sort_order || 0),
      created_at: cat.created_at || new Date().toISOString()
    };
    const idx = db.categories.findIndex(x => x.id === record.id);
    if (idx >= 0) db.categories[idx] = record; else db.categories.push(record);
    this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('categories').upsert(record);
    return record;
  }

  async deleteCategory(id) {
    const db = this.getLocal(); const toDelete = new Set([id]); let added = true;
    while (added) { added = false; for (const c of db.categories) { if (c.parent_id && toDelete.has(c.parent_id) && !toDelete.has(c.id)) { toDelete.add(c.id); added = true; } } }
    db.categories = db.categories.filter(c => !toDelete.has(c.id)); this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('categories').delete().eq('id', id).eq('store_slug', this.slug);
  }

  async deleteAllCategories() {
    const db = this.getLocal(); db.categories = []; this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('categories').delete().eq('store_slug', this.slug);
  }

  async saveProduct(prod) {
    const db = this.getLocal();
    const record = {
      id: prod.id || this.uid(), store_slug: this.slug, name: prod.name, description: prod.description || '',
      cat_level1: prod.cat_level1 || null, cat_level2: prod.cat_level2 || null, cat_level3: prod.cat_level3 || null,
      actual_price: Number(prod.actual_price || 0), sale_price: Number(prod.sale_price || 0),
      rating: Number(prod.rating || 4.8), quantity: Number(prod.quantity ?? 10), sold_count: Number(prod.sold_count || 0),
      is_featured: Boolean(prod.is_featured), is_weekly_offer: Boolean(prod.is_weekly_offer),
      buy_now_link: prod.buy_now_link || '', cover_image: prod.cover_image || '',
      images: Array.isArray(prod.images) ? prod.images.slice(0, 5) : [], created_at: prod.created_at || new Date().toISOString()
    };
    const idx = db.products.findIndex(x => x.id === record.id);
    if (idx >= 0) db.products[idx] = record; else db.products.unshift(record);
    this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('products').upsert(record);
    return record;
  }

  async deleteProduct(id) {
    const db = this.getLocal(); db.products = db.products.filter(p => p.id !== id); this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('products').delete().eq('id', id).eq('store_slug', this.slug);
  }

  async deleteAllProducts() {
    const db = this.getLocal(); db.products = []; this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('products').delete().eq('store_slug', this.slug);
  }

  async saveCustomer(cust) {
    const db = this.getLocal();
    const record = {
      id: cust.id || this.uid(), store_slug: this.slug, name: cust.name, email: cust.email.toLowerCase().trim(),
      password_hash: cust.password_hash, phone: cust.phone || '', address: cust.address || '',
      role: cust.role || 'customer', status: cust.status || 'ACTIVE', wishlist: cust.wishlist || [],
      total_spend: Number(cust.total_spend || 0), last_login: cust.last_login || new Date().toISOString(),
      created_at: cust.created_at || new Date().toISOString()
    };
    const idx = db.customers.findIndex(x => x.id === record.id || x.email === record.email);
    if (idx >= 0) db.customers[idx] = { ...db.customers[idx], ...record }; else db.customers.unshift(record);
    this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('customers').upsert(record);
    return record;
  }

  async deleteCustomer(id) {
    const db = this.getLocal(); db.customers = db.customers.filter(c => c.id !== id); this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('customers').delete().eq('id', id).eq('store_slug', this.slug);
  }

  async createOrder(order) {
    const db = this.getLocal();
    const record = {
      id: order.id || 'ORD-' + Math.floor(100000 + Math.random() * 900000),
      store_slug: this.slug, customer_id: order.customer_id || null, visitor_tag: order.visitor_tag || '',
      customer_name: order.customer_name, customer_email: order.customer_email || '',
      address: order.address, phone1: order.phone1, phone2: order.phone2 || '', note: order.note || '',
      items: order.items || [], total_amount: Number(order.total_amount || 0),
      currency: order.currency || db.settings.currency, order_via: order.order_via || 'web',
      status: order.status || 'Pending', created_at: new Date().toISOString()
    };
    db.orders.unshift(record);
    for (const item of record.items) {
      const p = db.products.find(x => x.id === item.product_id);
      if (p) {
        p.quantity = Math.max(0, Number(p.quantity) - Number(item.qty || 1));
        p.sold_count = Number(p.sold_count || 0) + Number(item.qty || 1);
        if (this.isSupabase) await this.sb.from('products').update({ quantity: p.quantity, sold_count: p.sold_count }).eq('id', p.id);
      }
    }
    if (record.customer_id) {
      const c = db.customers.find(x => x.id === record.customer_id);
      if (c) { c.total_spend = Number(c.total_spend || 0) + record.total_amount; if (this.isSupabase) await this.sb.from('customers').update({ total_spend: c.total_spend }).eq('id', c.id); }
    }
    this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('orders').insert(record);
    return record;
  }

  async updateOrderStatus(orderId, status) {
    const db = this.getLocal(); const o = db.orders.find(x => x.id === orderId);
    if (o) o.status = status; this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('orders').update({ status }).eq('id', orderId).eq('store_slug', this.slug);
    return o;
  }

  async deleteOrder(orderId) {
    const db = this.getLocal(); db.orders = db.orders.filter(o => o.id !== orderId); this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('orders').delete().eq('id', orderId).eq('store_slug', this.slug);
  }

  async deleteAllOrders() {
    const db = this.getLocal(); db.orders = []; this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('orders').delete().eq('store_slug', this.slug);
  }

  async sendNotification({ target_id, title, message }) {
    const db = this.getLocal();
    const record = { id: this.uid(), store_slug: this.slug, target_id, title: title || 'Store Update', message, is_read: false, created_at: new Date().toISOString() };
    db.notifications.unshift(record); this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('notifications').insert(record);
    return record;
  }

  async markNotificationsRead(targetId) {
    const db = this.getLocal(); db.notifications.forEach(n => { if (n.target_id === targetId) n.is_read = true; }); this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('notifications').update({ is_read: true }).eq('target_id', targetId).eq('store_slug', this.slug);
  }

  async sendChatMessage(msg) {
    const db = this.getLocal();
    const record = { id: this.uid(), store_slug: this.slug, session_id: msg.session_id, sender_role: msg.sender_role, sender_name: msg.sender_name, message: msg.message || '', image_url: msg.image_url || '', created_at: new Date().toISOString() };
    db.chat_messages.push(record); this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('chat_messages').insert(record);
    return record;
  }

  async saveReview(rev) {
    const db = this.getLocal();
    const record = { id: this.uid(), store_slug: this.slug, product_id: rev.product_id, reviewer_name: rev.reviewer_name, rating: Number(rev.rating || 5), message: rev.message, image_url: rev.image_url || '', is_admin_review: Boolean(rev.is_admin_review), created_at: new Date().toISOString() };
    db.reviews.unshift(record); this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('reviews').insert(record);
    return record;
  }

  async logTraffic(log) {
    const db = this.getLocal();
    const record = {
      id: this.uid(), store_slug: this.slug, visitor_tag: log.visitor_tag, ip_address: log.ip_address || '0.0.0.0',
      country: log.country || 'Unknown', city: log.city || 'Unknown', browser: log.browser || 'Chrome', os: log.os || 'Windows',
      referrer_source: log.referrer_source || 'Direct', referrer_url: log.referrer_url || '',
      landing_page: log.landing_page || '/', pages_visited: log.pages_visited || ['/'],
      device_type: log.device_type || 'Desktop', page_path: log.page_path || '/', visited_at: new Date().toISOString()
    };
    db.traffic_logs.unshift(record); if (db.traffic_logs.length > 250) db.traffic_logs = db.traffic_logs.slice(0, 250); this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('traffic_logs').insert(record);
    return record;
  }

  async clearTraffic() {
    const db = this.getLocal(); db.traffic_logs = []; this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('traffic_logs').delete().eq('store_slug', this.slug);
  }

  async saveAssignedStore(store) {
    const db = this.getLocal();
    const record = {
      id: store.id || this.uid(), slug: store.slug.toLowerCase().replace(/[^a-z0-9-]/g, ''),
      store_name: store.store_name, owner_email: store.owner_email.toLowerCase().trim(),
      owner_password: store.owner_password, features: store.features, is_active: store.is_active !== false,
      created_at: store.created_at || new Date().toISOString()
    };
    const idx = db.assigned_stores.findIndex(x => x.id === record.id || x.slug === record.slug);
    if (idx >= 0) db.assigned_stores[idx] = record; else db.assigned_stores.unshift(record);
    this.saveLocal(db);
    if (this.isSupabase) {
      await this.sb.from('assigned_stores').upsert(record);
      // Create isolated store_settings row for the newly assigned store
      await this.sb.from('store_settings').upsert({
        ...DEFAULT_SETTINGS(record.slug),
        id: record.slug,
        store_name: record.store_name,
        admin_email: record.owner_email,
        admin_password: record.owner_password
      });
    }
    return record;
  }

  async deleteAssignedStore(id) {
    const db = this.getLocal(); db.assigned_stores = db.assigned_stores.filter(x => x.id !== id); this.saveLocal(db);
    if (this.isSupabase) await this.sb.from('assigned_stores').delete().eq('id', id);
  }

  async clearAllData() {
    const sl = this.slug;
    const empty = getEmptyDB(sl); this.saveLocal(empty);
    if (this.isSupabase) {
      await Promise.all([
        this.sb.from('traffic_logs').delete().eq('store_slug', sl),
        this.sb.from('chat_messages').delete().eq('store_slug', sl),
        this.sb.from('notifications').delete().eq('store_slug', sl),
        this.sb.from('reviews').delete().eq('store_slug', sl),
        this.sb.from('orders').delete().eq('store_slug', sl),
        this.sb.from('products').delete().eq('store_slug', sl),
        this.sb.from('categories').delete().eq('store_slug', sl),
        this.sb.from('customers').delete().eq('store_slug', sl)
      ]);
    }
    return empty;
  }

  // Granular Demo Data Loader (Control exact count of Categories, Products, Hero Banners, Sale Banners, Orders, Reviews)
  async loadDemoData({ catsCount = 3, prodsCount = 8, heroCount = 2, saleCount = 2, ordersCount = 2, reviewsCount = 4 } = {}) {
    const sl = this.slug;
    const db = this.getLocal();

    const l1Pool = [
      { name: "Men's", img: 'https://images.unsplash.com/photo-1490578474895-699cd4e2cf59?w=600&q=80' },
      { name: "Women's", img: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80' },
      { name: 'Accessories', img: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80' },
      { name: 'Footwear', img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80' },
      { name: 'Electronics', img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80' }
    ];

    const l1List = []; const l2List = []; const l3List = [];
    for (let i = 0; i < Math.max(1, catsCount); i++) {
      const base = l1Pool[i % l1Pool.length];
      const c1 = { id: this.uid(), store_slug: sl, name: i >= l1Pool.length ? `${base.name} ${i + 1}` : base.name, level: 1, parent_id: null, image_url: base.img, max_products: 50, sort_order: i + 1 };
      const c2 = { id: this.uid(), store_slug: sl, name: `${c1.name} Collection`, level: 2, parent_id: c1.id, image_url: base.img, max_products: 30, sort_order: i + 1 };
      const c3 = { id: this.uid(), store_slug: sl, name: `${c1.name} Top Picks`, level: 3, parent_id: c2.id, image_url: base.img, max_products: 20, sort_order: i + 1 };
      l1List.push(c1); l2List.push(c2); l3List.push(c3);
    }
    db.categories = [...l1List, ...l2List, ...l3List];

    const sampleImgs = [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
      'https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=800&q=80',
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80',
      'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&q=80',
      'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=800&q=80',
      'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=800&q=80',
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800&q=80'
    ];
    const pNames = ['Nike Air Zoom Pegasus', 'Adidas Ultraboost Light', 'Bata Heritage Leather', 'Chrono Steel Watch', 'Artisan Leather Tote', 'Slim Fit Oxford Shirt', 'Nike React Infinity', 'Titanium Smartwatch'];

    const prods = [];
    for (let i = 0; i < prodsCount; i++) {
      const ci = i % l1List.length;
      const cover = sampleImgs[i % sampleImgs.length];
      const actual = 4500 + (i * 1100);
      prods.push({
        id: this.uid(), store_slug: sl, name: `${pNames[i % pNames.length]} #${i + 1}`,
        description: 'Premium breathable materials with all-day comfort and verified quality.',
        cat_level1: l1List[ci].id, cat_level2: l2List[ci].id, cat_level3: l3List[ci].id,
        actual_price: actual, sale_price: Math.round(actual * 0.78),
        rating: Number((4.4 + ((i % 6) * 0.1)).toFixed(1)),
        quantity: i === 2 ? 0 : 14 + i * 2, sold_count: 5 + i * 3,
        is_featured: i < Math.max(2, Math.floor(prodsCount / 2)), is_weekly_offer: i < 4,
        buy_now_link: i === 3 ? 'https://example.com/partner-deal' : '',
        cover_image: cover, images: [cover, sampleImgs[(i + 1) % sampleImgs.length], sampleImgs[(i + 2) % sampleImgs.length], sampleImgs[(i + 3) % sampleImgs.length]],
        created_at: new Date().toISOString()
      });
    }
    db.products = prods;

    // Hero Banners
    const heroSlides = [];
    for (let i = 0; i < heroCount; i++) {
      heroSlides.push({ title: `Season Drop #${i + 1}`, subtitle: 'Exclusive styles delivered across Pakistan.', cta: 'Shop Now', image: sampleImgs[i % sampleImgs.length] });
    }
    // Sale Banners
    const saleBanners = [];
    for (let i = 0; i < saleCount; i++) {
      saleBanners.push({ title: `FLASH SALE #${i + 1} — UP TO ${30 + i * 10}% OFF`, subtitle: 'Limited time offer on trending collections.', badge: 'HOT DEAL', cta: 'Grab Offer', image: sampleImgs[(i + 2) % sampleImgs.length] });
    }
    db.settings = { ...db.settings, hero_slides: heroSlides, sale_banners: saleBanners };

    const demoCust = { id: this.uid(), store_slug: sl, name: 'Ali Raza', email: `ali.${sl}@example.com`, password_hash: '123456', phone: '0300-1122334', address: 'Model Town, Faisalabad', role: 'customer', status: 'ACTIVE', wishlist: [], total_spend: 12500, last_login: new Date().toISOString(), created_at: new Date().toISOString() };
    db.customers = [demoCust];

    const ords = [];
    for (let i = 0; i < ordersCount; i++) {
      const p = prods[i % Math.max(1, prods.length)];
      ords.push({ id: `ORD-${Math.floor(100000 + Math.random() * 900000)}`, store_slug: sl, customer_id: demoCust.id, visitor_tag: '', customer_name: demoCust.name, customer_email: demoCust.email, address: demoCust.address, phone1: demoCust.phone, phone2: '', note: '', items: p ? [{ product_id: p.id, name: p.name, qty: 1, price: p.sale_price }] : [], total_amount: p ? p.sale_price : 3500, currency: db.settings.currency, order_via: i % 2 === 0 ? 'web' : 'whatsapp', status: 'Confirmed', created_at: new Date().toISOString() });
    }
    db.orders = ords;

    const revs = [];
    for (let i = 0; i < reviewsCount; i++) {
      const p = prods[i % Math.max(1, prods.length)];
      if (p) revs.push({ id: this.uid(), store_slug: sl, product_id: p.id, reviewer_name: ['Ayesha', 'Hamza', 'Zain', 'Sana'][i % 4], rating: 5, message: 'Amazing quality and super fast delivery!', image_url: '', is_admin_review: true, created_at: new Date().toISOString() });
    }
    db.reviews = revs;

    this.saveLocal(db);
    if (this.isSupabase) {
      await this.sb.from('store_settings').upsert({ ...db.settings, id: sl });
      await this.sb.from('categories').upsert(l1List);
      await this.sb.from('categories').upsert(l2List);
      await this.sb.from('categories').upsert(l3List);
      if (prods.length) await this.sb.from('products').upsert(prods);
      await this.sb.from('customers').upsert(demoCust);
      if (ords.length) await this.sb.from('orders').upsert(ords);
      if (revs.length) await this.sb.from('reviews').upsert(revs);
    }
    return db;
  }
}

export const dbClient = new DataClient();
