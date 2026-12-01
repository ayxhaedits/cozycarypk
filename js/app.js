import { dbClient, getStoreSlug } from './supabase-client.js';
import { applyTheme } from './themes.js';
import { formatPrice, processImageFile } from './config.js';
import { openAdminPanel, refreshAdminIfOpen, navigateAdminTo } from './admin.js';
import { adminAlerts } from './notifications.js';

export const state = {
  db: null,
  user: JSON.parse(localStorage.getItem(`ls_current_user_${getStoreSlug()}`) || 'null'),
  isAdmin: localStorage.getItem(`ls_is_admin_${getStoreSlug()}`) === 'true',
  assignedStore: null,
  visitorTag: '',
  cart: JSON.parse(localStorage.getItem('ls_cart') || '[]'),
  wishlist: JSON.parse(localStorage.getItem('ls_wishlist') || '[]'),
  selectedCategoryId: null,
  searchQuery: '',
  heroIndex: 0,
  checkoutMode: 'cart',
  buyNowProduct: null,
  chatPendingImage: ''
};

let heroTimer = null;
let countdownTimer = null;

export function showToast(msg, type = 'info') {
  const box = document.getElementById('toast-box');
  const el = document.createElement('div');
  const colors = type === 'error' ? 'bg-rose-600' : type === 'success' ? 'bg-emerald-600' : 'bg-slate-900 dark:bg-slate-700';
  el.className = `${colors} text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium anim-fade-up`;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

export function wirePasswordEyes(root = document) {
  root.querySelectorAll('.pw-eye-btn').forEach(btn => {
    btn.onclick = () => {
      const inp = document.getElementById(btn.dataset.target);
      if (!inp) return;
      inp.type = inp.type === 'password' ? 'text' : 'password';
      btn.textContent = inp.type === 'password' ? '👁' : '🙈';
    };
  });
}

function initVisitorTag() {
  let tag = localStorage.getItem('ls_visitor_tag');
  if (!tag) {
    let counter = Number(localStorage.getItem('ls_visitor_counter') || '0') + 1;
    localStorage.setItem('ls_visitor_counter', String(counter));
    tag = `Visitor ${counter}`;
    localStorage.setItem('ls_visitor_tag', tag);
  }
  state.visitorTag = tag;
}

async function detectTrafficAndGeo() {
  const ref = document.referrer || '';
  const ua = navigator.userAgent || '';
  const device = /Mobi|Android|iPhone|iPad/i.test(ua) ? 'Mobile' : 'Desktop';
  const browser = ua.includes('Edg') ? 'Edge' : ua.includes('Chrome') ? 'Chrome' : ua.includes('Firefox') ? 'Firefox' : ua.includes('Safari') ? 'Safari' : 'Browser';
  const os = ua.includes('Win') ? 'Windows' : ua.includes('Android') ? 'Android' : ua.includes('iPhone') || ua.includes('iPad') ? 'iOS' : ua.includes('Mac') ? 'macOS' : 'Linux';
  let source = 'Direct';
  if (ref.includes('facebook') || ref.includes('fb.')) source = 'Facebook';
  else if (ref.includes('instagram')) source = 'Instagram';
  else if (ref.includes('tiktok')) source = 'TikTok';
  else if (ref.includes('youtube')) source = 'YouTube';
  else if (ref.includes('google')) source = 'Google Search';
  else if (ref) { try { source = new URL(ref).hostname; } catch { source = 'Referral'; } }

  let country = 'Unknown', city = 'Unknown', ip = '0.0.0.0';
  try {
    const res = await fetch('https://ipwho.is/', { signal: AbortSignal.timeout(2500) });
    if (res.ok) {
      const geo = await res.json();
      if (geo.success !== false) {
        country = geo.country || 'Unknown';
        city = geo.city || 'Unknown';
        ip = geo.ip || '0.0.0.0';
      }
    }
  } catch {}
  return { source, ref, device, browser, os, country, city, ip };
}

function resolveAssignedStore() {
  const slug = new URLSearchParams(window.location.search).get('store');
  if (!slug || !state.db?.assigned_stores) { state.assignedStore = null; return; }
  const found = state.db.assigned_stores.find(s => s.slug === slug && s.is_active !== false);
  state.assignedStore = found || null;
}

export function isFeatureOn(key) {
  if (!state.assignedStore) return true;
  return state.assignedStore.features?.[key] !== false;
}

function renderAllUI() {
  resolveAssignedStore();
  const s = state.db.settings;
  applyTheme(s.theme_id, s.dark_mode, s.font_family || 'Plus Jakarta Sans');
  applyDynamicVars(s);
  renderAnnouncementBar(s);
  renderNavbar();
  renderDesktopMegaNav();
  renderStorefront();
  renderHamburgerTree();
  renderNotifications();
  renderCart();
  renderWishlistBadge();
  renderChatMessages();
  renderContactInfo(s);
  refreshAdminIfOpen();
  if (window.lucide) window.lucide.createIcons();
}

export async function reloadApp() {
  state.db = await dbClient.loadAll();
  renderAllUI();
}

function applyDynamicVars(s) {
  const root = document.documentElement;
  const cs = s.cat_settings || {};
  root.style.setProperty('--cat-size', `${cs.circle_size || 88}px`);
  root.style.setProperty('--cat-speed', `${cs.scroll_speed || 28}s`);
  root.style.setProperty('--cat-dir', cs.scroll_direction === 'right' ? 'reverse' : 'normal');
  const ab = s.announcement_bar || {};
  root.style.setProperty('--ann-speed', `${ab.speed || 22}s`);
}

function renderAnnouncementBar(s) {
  const bar = document.getElementById('announcement-bar');
  const track = document.getElementById('announcement-track');
  const ab = s.announcement_bar || {};
  if (!ab.enabled || !ab.text) { bar.classList.add('hidden'); return; }
  bar.classList.remove('hidden');
  bar.style.backgroundColor = ab.bg_color || 'var(--primary)';
  bar.style.color = ab.text_color || '#ffffff';
  bar.style.opacity = ab.opacity ?? 1;
  track.innerHTML = `<span>${ab.text}</span>`.repeat(6);
}

function renderNavbar() {
  const s = state.db.settings;
  const displayName = state.assignedStore ? state.assignedStore.store_name : (s.store_name || 'Store');
  document.title = displayName;
  document.getElementById('nav-store-name').textContent = displayName;
  document.getElementById('footer-brand').textContent = displayName;
  document.getElementById('footer-brand-copy').textContent = displayName;
  document.getElementById('footer-copy').textContent = s.copy_settings?.footer_text || '';
  document.getElementById('footer-year').textContent = new Date().getFullYear();

  const logoImg = document.getElementById('nav-logo');
  const logoFallback = document.getElementById('nav-logo-fallback');
  if (s.logo_url) { logoImg.src = s.logo_url; logoImg.classList.remove('hidden'); logoFallback.classList.add('hidden'); }
  else { logoImg.classList.add('hidden'); logoFallback.classList.remove('hidden'); logoFallback.textContent = displayName.charAt(0).toUpperCase(); }

  const authBtn = document.getElementById('btn-auth-open');
  const adminBtn = document.getElementById('btn-open-admin');
  const mobAcc = document.getElementById('mobile-drawer-account');

  if (state.isAdmin) {
    authBtn.textContent = 'Admin Account';
    adminBtn.classList.remove('hidden');
    adminBtn.classList.add('sm:inline-flex');
    mobAcc.innerHTML = `
      <button id="mob-open-adm" class="flex-1 py-2 px-3 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold">Open Admin Panel</button>
      <button id="mob-signout" class="py-2 px-3 rounded-xl bg-rose-100 text-rose-700 text-xs font-bold">Sign Out</button>
    `;
  } else if (state.user) {
    authBtn.textContent = state.user.name.split(' ')[0];
    adminBtn.classList.add('hidden');
    mobAcc.innerHTML = `
      <button id="mob-open-prof" class="flex-1 py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">My Dashboard</button>
      <button id="mob-signout" class="py-2 px-3 rounded-xl bg-rose-100 text-rose-700 text-xs font-bold">Sign Out</button>
    `;
  } else {
    authBtn.textContent = 'Sign In';
    adminBtn.classList.add('hidden');
    mobAcc.innerHTML = `<button id="mob-open-auth" class="w-full py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">Sign In / Sign Up</button>`;
  }

  document.getElementById('mob-open-adm')?.addEventListener('click', () => { closeDrawer('drawer-categories'); adminAlerts.unlockAudioAndPermissions(); openAdminPanel(); });
  document.getElementById('mob-open-prof')?.addEventListener('click', () => { closeDrawer('drawer-categories'); openProfileModal('profile'); });
  document.getElementById('mob-open-auth')?.addEventListener('click', () => { closeDrawer('drawer-categories'); openAuthModal('signin'); });
  document.getElementById('mob-signout')?.addEventListener('click', async () => { closeDrawer('drawer-categories'); await doLogout(); });

  const chatToggle = document.getElementById('btn-chat-toggle');
  if (chatToggle) chatToggle.style.display = isFeatureOn('chat') ? 'flex' : 'none';
  document.getElementById('chat-store-title').textContent = `${displayName} Support`;
  const cLogo = document.getElementById('chat-store-logo'); const cFb = document.getElementById('chat-store-logo-fb');
  if (s.logo_url) { cLogo.src = s.logo_url; cLogo.classList.remove('hidden'); cFb.classList.add('hidden'); }
  else { cLogo.classList.add('hidden'); cFb.classList.remove('hidden'); cFb.textContent = displayName.charAt(0).toUpperCase(); }
  document.getElementById('chat-identity-label').innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400 inline-block"></span> ${state.user ? state.user.name : state.visitorTag} • Online`;
}

function renderContactInfo(s) {
  const ci = s.contact_info || {};
  document.getElementById('contact-phone').textContent = ci.phone || '(021) 11-11-COZY';
  document.getElementById('contact-email').textContent = ci.email || 'support@cozycarry.pk';
  document.getElementById('contact-address').textContent = ci.address || 'Main Boulevard, Faisalabad';
}

function renderDesktopMegaNav() {
  const nav = document.getElementById('desktop-mega-nav');
  const cats = state.db.categories || [];
  const l1 = cats.filter(c => c.level === 1);
  if (!l1.length) { nav.innerHTML = ''; return; }
  nav.innerHTML = `
    <div class="max-w-7xl mx-auto px-6 flex items-center justify-center gap-6 h-11 text-xs font-bold uppercase tracking-wide">
      <button class="mega-cat-pick hover:text-[var(--primary)] transition ${!state.selectedCategoryId ? 'text-[var(--primary)]' : ''}" data-cat-id="">All</button>
      ${l1.map(c1 => {
        const l2 = cats.filter(c => c.level === 2 && c.parent_id === c1.id);
        const featProd = (state.db.products || []).find(p => p.cat_level1 === c1.id);
        return `
          <div class="nav-cat-item relative h-full flex items-center">
            <button class="mega-cat-pick hover:text-[var(--primary)] transition py-2 ${state.selectedCategoryId === c1.id ? 'text-[var(--primary)]' : ''}" data-cat-id="${c1.id}">${c1.name}</button>
            ${l2.length ? `
              <div class="mega-menu fixed left-0 right-0 top-[108px] mx-auto max-w-6xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-b-2xl p-6 z-50 grid grid-cols-4 gap-6 normal-case font-normal">
                <div class="col-span-3 grid grid-cols-3 gap-5">
                  ${l2.map(c2 => {
                    const l3 = cats.filter(c => c.level === 3 && c.parent_id === c2.id);
                    return `<div><button class="mega-cat-pick font-heading font-bold text-xs uppercase tracking-wider mb-2 hover:text-[var(--primary)] block" data-cat-id="${c2.id}">${c2.name}</button><ul class="space-y-1.5">${l3.map(c3 => `<li><button class="mega-cat-pick text-xs text-slate-600 dark:text-slate-300 hover:text-[var(--primary)] transition" data-cat-id="${c3.id}">${c3.name}</button></li>`).join('')}</ul></div>`;
                  }).join('')}
                </div>
                ${featProd ? `<div class="border-l border-slate-200 dark:border-slate-800 pl-5 flex flex-col items-center text-center"><div class="text-[11px] font-bold uppercase text-slate-400 mb-2">${featProd.name}</div><img src="${featProd.cover_image}" class="w-28 h-28 rounded-xl object-cover mb-2" /><div class="text-xs font-bold mb-2" style="color:var(--primary)">${formatPrice(featProd.sale_price, state.db.settings)}</div><button class="mega-prod-open text-xs font-bold underline" data-prod-id="${featProd.id}">SHOP NOW</button></div>` : ''}
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}
    </div>
  `;
  nav.querySelectorAll('.mega-cat-pick').forEach(b => b.addEventListener('click', () => { state.selectedCategoryId = b.dataset.catId || null; renderStorefront(); renderDesktopMegaNav(); if (window.lucide) window.lucide.createIcons(); document.getElementById('sec-catalog')?.scrollIntoView({ behavior: 'smooth' }); }));
  nav.querySelectorAll('.mega-prod-open').forEach(b => b.addEventListener('click', () => openProductModal(b.dataset.prodId)));
}

function renderStorefront() {
  const container = document.getElementById('storefront-sections');
  const s = state.db.settings;
  const order = Array.isArray(s.sections_order) ? s.sections_order : ['hero', 'categories', 'main_categories', 'weekly_offer', 'featured_products', 'catalog', 'affiliate_products', 'partners', 'sale_banner'];
  const defaultAnim = s.animation_style || 'anim-fade-up';
  const secAnims = s.section_animations || {};
  const animFor = (k) => secAnims[k] || defaultAnim;

  const builders = {
    hero: buildHeroSection,
    categories: buildCategoriesSection,
    main_categories: buildMainCategoriesSection,
    weekly_offer: (a) => (isFeatureOn('weekly_offer') ? buildWeeklyOfferSection(a) : ''),
    featured_products: buildFeaturedProductsSection,
    catalog: buildCatalogSection,
    affiliate_products: (a) => (isFeatureOn('affiliate') ? buildAffiliateSection(a) : ''),
    partners: buildPartnersSection,
    sale_banner: buildSaleBannerSection
  };

  const customSecs = s.custom_sections || [];
  container.innerHTML = order.map(key => {
    if (builders[key]) return builders[key](animFor(key));
    const cs = customSecs.find(x => x.id === key);
    if (cs) return buildCustomSection(cs, animFor(key));
    return '';
  }).join('');
  attachHeroEvents();
  attachStorefrontCardEvents();
  startWeeklyCountdown();
}

function buildHeroSection() {
  const slides = state.db.settings.hero_slides || [];
  if (!slides.length) return '';
  const active = slides[state.heroIndex % slides.length];
  const hs = state.db.settings.hero_settings || {};
  const anim = hs.animation || 'anim-fade-up';
  return `
    <section id="sec-hero" class="relative w-full overflow-hidden ${anim}">
      <div class="relative h-[320px] sm:h-[440px] lg:h-[500px] w-full flex items-center" style="background: var(--hero-gradient)">
        <img src="${active.image}" alt="${active.title}" class="hero-slide absolute inset-0 w-full h-full object-cover opacity-55" />
        <div class="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/45 to-transparent"></div>
        <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 w-full text-white">
          <span class="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3 bg-white/15 backdrop-blur-md border border-white/20">New Collection</span>
          <h1 class="font-heading text-3xl sm:text-5xl lg:text-6xl font-extrabold max-w-2xl leading-tight mb-3">${state.db.settings.copy_settings?.hero_heading || active.title}</h1>
          <p class="text-sm sm:text-lg text-slate-200 max-w-xl mb-6">${active.subtitle || ''}</p>
          <a href="#sec-catalog" class="inline-block px-6 py-3 rounded-xl font-semibold text-sm text-white shadow-lg transition hover:scale-105" style="background: var(--primary)">${active.cta || 'Shop Now'}</a>
        </div>
        ${slides.length > 1 ? `
          <button id="hero-prev" class="absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/40 text-white hover:bg-black/70"><i data-lucide="chevron-left" class="w-5 h-5"></i></button>
          <button id="hero-next" class="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/40 text-white hover:bg-black/70"><i data-lucide="chevron-right" class="w-5 h-5"></i></button>
        ` : ''}
      </div>
    </section>
  `;
}

function buildCategoriesSection(anim) {
  const cats = state.db.categories || [];
  const l3 = cats.filter(c => c.level === 3);
  const circleCats = l3.length ? l3 : cats;
  const copy = state.db.settings.copy_settings || {};
  return `
    <section id="sec-categories" class="max-w-7xl mx-auto px-3 sm:px-6 py-8 w-full ${anim}">
      <div class="flex items-end justify-between mb-5">
        <div class="mx-auto text-center">
          <h2 class="font-heading text-xl sm:text-2xl font-bold">${copy.categories_heading || 'Top Categories'}</h2>
          <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400">${copy.categories_subheading || 'Explore trending 3rd-level collections'}</p>
        </div>
        ${state.selectedCategoryId ? `<button id="btn-clear-cat" class="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800">Clear Filter</button>` : ''}
      </div>
      ${circleCats.length ? `
        <div class="relative flex items-center">
          <button id="cat-arrow-left" class="hidden sm:flex shrink-0 w-9 h-9 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow items-center justify-center mr-2 hover:scale-105 transition" style="color:var(--primary)"><i data-lucide="chevron-left" class="w-5 h-5"></i></button>
          <div id="cat-scroll-container" class="flex-1 overflow-x-auto scroll-smooth py-2 no-scrollbar">
            <div class="marquee-track gap-6 px-2">
              ${[...circleCats, ...circleCats].map(c => `
                <button class="cat-filter-btn shrink-0 flex flex-col items-center gap-2 group" data-cat-id="${c.id}">
                  <div class="cat-circle-ring ${state.selectedCategoryId === c.id ? 'ring-2 ring-amber-400' : ''}">
                    <div class="cat-circle-inner rounded-full overflow-hidden bg-white dark:bg-slate-800 flex items-center justify-center">
                      ${c.image_url ? `<img src="${c.image_url}" alt="${c.name}" class="w-full h-full object-cover" />` : `<span class="font-bold text-lg">${c.name.charAt(0)}</span>`}
                    </div>
                  </div>
                  <span class="text-xs sm:text-sm font-semibold text-center max-w-[100px] truncate group-hover:text-[var(--primary)]">${c.name}</span>
                </button>
              `).join('')}
            </div>
          </div>
          <button id="cat-arrow-right" class="hidden sm:flex shrink-0 w-9 h-9 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow items-center justify-center ml-2 hover:scale-105 transition" style="color:var(--primary)"><i data-lucide="chevron-right" class="w-5 h-5"></i></button>
        </div>
      ` : '<p class="text-sm text-slate-400 text-center">No categories yet.</p>'}
    </section>
  `;
}

function buildMainCategoriesSection(anim) {
  const cats = state.db.categories || [];
  const l1 = cats.filter(c => c.level === 1);
  if (!l1.length) return '';
  return `
    <section id="sec-main-categories" class="max-w-7xl mx-auto px-3 sm:px-6 pb-8 w-full ${anim}">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        ${l1.map(c1 => {
          const l2 = cats.filter(c => c.level === 2 && c.parent_id === c1.id);
          return `
            <div class="main-cat-card relative h-64 sm:h-72 rounded-2xl overflow-hidden shadow-md cursor-pointer group bg-slate-900">
              <img src="${c1.image_url || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=600&q=80'}" alt="${c1.name}" class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500" />
              <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent"></div>
              <div class="absolute bottom-4 left-5 z-10 text-white font-heading text-2xl sm:text-3xl font-extrabold uppercase tracking-wide">${c1.name}</div>
              <div class="subcat-drawer absolute inset-y-0 right-0 w-3/4 p-5 flex flex-col justify-center gap-2 z-20 text-right overflow-y-auto">
                ${l2.map(sub => `<button class="cat-filter-btn text-xs sm:text-sm font-semibold text-white/90 hover:text-amber-300 transition truncate" data-cat-id="${sub.id}">${sub.name}</button>`).join('')}
                <button class="cat-filter-btn text-xs font-bold text-amber-300 underline mt-1" data-cat-id="${c1.id}">View All</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

function buildWeeklyOfferSection(anim) {
  const wo = state.db.settings.weekly_offer || {};
  if (!wo.enabled) return '';
  const prods = (state.db.products || []).filter(p => p.is_weekly_offer);
  if (!prods.length) return '';
  return `
    <section id="sec-weekly-offer" class="max-w-7xl mx-auto px-3 sm:px-6 py-8 w-full ${anim}">
      <div class="text-center mb-6">
        <h2 class="font-heading text-2xl sm:text-3xl font-extrabold uppercase tracking-wide">${wo.title || 'WEEKLY OFFER'}</h2>
        <div class="text-xs font-bold text-slate-500 mt-2 mb-2">Valid Till</div>
        <div id="weekly-countdown" class="flex items-center justify-center gap-2 text-white font-bold text-xs sm:text-sm"></div>
        <div class="text-xs font-semibold text-slate-500 mt-2">${wo.subtitle || 'Or Till The Stock Last'}</div>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5">
        ${prods.map(p => renderProductCard(p)).join('')}
      </div>
    </section>
  `;
}

function startWeeklyCountdown() {
  if (countdownTimer) clearInterval(countdownTimer);
  const el = document.getElementById('weekly-countdown');
  if (!el) return;
  const target = new Date(state.db.settings.weekly_offer?.end_time || '2026-12-31T23:59:59').getTime();
  const tick = () => {
    const diff = Math.max(0, target - Date.now());
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    el.innerHTML = [
      `${d}d`, `${h}h`, `${m}m`, `${s}s`
    ].map(v => `<span class="w-10 h-10 rounded-full flex items-center justify-center shadow" style="background:var(--primary)">${v}</span>`).join('<span class="text-slate-500">:</span>');
  };
  tick();
  countdownTimer = setInterval(tick, 1000);
}

function renderProductCard(p) {
  const s = state.db.settings;
  const outOfStock = Number(p.quantity) <= 0;
  const discount = p.actual_price > p.sale_price ? Math.round(((p.actual_price - p.sale_price) / p.actual_price) * 100) : 0;
  const altImg = (p.images && p.images[1]) ? p.images[1] : p.cover_image;
  const wished = state.wishlist.includes(p.id);
  return `
    <article class="product-card rounded-2xl overflow-hidden flex flex-col justify-between cursor-pointer group" data-prod-id="${p.id}">
      <div class="relative aspect-square bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <img src="${p.cover_image || (p.images && p.images[0]) || ''}" alt="${p.name}" class="w-full h-full object-cover transition duration-500 group-hover:scale-105 ${outOfStock ? 'opacity-50 grayscale' : ''}" />
        ${altImg && !outOfStock ? `<img src="${altImg}" alt="${p.name}" class="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition duration-500" />` : ''}
        ${p.is_featured ? `<span class="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-slate-950">FEATURED</span>` : ''}
        ${discount > 0 && !outOfStock ? `<span class="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white">-${discount}%</span>` : ''}
        <div class="hover-actions absolute right-2 bottom-2 flex flex-col gap-1.5 z-10">
          <button class="btn-wish w-8 h-8 rounded-full bg-white text-slate-900 shadow flex items-center justify-center ${wished ? 'text-rose-600' : ''}" data-prod-id="${p.id}" title="Wishlist"><i data-lucide="heart" class="w-4 h-4"></i></button>
          <button class="btn-share-prod w-8 h-8 rounded-full bg-white text-slate-900 shadow flex items-center justify-center" data-prod-id="${p.id}" title="Copy Product Link"><i data-lucide="share-2" class="w-4 h-4"></i></button>
          <button class="btn-quick-view w-8 h-8 rounded-full bg-white text-slate-900 shadow flex items-center justify-center" data-prod-id="${p.id}" title="Quick View"><i data-lucide="eye" class="w-4 h-4"></i></button>
          ${!outOfStock ? `<button class="btn-add-cart w-8 h-8 rounded-full text-white shadow flex items-center justify-center" style="background:var(--primary)" data-prod-id="${p.id}" title="Add to Cart"><i data-lucide="shopping-bag" class="w-4 h-4"></i></button>` : ''}
        </div>
        ${outOfStock ? `<div class="absolute inset-0 bg-black/50 flex items-center justify-center"><span class="px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-bold uppercase">Out of Stock</span></div>` : ''}
      </div>
      <div class="p-3 sm:p-4 flex flex-col flex-1 justify-between gap-2">
        <div>
          <div class="flex items-center gap-1 text-amber-500 text-xs font-semibold mb-1">★ ${p.rating || '4.8'} <span class="text-slate-400 font-normal">(${p.sold_count || 0} sold)</span></div>
          <h3 class="font-heading font-bold text-xs sm:text-sm line-clamp-2">${p.name}</h3>
        </div>
        <div>
          <div class="flex items-baseline gap-2 flex-wrap">
            <span class="font-bold text-sm sm:text-base" style="color: var(--primary)">${formatPrice(p.sale_price || p.actual_price, s)}</span>
            ${p.actual_price > p.sale_price ? `<span class="text-xs line-through text-slate-400">${formatPrice(p.actual_price, s)}</span>` : ''}
          </div>
          <button class="btn-quick-buy mt-2.5 w-full py-1.5 rounded-xl text-white text-xs font-semibold transition ${outOfStock ? 'opacity-40 cursor-not-allowed' : ''}" style="background: var(--primary)" data-prod-id="${p.id}" ${outOfStock ? 'disabled' : ''}>
            ${outOfStock ? 'Unavailable' : (p.buy_now_link ? 'Buy Now (Partner)' : 'Buy Now')}
          </button>
        </div>
      </div>
    </article>
  `;
}

function buildFeaturedProductsSection(anim) {
  let feat = (state.db.products || []).filter(p => p.is_featured);
  const order = state.db.settings.featured_order || [];
  if (order.length) {
    feat = [...feat].sort((a, b) => {
      const ia = order.indexOf(a.id); const ib = order.indexOf(b.id);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
  }
  if (!feat.length) return '';
  return `
    <section id="sec-featured" class="max-w-7xl mx-auto px-3 sm:px-6 py-6 w-full ${anim}">
      <h2 class="font-heading text-xl sm:text-2xl font-extrabold mb-5">⭐ Featured Products</h2>
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">${feat.map(renderProductCard).join('')}</div>
    </section>
  `;
}

function buildCatalogSection(anim) {
  const copy = state.db.settings.copy_settings || {};
  let prods = state.db.products || [];
  if (state.selectedCategoryId) {
    prods = prods.filter(p => p.cat_level1 === state.selectedCategoryId || p.cat_level2 === state.selectedCategoryId || p.cat_level3 === state.selectedCategoryId);
  }
  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    prods = prods.filter(p => p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q));
  }
  return `
    <section id="sec-catalog" class="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-10 w-full ${anim}">
      <div class="flex flex-wrap items-end justify-between gap-2 mb-6">
        <div>
          <h2 class="font-heading text-xl sm:text-3xl font-extrabold">${copy.catalog_heading || 'All Products'}</h2>
          <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400">${copy.catalog_subheading || 'Handpicked quality products'}</p>
        </div>
        <span class="text-xs font-semibold text-slate-500">${prods.length} Products</span>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
        ${prods.map(renderProductCard).join('') || `<div class="col-span-full py-12 text-center text-slate-400">No products found.</div>`}
      </div>
    </section>
  `;
}

function buildAffiliateSection(anim) {
  const aff = (state.db.products || []).filter(p => p.buy_now_link && p.buy_now_link.trim());
  if (!aff.length) return '';
  return `
    <section id="sec-affiliate" class="max-w-7xl mx-auto px-3 sm:px-6 py-6 w-full ${anim}">
      <h2 class="font-heading text-xl sm:text-2xl font-extrabold mb-5">🔗 Affiliate & Partner Products</h2>
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">${aff.map(renderProductCard).join('')}</div>
    </section>
  `;
}

function buildPartnersSection(anim) {
  const deals = state.db.settings.partner_deals || [];
  if (!deals.length) return '';
  return `
    <section id="sec-partners" class="max-w-7xl mx-auto px-3 sm:px-6 py-8 w-full ${anim}">
      <h2 class="font-heading text-xl sm:text-2xl font-bold mb-5">${state.db.settings.copy_settings?.partners_heading || 'Our Partner Deals'}</h2>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">${deals.map(d => `<a href="${d.link || '#sec-catalog'}" class="group relative rounded-2xl overflow-hidden h-44 flex items-end p-5 text-white shadow-md"><img src="${d.image}" alt="${d.name}" class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500" /><div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"></div><div class="relative z-10"><div class="text-xs font-semibold uppercase tracking-wider text-amber-300">${d.name}</div><div class="font-heading text-lg font-bold">${d.offer}</div></div></a>`).join('')}</div>
    </section>
  `;
}

function buildSaleBannerSection(anim) {
  const list = state.db.settings.sale_banners || (state.db.settings.sale_banner?.title ? [state.db.settings.sale_banner] : []);
  if (!list.length) return '';
  return `
    <section id="sec-sale-banner" class="max-w-7xl mx-auto px-3 sm:px-6 py-6 w-full space-y-5 ${anim}">
      ${list.map(b => `
        <div class="relative rounded-3xl overflow-hidden p-6 sm:p-12 text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6" style="background: var(--hero-gradient)">
          ${b.image ? `<img src="${b.image}" alt="${b.title}" class="absolute inset-0 w-full h-full object-cover opacity-30" />` : ''}
          <div class="relative z-10 max-w-xl"><span class="inline-block px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold mb-3">${b.badge || 'SALE'}</span><h2 class="font-heading text-2xl sm:text-4xl font-extrabold mb-2">${b.title}</h2><p class="text-sm sm:text-base text-slate-200">${b.subtitle || ''}</p></div>
          <a href="${b.link || '#sec-catalog'}" class="relative z-10 px-6 py-3 rounded-xl bg-white text-slate-900 font-bold text-sm shadow-lg hover:scale-105 transition shrink-0">${b.cta || 'Shop Sale'}</a>
        </div>
      `).join('')}
    </section>
  `;
}

function buildCustomSection(cs, anim) {
  return `
    <section id="sec-${cs.id}" class="max-w-7xl mx-auto px-3 sm:px-6 py-6 w-full ${anim}">
      <div class="relative rounded-3xl overflow-hidden p-6 sm:p-10 text-white shadow-lg flex flex-col sm:flex-row items-center justify-between gap-6" style="background:${cs.bg_color || 'var(--hero-gradient)'}">
        ${cs.image ? `<img src="${cs.image}" class="absolute inset-0 w-full h-full object-cover opacity-30" />` : ''}
        <div class="relative z-10 max-w-xl">
          ${cs.badge ? `<span class="inline-block px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold mb-2">${cs.badge}</span>` : ''}
          <h2 class="font-heading text-2xl sm:text-3xl font-extrabold mb-2">${cs.title}</h2>
          <p class="text-sm text-white/90">${cs.subtitle || ''}</p>
        </div>
        ${cs.cta_text ? `<a href="${cs.cta_link || '#sec-catalog'}" class="relative z-10 px-6 py-3 rounded-xl bg-white text-slate-900 font-bold text-sm shadow hover:scale-105 transition shrink-0">${cs.cta_text}</a>` : ''}
      </div>
    </section>
  `;
}

function attachHeroEvents() {
  const slides = state.db.settings.hero_slides || [];
  const intervalMs = Math.max(2000, Number(state.db.settings.hero_settings?.interval_sec || 5) * 1000);
  if (heroTimer) clearInterval(heroTimer);
  if (slides.length > 1) {
    heroTimer = setInterval(() => {
      state.heroIndex = (state.heroIndex + 1) % slides.length;
      const heroEl = document.getElementById('sec-hero');
      if (heroEl) { heroEl.outerHTML = buildHeroSection(); attachHeroEvents(); if (window.lucide) window.lucide.createIcons(); }
    }, intervalMs);
  }
  document.getElementById('hero-prev')?.addEventListener('click', () => { state.heroIndex = (state.heroIndex - 1 + slides.length) % slides.length; renderStorefront(); if (window.lucide) window.lucide.createIcons(); });
  document.getElementById('hero-next')?.addEventListener('click', () => { state.heroIndex = (state.heroIndex + 1) % slides.length; renderStorefront(); if (window.lucide) window.lucide.createIcons(); });
}

function attachStorefrontCardEvents() {
  document.getElementById('cat-arrow-left')?.addEventListener('click', () => { document.getElementById('cat-scroll-container')?.scrollBy({ left: -260, behavior: 'smooth' }); });
  document.getElementById('cat-arrow-right')?.addEventListener('click', () => { document.getElementById('cat-scroll-container')?.scrollBy({ left: 260, behavior: 'smooth' }); });
  document.querySelectorAll('.cat-filter-btn').forEach(btn => btn.addEventListener('click', () => { state.selectedCategoryId = state.selectedCategoryId === btn.dataset.catId ? null : btn.dataset.catId; renderStorefront(); if (window.lucide) window.lucide.createIcons(); document.getElementById('sec-catalog')?.scrollIntoView({ behavior: 'smooth' }); }));
  document.getElementById('btn-clear-cat')?.addEventListener('click', () => { state.selectedCategoryId = null; renderStorefront(); if (window.lucide) window.lucide.createIcons(); });
  document.querySelectorAll('.product-card').forEach(card => card.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    openProductModal(card.dataset.prodId);
  }));
  document.querySelectorAll('.btn-quick-view').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); openProductModal(b.dataset.prodId); }));
  document.querySelectorAll('.btn-quick-buy').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); handleBuyNow(b.dataset.prodId); }));
  document.querySelectorAll('.btn-add-cart').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); addToCart(b.dataset.prodId); }));
  document.querySelectorAll('.btn-wish').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); toggleWishlist(b.dataset.prodId); }));
  document.querySelectorAll('.btn-share-prod').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); shareProductLink(b.dataset.prodId); }));
}

export function shareProductLink(prodId) {
  const url = `${window.location.origin}/?product=${prodId}`;
  navigator.clipboard?.writeText(url).catch(() => {});
  showToast('Product link copied! Anyone opening it goes directly to this product.', 'success');
}

function toggleWishlist(prodId) {
  const idx = state.wishlist.indexOf(prodId);
  if (idx >= 0) { state.wishlist.splice(idx, 1); showToast('Removed from Wishlist'); }
  else { state.wishlist.push(prodId); showToast('Added to Wishlist!', 'success'); }
  localStorage.setItem('ls_wishlist', JSON.stringify(state.wishlist));
  renderWishlistBadge();
  renderStorefront();
  if (window.lucide) window.lucide.createIcons();
}

function renderWishlistBadge() {
  const badge = document.getElementById('wish-badge');
  if (!badge) return;
  if (state.wishlist.length > 0) { badge.textContent = state.wishlist.length; badge.classList.remove('hidden'); }
  else badge.classList.add('hidden');
}

function renderHamburgerTree() {
  const cats = state.db.categories || [];
  const l1 = cats.filter(c => c.level === 1);
  const tree = document.getElementById('hamburger-cat-tree');
  if (!l1.length) { tree.innerHTML = '<p class="text-sm text-slate-400 p-2">No categories available.</p>'; return; }
  tree.innerHTML = l1.map(c1 => {
    const l2 = cats.filter(c => c.level === 2 && c.parent_id === c1.id);
    return `
      <div class="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <button class="w-full px-3 py-2.5 flex items-center justify-between font-semibold text-sm bg-slate-50 dark:bg-slate-800/60" data-pick-cat="${c1.id}"><span>${c1.name}</span><span class="text-[10px] text-slate-400">${l2.length} sub</span></button>
        ${l2.length ? `<div class="pl-3 pr-2 py-2 space-y-1.5">${l2.map(c2 => {
          const l3 = cats.filter(c => c.level === 3 && c.parent_id === c2.id);
          return `<div><button class="w-full text-left text-xs font-semibold py-1 px-2 rounded-lg" data-pick-cat="${c2.id}">▸ ${c2.name}</button>${l3.length ? `<div class="pl-4 flex flex-wrap gap-1 mt-1">${l3.map(c3 => `<button class="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800" data-pick-cat="${c3.id}">${c3.name}</button>`).join('')}</div>` : ''}</div>`;
        }).join('')}</div>` : ''}
      </div>
    `;
  }).join('');
  tree.querySelectorAll('[data-pick-cat]').forEach(el => el.addEventListener('click', () => {
    state.selectedCategoryId = el.dataset.pickCat; closeDrawer('drawer-categories'); renderStorefront(); if (window.lucide) window.lucide.createIcons();
  }));
}

function openProductModal(prodId) {
  const p = state.db.products.find(x => x.id === prodId);
  if (!p) return;
  const s = state.db.settings; const outOfStock = Number(p.quantity) <= 0;
  const allImgs = [...new Set([p.cover_image, ...(p.images || [])].filter(Boolean))].slice(0, 5);
  const thumbs = allImgs.slice(0, 4);
  const reviews = (state.db.reviews || []).filter(r => r.product_id === p.id);

  const body = document.getElementById('product-modal-body');
  body.innerHTML = `
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <div class="aspect-square rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border"><img id="modal-main-img" src="${allImgs[0] || ''}" alt="${p.name}" class="w-full h-full object-cover" /></div>
        <div class="grid grid-cols-4 gap-2 mt-3">${thumbs.map((img, i) => `<button class="modal-thumb aspect-square rounded-xl overflow-hidden border-2 ${i === 0 ? 'border-[var(--primary)]' : 'border-transparent'} bg-slate-100" data-src="${img}"><img src="${img}" class="w-full h-full object-cover" /></button>`).join('')}</div>
      </div>
      <div class="flex flex-col justify-between space-y-4">
        <div>
          <div class="flex items-center justify-between gap-2 mb-2">
            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${outOfStock ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}">${outOfStock ? 'Out of Stock' : `In Stock (${p.quantity} left)`}</span>
            <button id="modal-share-btn" class="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">🔗 Share Link</button>
          </div>
          <h2 class="font-heading text-2xl font-extrabold mb-2">${p.name}</h2>
          <div class="flex items-baseline gap-3 mb-4"><span class="text-2xl font-extrabold" style="color: var(--primary)">${formatPrice(p.sale_price || p.actual_price, s)}</span>${p.actual_price > p.sale_price ? `<span class="text-base line-through text-slate-400">${formatPrice(p.actual_price, s)}</span>` : ''}</div>
          <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">${p.description || ''}</p>
        </div>
        <div class="flex gap-3">
          <button id="modal-buy-now" class="flex-1 py-3 rounded-xl text-white font-bold text-sm shadow ${outOfStock ? 'opacity-40 cursor-not-allowed' : ''}" style="background: var(--primary)" ${outOfStock ? 'disabled' : ''}>${p.buy_now_link ? 'Buy Now (Link)' : 'Buy Now'}</button>
          <button id="modal-add-cart" class="px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold text-sm ${outOfStock ? 'opacity-40 cursor-not-allowed' : ''}" ${outOfStock ? 'disabled' : ''}>Add to Cart</button>
        </div>
      </div>
    </div>
    ${isFeatureOn('reviews') ? `
      <div class="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
        <h3 class="font-heading font-bold text-lg mb-4">Customer Reviews (${reviews.length})</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="space-y-3 max-h-60 overflow-y-auto pr-1">${reviews.map(r => `<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border"><div class="flex justify-between text-xs mb-1"><span class="font-bold">${r.reviewer_name}</span><span class="text-amber-500">${'★'.repeat(r.rating)}</span></div><p class="text-xs text-slate-600 dark:text-slate-300">${r.message}</p>${r.image_url ? `<img src="${r.image_url}" class="mt-2 w-16 h-16 rounded-lg object-cover border" />` : ''}</div>`).join('') || '<p class="text-xs text-slate-400">No reviews yet.</p>'}</div>
          <form id="form-add-review" class="space-y-2.5 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl">
            <div class="text-xs font-bold uppercase text-slate-500">Write a Review</div>
            <input id="rev-name" required type="text" placeholder="Your Name" value="${state.user?.name || ''}" class="w-full px-3 py-2 rounded-lg border bg-transparent text-xs" />
            <select id="rev-rating" class="w-full px-3 py-2 rounded-lg border bg-white dark:bg-slate-900 text-xs"><option value="5">★★★★★ (5 Stars)</option><option value="4">★★★★ (4 Stars)</option><option value="3">★★★ (3 Stars)</option><option value="2">★★ (2 Stars)</option><option value="1">★ (1 Star)</option></select>
            <textarea id="rev-msg" required rows="2" placeholder="Share your experience..." class="w-full px-3 py-2 rounded-lg border bg-transparent text-xs"></textarea>
            <button type="submit" class="px-4 py-2 rounded-lg text-white text-xs font-semibold" style="background: var(--primary)">Submit Review</button>
          </form>
        </div>
      </div>
    ` : ''}
  `;
  body.querySelectorAll('.modal-thumb').forEach(btn => btn.addEventListener('click', () => { document.getElementById('modal-main-img').src = btn.dataset.src; body.querySelectorAll('.modal-thumb').forEach(b => b.classList.remove('border-[var(--primary)]')); btn.classList.add('border-[var(--primary)]'); }));
  document.getElementById('modal-share-btn').addEventListener('click', () => shareProductLink(p.id));
  document.getElementById('modal-buy-now').addEventListener('click', () => { closeDrawer('modal-product'); handleBuyNow(p.id); });
  document.getElementById('modal-add-cart').addEventListener('click', () => addToCart(p.id));
  document.getElementById('form-add-review')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await dbClient.saveReview({ product_id: p.id, reviewer_name: document.getElementById('rev-name').value.trim(), rating: document.getElementById('rev-rating').value, message: document.getElementById('rev-msg').value.trim(), is_admin_review: false });
    showToast('Review added!', 'success'); await reloadApp(); openProductModal(p.id);
  });
  document.getElementById('modal-product').classList.remove('hidden');
}

function handleBuyNow(prodId) {
  const p = state.db.products.find(x => x.id === prodId);
  if (!p || Number(p.quantity) <= 0) return;
  if (p.buy_now_link && p.buy_now_link.trim()) { window.open(p.buy_now_link.trim(), '_blank', 'noopener'); return; }
  state.checkoutMode = 'buynow'; state.buyNowProduct = p; openCheckoutModal();
}

function addToCart(prodId) {
  const p = state.db.products.find(x => x.id === prodId);
  if (!p || Number(p.quantity) <= 0) return;
  const existing = state.cart.find(c => c.product_id === p.id);
  if (existing) existing.qty += 1;
  else state.cart.push({ product_id: p.id, name: p.name, price: Number(p.sale_price || p.actual_price), image: p.cover_image, qty: 1 });
  localStorage.setItem('ls_cart', JSON.stringify(state.cart)); renderCart(); showToast(`Added "${p.name}" to cart`, 'success');
}

function renderCart() {
  const s = state.db.settings;
  const totalQty = state.cart.reduce((sum, i) => sum + i.qty, 0);
  const badge = document.getElementById('cart-badge');
  if (totalQty > 0) { badge.textContent = totalQty; badge.classList.remove('hidden'); } else badge.classList.add('hidden');
  const list = document.getElementById('cart-items-list');
  const totalAmount = state.cart.reduce((sum, i) => sum + (i.price * i.qty), 0);
  document.getElementById('cart-total-amount').textContent = formatPrice(totalAmount, s);
  if (!state.cart.length) { list.innerHTML = '<p class="text-sm text-slate-400 text-center py-8">Your cart is empty.</p>'; return; }
  list.innerHTML = state.cart.map((item, idx) => `<div class="flex items-center gap-3 p-2.5 rounded-xl border"><img src="${item.image}" class="w-14 h-14 rounded-lg object-cover bg-slate-100" /><div class="flex-1 min-w-0"><div class="text-xs font-bold truncate">${item.name}</div><div class="text-xs font-semibold" style="color:var(--primary)">${formatPrice(item.price, s)}</div><div class="flex items-center gap-2 mt-1"><button class="cart-dec w-6 h-6 rounded bg-slate-100 dark:bg-slate-800 text-xs font-bold" data-idx="${idx}">-</button><span class="text-xs font-bold">${item.qty}</span><button class="cart-inc w-6 h-6 rounded bg-slate-100 dark:bg-slate-800 text-xs font-bold" data-idx="${idx}">+</button></div></div><button class="cart-del text-rose-500 p-1" data-idx="${idx}"><i data-lucide="trash-2" class="w-4 h-4"></i></button></div>`).join('');
  list.querySelectorAll('.cart-inc').forEach(b => b.addEventListener('click', () => { state.cart[b.dataset.idx].qty++; saveCartAndRender(); }));
  list.querySelectorAll('.cart-dec').forEach(b => b.addEventListener('click', () => { const i = b.dataset.idx; if (state.cart[i].qty > 1) state.cart[i].qty--; else state.cart.splice(i, 1); saveCartAndRender(); }));
  list.querySelectorAll('.cart-del').forEach(b => b.addEventListener('click', () => { state.cart.splice(b.dataset.idx, 1); saveCartAndRender(); }));
  if (window.lucide) window.lucide.createIcons();
}
function saveCartAndRender() { localStorage.setItem('ls_cart', JSON.stringify(state.cart)); renderCart(); }

function openCheckoutModal() {
  const s = state.db.settings;
  const items = state.checkoutMode === 'buynow' && state.buyNowProduct ? [{ product_id: state.buyNowProduct.id, name: state.buyNowProduct.name, price: Number(state.buyNowProduct.sale_price || state.buyNowProduct.actual_price), qty: 1 }] : state.cart;
  if (!items.length) { showToast('Cart is empty', 'error'); return; }
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  document.getElementById('checkout-summary').innerHTML = `<div class="font-bold mb-1">Order Summary (${items.length})</div>${items.map(i => `<div class="flex justify-between text-xs py-0.5"><span>${i.name} × ${i.qty}</span><span>${formatPrice(i.price * i.qty, s)}</span></div>`).join('')}<div class="border-t mt-2 pt-2 flex justify-between font-bold"><span>Total</span><span>${formatPrice(total, s)}</span></div>`;
  if (state.user) { document.getElementById('co-name').value = state.user.name || ''; document.getElementById('co-phone1').value = state.user.phone || ''; document.getElementById('co-address').value = state.user.address || ''; }
  document.getElementById('modal-checkout').classList.remove('hidden');
}

async function submitOrder(via) {
  const form = document.getElementById('form-checkout'); if (!form.reportValidity()) return;
  const s = state.db.settings;
  const items = state.checkoutMode === 'buynow' && state.buyNowProduct ? [{ product_id: state.buyNowProduct.id, name: state.buyNowProduct.name, price: Number(state.buyNowProduct.sale_price || state.buyNowProduct.actual_price), qty: 1 }] : [...state.cart];
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const payload = { customer_id: state.user?.id || null, visitor_tag: state.user ? '' : state.visitorTag, customer_name: document.getElementById('co-name').value.trim(), customer_email: state.user?.email || '', address: document.getElementById('co-address').value.trim(), phone1: document.getElementById('co-phone1').value.trim(), phone2: document.getElementById('co-phone2').value.trim(), note: document.getElementById('co-note').value.trim(), items, total_amount: total, currency: s.currency, order_via: via };
  const created = await dbClient.createOrder(payload);
  if (state.checkoutMode === 'cart') { state.cart = []; saveCartAndRender(); }
  closeDrawer('modal-checkout'); closeDrawer('drawer-cart');
  if (via === 'whatsapp') {
    const itemsText = items.map(i => `• ${i.name} x${i.qty} (${formatPrice(i.price * i.qty, s)})`).join('\n');
    const msg = (s.whatsapp_template || '').replace('{{order_id}}', created.id).replace('{{items}}', itemsText).replace('{{total}}', formatPrice(total, s)).replace('{{name}}', payload.customer_name).replace('{{address}}', payload.address).replace('{{phone}}', payload.phone1).replace('{{phone2}}', payload.phone2 || 'N/A').replace('{{note}}', payload.note || 'None');
    window.open(`https://wa.me/${(s.whatsapp_number || '').replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  }
  showToast(`Order ${created.id} submitted!`, 'success'); await reloadApp();
}

function renderNotifications() {
  const targetId = state.user?.id || state.visitorTag;
  const list = (state.db.notifications || []).filter(n => n.target_id === targetId);
  const unread = list.filter(n => !n.is_read).length;
  const badge = document.getElementById('notif-badge');
  if (unread > 0) { badge.textContent = unread; badge.classList.remove('hidden'); } else badge.classList.add('hidden');
  document.getElementById('notifications-list').innerHTML = list.map(n => `<div class="p-3 rounded-xl border ${n.is_read ? 'opacity-75' : 'border-[var(--primary)] bg-emerald-50/40 dark:bg-emerald-950/20'}"><div class="font-bold text-xs mb-1">${n.title}</div><p class="text-xs text-slate-600 dark:text-slate-300">${n.message}</p><div class="text-[10px] text-slate-400 mt-1">${new Date(n.created_at).toLocaleString()}</div></div>`).join('') || '<p class="text-sm text-slate-400 text-center py-8">No notifications yet.</p>';
}

function renderChatMessages() {
  const sessionId = state.user?.id || state.visitorTag;
  const msgs = (state.db.chat_messages || []).filter(m => m.session_id === sessionId);
  const box = document.getElementById('chat-messages-box');
  const sName = state.assignedStore ? state.assignedStore.store_name : (state.db.settings.store_name || 'our store');
  const welcomeHtml = `<div class="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs shadow-sm"><div class="font-bold mb-1">👋 Welcome to ${sName}!</div><p class="text-slate-500 dark:text-slate-300">Tap a quick question below or send us a message/photo.</p></div>`;
  box.innerHTML = welcomeHtml + msgs.map(m => {
    const isMe = m.sender_role !== 'admin';
    return `<div class="flex flex-col ${isMe ? 'items-end' : 'items-start'}"><span class="text-[10px] text-slate-400 mb-0.5">${m.sender_name}</span><div class="max-w-[82%] px-3 py-2 rounded-2xl text-xs ${isMe ? 'text-white' : 'bg-white dark:bg-slate-800 border'}" style="${isMe ? 'background:var(--primary)' : ''}">${m.image_url ? `<img src="${m.image_url}" class="w-40 rounded-lg mb-1.5 object-cover" />` : ''}${m.message ? `<p>${m.message}</p>` : ''}</div></div>`;
  }).join('');
  box.scrollTop = box.scrollHeight;
}

function openAuthModal(mode = 'signin') {
  const container = document.getElementById('auth-form-container');
  const tabIn = document.getElementById('tab-signin'); const tabUp = document.getElementById('tab-signup');
  if (mode === 'signin') {
    tabIn.className = 'flex-1 py-2 rounded-lg text-sm font-semibold bg-white dark:bg-slate-700 shadow-sm';
    tabUp.className = 'flex-1 py-2 rounded-lg text-sm font-semibold text-slate-500';
    container.innerHTML = `
      <form id="form-signin" class="space-y-3">
        <div><label class="text-xs font-semibold text-slate-500">Email</label><input id="auth-in-email" required type="email" class="w-full mt-1 px-3 py-2 rounded-xl border bg-transparent text-sm" /></div>
        <div><label class="text-xs font-semibold text-slate-500">Password</label><div class="relative mt-1"><input id="auth-in-pass" required type="password" class="w-full px-3 py-2 pr-10 rounded-xl border bg-transparent text-sm" /><button type="button" class="pw-eye-btn absolute right-3 top-1/2 -translate-y-1/2 text-sm" data-target="auth-in-pass">👁</button></div></div>
        <button type="submit" class="w-full py-2.5 rounded-xl text-white font-semibold text-sm" style="background: var(--primary)">Sign In</button>
      </form>
    `;
    wirePasswordEyes(container);
    document.getElementById('form-signin').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('auth-in-email').value.trim().toLowerCase();
      const pass = document.getElementById('auth-in-pass').value;
      const s = state.db.settings;
      const isStoreOwner = state.assignedStore && email === state.assignedStore.owner_email.toLowerCase() && pass === state.assignedStore.owner_password;
      if ((email === s.admin_email.toLowerCase() && pass === s.admin_password) || isStoreOwner) {
        state.isAdmin = true; state.user = null;
        localStorage.setItem(`ls_is_admin_${getStoreSlug()}`, 'true'); localStorage.removeItem(`ls_current_user_${getStoreSlug()}`);
        closeDrawer('modal-auth');
        adminAlerts.unlockAudioAndPermissions();
        adminAlerts.speakAction('Admin access granted');
        showToast('Admin access granted!', 'success');
        await reloadApp();
        return;
      }
      const cust = state.db.customers.find(c => c.email.toLowerCase() === email && c.password_hash === pass);
      if (!cust) { showToast('Invalid email or password', 'error'); return; }
      cust.last_login = new Date().toISOString();
      await dbClient.saveCustomer(cust);
      state.user = cust; state.isAdmin = false;
      localStorage.setItem(`ls_current_user_${getStoreSlug()}`, JSON.stringify(cust)); localStorage.setItem(`ls_is_admin_${getStoreSlug()}`, 'false');
      closeDrawer('modal-auth'); showToast(`Welcome, ${cust.name}!`, 'success'); await reloadApp();
    });
  } else {
    tabUp.className = 'flex-1 py-2 rounded-lg text-sm font-semibold bg-white dark:bg-slate-700 shadow-sm';
    tabIn.className = 'flex-1 py-2 rounded-lg text-sm font-semibold text-slate-500';
    container.innerHTML = `
      <form id="form-signup" class="space-y-3">
        <div><label class="text-xs font-semibold text-slate-500">Full Name</label><input id="auth-up-name" required type="text" class="w-full mt-1 px-3 py-2 rounded-xl border bg-transparent text-sm" /></div>
        <div><label class="text-xs font-semibold text-slate-500">Email</label><input id="auth-up-email" required type="email" class="w-full mt-1 px-3 py-2 rounded-xl border bg-transparent text-sm" /></div>
        <div><label class="text-xs font-semibold text-slate-500">Password</label><div class="relative mt-1"><input id="auth-up-pass" required type="password" minlength="4" class="w-full px-3 py-2 pr-10 rounded-xl border bg-transparent text-sm" /><button type="button" class="pw-eye-btn absolute right-3 top-1/2 -translate-y-1/2 text-sm" data-target="auth-up-pass">👁</button></div></div>
        <button type="submit" class="w-full py-2.5 rounded-xl text-white font-semibold text-sm" style="background: var(--primary)">Create Account</button>
      </form>
    `;
    wirePasswordEyes(container);
    document.getElementById('form-signup').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('auth-up-email').value.trim().toLowerCase();
      if (state.db.customers.some(c => c.email.toLowerCase() === email)) { showToast('Email already registered', 'error'); return; }
      const created = await dbClient.saveCustomer({ name: document.getElementById('auth-up-name').value.trim(), email, password_hash: document.getElementById('auth-up-pass').value });
      state.user = created; state.isAdmin = false;
      localStorage.setItem(`ls_current_user_${getStoreSlug()}`, JSON.stringify(created)); localStorage.setItem(`ls_is_admin_${getStoreSlug()}`, 'false');
      closeDrawer('modal-auth'); showToast('Account created!', 'success'); await reloadApp();
    });
  }
  document.getElementById('modal-auth').classList.remove('hidden');
}

function openProfileModal(tab = 'profile') {
  const s = state.db.settings;
  const logoutBtn = document.getElementById('btn-logout');
  if (state.user) logoutBtn.classList.remove('hidden'); else logoutBtn.classList.add('hidden');
  const myOrders = state.user ? (state.db.orders || []).filter(o => o.customer_id === state.user.id || o.customer_email === state.user.email) : [];
  const totalSpend = myOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const wishedProds = (state.db.products || []).filter(p => state.wishlist.includes(p.id));

  document.getElementById('profile-content').innerHTML = `
    <div class="flex flex-wrap gap-2 border-b pb-3">
      <button class="dash-tab px-3 py-1.5 rounded-lg text-xs font-bold ${tab === 'profile' ? 'text-white' : 'bg-slate-100 dark:bg-slate-800'}" style="${tab === 'profile' ? 'background:var(--primary)' : ''}" data-dtab="profile">Profile & Orders</button>
      <button class="dash-tab px-3 py-1.5 rounded-lg text-xs font-bold ${tab === 'track' ? 'text-white' : 'bg-slate-100 dark:bg-slate-800'}" style="${tab === 'track' ? 'background:var(--primary)' : ''}" data-dtab="track">Track Order</button>
      <button class="dash-tab px-3 py-1.5 rounded-lg text-xs font-bold ${tab === 'wishlist' ? 'text-white' : 'bg-slate-100 dark:bg-slate-800'}" style="${tab === 'wishlist' ? 'background:var(--primary)' : ''}" data-dtab="wishlist">Wishlist (${wishedProds.length})</button>
      ${state.user ? `<button class="dash-tab px-3 py-1.5 rounded-lg text-xs font-bold ${tab === 'password' ? 'text-white' : 'bg-slate-100 dark:bg-slate-800'}" style="${tab === 'password' ? 'background:var(--primary)' : ''}" data-dtab="password">Change Password</button>` : ''}
    </div>
    <div id="dash-body"></div>
  `;
  const body = document.getElementById('dash-body');
  if (tab === 'track') {
    body.innerHTML = `
      <div class="flex gap-2 mb-4"><input id="trk-id" placeholder="Enter Order ID (e.g. ORD-884210)" class="flex-1 px-3 py-2 rounded-xl border bg-transparent text-sm" /><button id="trk-btn" class="px-4 py-2 rounded-xl text-white text-sm font-bold" style="background:var(--primary)">Track</button></div>
      <div id="trk-res" class="text-sm"></div>
    `;
    document.getElementById('trk-btn').addEventListener('click', () => {
      const id = document.getElementById('trk-id').value.trim().toUpperCase();
      const ord = (state.db.orders || []).find(o => o.id.toUpperCase() === id);
      document.getElementById('trk-res').innerHTML = ord ? `<div class="p-4 rounded-xl border bg-slate-50 dark:bg-slate-800"><b>${ord.id}</b> — Status: <span class="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-xs font-bold">${ord.status}</span><div class="text-xs text-slate-500 mt-1">Total: ${formatPrice(ord.total_amount, s)} • ${new Date(ord.created_at).toLocaleString()}</div></div>` : '<p class="text-rose-500 text-xs">Order not found.</p>';
    });
  } else if (tab === 'wishlist') {
    body.innerHTML = wishedProds.length ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${wishedProds.map(p => `<div class="p-3 rounded-xl border flex items-center gap-3"><img src="${p.cover_image}" class="w-14 h-14 rounded-lg object-cover" /><div class="flex-1 min-w-0"><div class="font-bold text-xs truncate">${p.name}</div><div class="text-xs font-bold" style="color:var(--primary)">${formatPrice(p.sale_price, s)}</div></div><button class="wish-open px-3 py-1.5 rounded-lg text-white text-xs font-bold" style="background:var(--primary)" data-id="${p.id}">View</button></div>`).join('')}</div>` : '<p class="text-sm text-slate-400">Your wishlist is empty.</p>';
    body.querySelectorAll('.wish-open').forEach(b => b.addEventListener('click', () => { closeDrawer('modal-profile'); openProductModal(b.dataset.id); }));
  } else if (tab === 'password' && state.user) {
    body.innerHTML = `
      <form id="form-cust-pw" class="space-y-3 max-w-sm">
        <div class="relative"><input id="cust-new-pw" type="password" required minlength="4" placeholder="New Password" class="w-full px-3 py-2 pr-10 rounded-xl border bg-transparent text-sm" /><button type="button" class="pw-eye-btn absolute right-3 top-1/2 -translate-y-1/2 text-sm" data-target="cust-new-pw">👁</button></div>
        <button type="submit" class="px-5 py-2 rounded-xl text-white font-bold text-sm" style="background:var(--primary)">Update Password</button>
      </form>
    `;
    wirePasswordEyes(body);
    document.getElementById('form-cust-pw').addEventListener('submit', async (e) => {
      e.preventDefault();
      state.user.password_hash = document.getElementById('cust-new-pw').value;
      await dbClient.saveCustomer(state.user);
      localStorage.setItem('ls_current_user', JSON.stringify(state.user));
      showToast('Password updated!', 'success');
    });
  } else {
    body.innerHTML = state.user ? `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800"><div class="text-xs text-slate-500">Customer</div><div class="font-bold">${state.user.name}</div><div class="text-xs text-slate-400">${state.user.email}</div></div>
        <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800"><div class="text-xs text-slate-500">Total Spend</div><div class="font-extrabold text-xl" style="color:var(--primary)">${formatPrice(totalSpend, s)}</div></div>
        <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800"><div class="text-xs text-slate-500">Orders</div><div class="font-extrabold text-xl">${myOrders.length}</div></div>
      </div>
      <div class="space-y-2 max-h-60 overflow-y-auto">${myOrders.map(o => `<div class="p-3 rounded-xl border flex justify-between gap-2 text-xs"><div><b>${o.id}</b> • ${new Date(o.created_at).toLocaleDateString()}</div><div><span class="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-bold mr-2">${o.status}</span><b>${formatPrice(o.total_amount, s)}</b></div></div>`).join('') || '<p class="text-xs text-slate-400">No orders yet.</p>'}</div>
    ` : '<p class="text-sm text-slate-400">Sign in to view your profile and order history, or use Track Order above.</p>';
  }
  document.querySelectorAll('.dash-tab').forEach(b => b.addEventListener('click', () => openProfileModal(b.dataset.dtab)));
  document.getElementById('modal-profile').classList.remove('hidden');
}

function closeDrawer(id) {
  document.getElementById(id)?.classList.add('hidden');
  document.body.classList.remove('overflow-hidden');
}

async function doLogout() {
  state.user = null; state.isAdmin = false;
  localStorage.removeItem(`ls_current_user_${getStoreSlug()}`); localStorage.removeItem(`ls_is_admin_${getStoreSlug()}`);
  closeDrawer('modal-profile');
  await reloadApp();
}

function wireGlobalEvents() {
  document.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', () => closeDrawer(el.dataset.close)));
  document.getElementById('btn-hamburger').addEventListener('click', () => {
    document.getElementById('drawer-categories').classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
  });
  document.getElementById('btn-reset-cat-filter').addEventListener('click', () => { state.selectedCategoryId = null; closeDrawer('drawer-categories'); renderStorefront(); if (window.lucide) window.lucide.createIcons(); });
  document.getElementById('btn-theme-toggle').addEventListener('click', async () => { await dbClient.updateSettings({ dark_mode: !state.db.settings.dark_mode }); await reloadApp(); });
  const handleSearch = (val) => { state.searchQuery = val.trim(); renderStorefront(); if (window.lucide) window.lucide.createIcons(); };
  document.getElementById('global-search').addEventListener('input', e => handleSearch(e.target.value));
  document.getElementById('mobile-search').addEventListener('input', e => handleSearch(e.target.value));
  document.getElementById('btn-cart').addEventListener('click', () => document.getElementById('drawer-cart').classList.remove('hidden'));
  document.getElementById('btn-track-order').addEventListener('click', () => openProfileModal('track'));
  document.getElementById('btn-wishlist').addEventListener('click', () => openProfileModal('wishlist'));
  document.getElementById('btn-cart-checkout').addEventListener('click', () => { state.checkoutMode = 'cart'; openCheckoutModal(); });
  document.getElementById('btn-submit-web-order').addEventListener('click', () => submitOrder('web'));
  document.getElementById('btn-submit-wa-order').addEventListener('click', () => submitOrder('whatsapp'));
  document.getElementById('btn-notifications').addEventListener('click', async () => { document.getElementById('drawer-notifications').classList.remove('hidden'); await dbClient.markNotificationsRead(state.user?.id || state.visitorTag); renderNotifications(); });
  document.getElementById('btn-auth-open').addEventListener('click', () => { if (state.isAdmin) { adminAlerts.unlockAudioAndPermissions(); openAdminPanel(); } else if (state.user) openProfileModal('profile'); else openAuthModal('signin'); });
  document.getElementById('footer-open-auth').addEventListener('click', () => openAuthModal('signin'));
  document.getElementById('footer-open-profile').addEventListener('click', () => openProfileModal('track'));
  document.getElementById('footer-open-chat').addEventListener('click', () => document.getElementById('chat-widget').classList.remove('hidden'));
  document.getElementById('tab-signin').addEventListener('click', () => openAuthModal('signin'));
  document.getElementById('tab-signup').addEventListener('click', () => openAuthModal('signup'));
  document.getElementById('btn-logout').addEventListener('click', doLogout);
  document.getElementById('btn-open-admin').addEventListener('click', () => { adminAlerts.unlockAudioAndPermissions(); openAdminPanel(); });

  document.getElementById('form-contact-us').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('cu-name').value.trim();
    const email = document.getElementById('cu-email').value.trim();
    const msg = document.getElementById('cu-msg').value.trim();
    await dbClient.sendChatMessage({ session_id: state.user?.id || state.visitorTag, sender_role: state.user ? 'customer' : 'visitor', sender_name: `${name} (${email})`, message: `[Contact Form] ${msg}` });
    e.target.reset();
    showToast('Message sent to support!', 'success');
  });
  document.getElementById('form-newsletter').addEventListener('submit', (e) => { e.preventDefault(); e.target.reset(); showToast('Subscribed to newsletter!', 'success'); });

  document.getElementById('btn-chat-toggle').addEventListener('click', () => { adminAlerts.unlockAudioAndPermissions(); document.getElementById('chat-widget').classList.toggle('hidden'); });
  document.getElementById('btn-chat-close').addEventListener('click', () => document.getElementById('chat-widget').classList.add('hidden'));
  document.getElementById('chat-file-input').addEventListener('change', async (e) => {
    const file = e.target.files[0]; if (!file) return;
    state.chatPendingImage = await processImageFile(file, 1080);
    document.getElementById('chat-img-preview').src = state.chatPendingImage;
    document.getElementById('chat-img-preview-wrap').classList.remove('hidden');
  });
  document.getElementById('chat-img-clear').addEventListener('click', () => { state.chatPendingImage = ''; document.getElementById('chat-img-preview-wrap').classList.add('hidden'); });
  document.querySelectorAll('.chat-qq').forEach(btn => btn.addEventListener('click', async () => {
    const sid = state.user?.id || state.visitorTag;
    await dbClient.sendChatMessage({ session_id: sid, sender_role: state.user ? 'customer' : 'visitor', sender_name: state.user?.name || state.visitorTag, message: btn.dataset.q });
    await dbClient.sendChatMessage({ session_id: sid, sender_role: 'admin', sender_name: 'Store Assistant', message: btn.dataset.a });
    await reloadApp();
  }));
  document.getElementById('btn-chat-send').addEventListener('click', async () => {
    const input = document.getElementById('chat-text-input'); const text = input.value.trim();
    if (!text && !state.chatPendingImage) return;
    await dbClient.sendChatMessage({ session_id: state.user?.id || state.visitorTag, sender_role: state.user ? 'customer' : 'visitor', sender_name: state.user?.name || state.visitorTag, message: text, image_url: state.chatPendingImage });
    input.value = ''; state.chatPendingImage = ''; document.getElementById('chat-img-preview-wrap').classList.add('hidden');
    await reloadApp();
  });
}

(async function init() {
  initVisitorTag();
  wireGlobalEvents();
  state.db = dbClient.getLocal();
  renderAllUI();

  const prodDeepLink = new URLSearchParams(window.location.search).get('product');
  await reloadApp();
  if (prodDeepLink) openProductModal(prodDeepLink);

  adminAlerts.startRealtime(
    dbClient.sb,
    () => ({ isAdmin: state.isAdmin, myTargetId: state.user?.id || state.visitorTag, storeSlug: getStoreSlug() }),
    reloadApp,
    (tab, sid) => navigateAdminTo(tab, sid)
  );

  const traffic = await detectTrafficAndGeo();
  await dbClient.logTraffic({
    visitor_tag: state.visitorTag, ip_address: traffic.ip, country: traffic.country, city: traffic.city,
    browser: traffic.browser, os: traffic.os, referrer_source: traffic.source, referrer_url: traffic.ref,
    landing_page: window.location.pathname + window.location.search, pages_visited: [window.location.pathname],
    device_type: traffic.device, page_path: window.location.pathname
  });
})();
