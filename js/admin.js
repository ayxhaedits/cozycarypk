import { dbClient } from './supabase-client.js';
import { GRADIENT_THEMES, PLAIN_THEMES, FONTS } from './themes.js';
import { CURRENCIES, formatPrice, processImageFile } from './config.js';
import { downloadA4ReportPDF } from './pdf-report.js';
import { state, reloadApp, showToast, shareProductLink, wirePasswordEyes, isFeatureOn } from './app.js';
import { adminAlerts, VOICE_TEMPLATES } from './notifications.js';

let activeTab = 'reports';
let editingCatId = null;
let editingProdId = null;
let prodImagesDraft = [];
let prodCoverDraft = '';
let activeChatSession = '';
let adminChatImg = '';

const TABS = [
  { id: 'reports', label: 'Reports & PDF', icon: 'bar-chart-3', feat: 'reports' },
  { id: 'categories', label: 'Categories', icon: 'folder-tree' },
  { id: 'products', label: 'Products', icon: 'package' },
  { id: 'featured', label: 'Featured Order', icon: 'star' },
  { id: 'unfeatured', label: 'Unfeatured', icon: 'sparkles' },
  { id: 'orders', label: 'Orders', icon: 'shopping-bag' },
  { id: 'traffic', label: 'Live Traffic', icon: 'activity', feat: 'traffic' },
  { id: 'users', label: 'Users', icon: 'users' },
  { id: 'chat', label: 'Live Chat', icon: 'message-square', feat: 'chat' },
  { id: 'reviews', label: 'Reviews', icon: 'message-circle', feat: 'reviews' },
  { id: 'banners', label: 'Banners & Offer', icon: 'image' },
  { id: 'sections', label: 'Section Order', icon: 'arrow-up-down' },
  { id: 'themes', label: '40 Themes & Fonts', icon: 'palette', feat: 'themes' },
  { id: 'css', label: 'CSS & Slider', icon: 'sliders' },
  { id: 'brain', label: 'Central Brain', icon: 'cpu' },
  { id: 'assign_store', label: 'Assign Store', icon: 'store', superOnly: true },
  { id: 'secret', label: 'Secret Room & Demo', icon: 'lock' },
  { id: 'help', label: 'Help & Guide', icon: 'help-circle' }
];

export function navigateAdminTo(tab, sessionId = '') {
  activeTab = tab || 'chat';
  if (sessionId) activeChatSession = sessionId;
  openAdminPanel();
}

export function openAdminPanel() {
  if (!state.isAdmin) { showToast('Admin access only', 'error'); return; }
  document.getElementById('admin-panel').classList.remove('hidden');
  document.getElementById('admin-db-mode').textContent = dbClient.isSupabase ? 'Supabase Live Connected' : 'Local Mode';
  adminAlerts.unlockAudioAndPermissions();
  renderAdminSidebar();
  renderAdminTab();
}

export function refreshAdminIfOpen() {
  const panel = document.getElementById('admin-panel');
  if (panel && !panel.classList.contains('hidden')) renderAdminTab();
}

document.getElementById('btn-close-admin')?.addEventListener('click', () => document.getElementById('admin-panel').classList.add('hidden'));

function renderAdminSidebar() {
  const nav = document.getElementById('admin-sidebar-nav');
  const visibleTabs = TABS.filter(t => (!t.feat || isFeatureOn(t.feat)) && (!t.superOnly || !state.assignedStore));
  nav.innerHTML = visibleTabs.map(t => `
    <button class="admin-tab-btn flex items-center gap-2.5 px-3 py-2 rounded-xl whitespace-nowrap transition ${activeTab === t.id ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800'}" data-tab="${t.id}">
      <i data-lucide="${t.icon}" class="w-4 h-4 shrink-0"></i><span>${t.label}</span>
    </button>
  `).join('');
  nav.querySelectorAll('.admin-tab-btn').forEach(btn => btn.addEventListener('click', () => {
    activeTab = btn.dataset.tab; renderAdminSidebar(); renderAdminTab(); if (window.lucide) window.lucide.createIcons();
  }));
}

function renderAdminTab() {
  const main = document.getElementById('admin-main-content');
  const map = {
    reports: renderReportsTab, categories: renderCategoriesTab, products: renderProductsTab,
    featured: renderFeaturedTab, unfeatured: renderUnfeaturedTab, orders: renderOrdersTab,
    traffic: renderTrafficTab, users: renderUsersTab, chat: renderChatTab,
    reviews: renderReviewsTab, banners: renderBannersTab, sections: renderSectionsTab,
    themes: renderThemesTab, css: renderCssTab, brain: renderBrainTab,
    assign_store: renderAssignStoreTab, secret: renderSecretTab, help: renderHelpTab
  };
  (map[activeTab] || renderReportsTab)(main);
  wirePasswordEyes(main);
  if (window.lucide) window.lucide.createIcons();
}

function renderReportsTab(el) {
  const orders = state.db.orders || []; const s = state.db.settings;
  const rev = orders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  el.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
      <h2 class="font-heading text-2xl font-bold">Store Reports & A4 PDF</h2>
      <div class="flex flex-wrap gap-2 items-center">
        <select id="sel-voice-tpl" class="px-3 py-2 rounded-xl border bg-white dark:bg-slate-900 text-xs font-semibold">
          ${VOICE_TEMPLATES.map(v => `<option value="${v.id}" ${adminAlerts.templateId === v.id ? 'selected' : ''}>🎵 ${v.name}</option>`).join('')}
        </select>
        <button id="btn-test-voice" class="px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">🔊 Test</button>
        <button id="btn-toggle-voice-alerts" class="px-3.5 py-2 rounded-xl text-xs font-bold ${adminAlerts.enabled ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-800'}">${adminAlerts.enabled ? '🔔 Voice & Ring: ON' : '🔕 Voice & Ring: OFF'}</button>
      </div>
    </div>
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border"><div class="text-xs text-slate-500">Revenue</div><div class="text-xl font-extrabold">${formatPrice(rev, s)}</div></div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border"><div class="text-xs text-slate-500">Orders</div><div class="text-xl font-extrabold">${orders.length}</div></div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border"><div class="text-xs text-slate-500">Products</div><div class="text-xl font-extrabold">${state.db.products.length}</div></div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border"><div class="text-xs text-slate-500">Customers</div><div class="text-xl font-extrabold">${state.db.customers.length}</div></div>
    </div>
    <div class="p-5 rounded-2xl bg-white dark:bg-slate-900 border space-y-4">
      <h3 class="font-bold text-base">Download A4 PDF Report</h3>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <select id="rep-mode" class="px-3 py-2 rounded-xl border bg-transparent text-sm"><option value="month">This Month</option><option value="year">This Year</option><option value="all">All Time</option><option value="custom">Custom Range</option></select>
        <input id="rep-start" type="date" class="px-3 py-2 rounded-xl border bg-transparent text-sm" />
        <input id="rep-end" type="date" class="px-3 py-2 rounded-xl border bg-transparent text-sm" />
      </div>
      <button id="btn-dl-pdf" class="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm">Download A4 PDF Report</button>
    </div>
  `;
  document.getElementById('sel-voice-tpl').addEventListener('change', (e) => { adminAlerts.setTemplate(e.target.value); adminAlerts.speakAction('Voice template selected'); });
  document.getElementById('btn-test-voice').addEventListener('click', () => { adminAlerts.unlockAudioAndPermissions(); adminAlerts.speakAction('Testing notification sound and voice'); });
  document.getElementById('btn-toggle-voice-alerts').addEventListener('click', () => {
    adminAlerts.enabled = !adminAlerts.enabled;
    localStorage.setItem('ls_admin_alerts', String(adminAlerts.enabled));
    if (adminAlerts.enabled) { adminAlerts.unlockAudioAndPermissions(); adminAlerts.speakAction('Voice and ringtone notifications enabled'); }
    renderAdminTab();
  });
  document.getElementById('btn-dl-pdf').addEventListener('click', () => {
    adminAlerts.speakAction('Downloading PDF report');
    downloadA4ReportPDF(orders, s, { mode: document.getElementById('rep-mode').value, startDate: document.getElementById('rep-start').value, endDate: document.getElementById('rep-end').value });
  });
}

function renderCategoriesTab(el) {
  const cats = state.db.categories || [];
  const editObj = editingCatId ? cats.find(c => c.id === editingCatId) : null;
  const l1 = cats.filter(c => c.level === 1);
  const l2 = cats.filter(c => c.level === 2);
  const l3 = cats.filter(c => c.level === 3);

  el.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
      <h2 class="font-heading text-2xl font-bold">Categories & Assignment (3 Levels)</h2>
      <button id="btn-del-all-cats" class="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold">Delete All Categories</button>
    </div>
    <form id="form-cat" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 mb-6">
      <input id="cat-name" required placeholder="Category Name" value="${editObj?.name || ''}" class="px-3 py-2 rounded-xl border bg-transparent text-sm" />
      <select id="cat-level" class="px-3 py-2 rounded-xl border bg-white dark:bg-slate-900 text-sm">
        <option value="1" ${editObj?.level === 1 ? 'selected' : ''}>Level 1 (Main)</option>
        <option value="2" ${editObj?.level === 2 ? 'selected' : ''}>Level 2 (Subcategory)</option>
        <option value="3" ${editObj?.level === 3 ? 'selected' : ''}>Level 3 (Circle Brand)</option>
      </select>
      <select id="cat-parent" class="px-3 py-2 rounded-xl border bg-white dark:bg-slate-900 text-sm">
        <option value="">No Parent (Main)</option>
        ${[...l1, ...l2].map(p => `<option value="${p.id}" ${editObj?.parent_id === p.id ? 'selected' : ''}>L${p.level}: ${p.name}</option>`).join('')}
      </select>
      <input id="cat-max" type="number" min="1" placeholder="Max Products" value="${editObj?.max_products || 50}" class="px-3 py-2 rounded-xl border bg-transparent text-sm" />
      <div class="flex gap-1 items-center"><input id="cat-img" placeholder="Image URL" value="${editObj?.image_url || ''}" class="w-full px-2.5 py-2 rounded-xl border bg-transparent text-xs" /><label class="px-2.5 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer shrink-0">Choose File<input id="cat-img-file" type="file" accept="image/*" class="hidden" /></label></div>
      <div class="flex gap-2"><button type="submit" class="flex-1 py-2 rounded-xl text-white font-semibold text-sm" style="background:var(--primary)">${editObj ? 'Update' : 'Add'}</button>${editObj ? `<button type="button" id="cat-cancel-edit" class="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs">Cancel</button>` : ''}</div>
    </form>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      ${[{ title: 'Level 1 (Main Categories)', list: l1 }, { title: 'Level 2 (Subcategories)', list: l2 }, { title: 'Level 3 (3rd Level Circles)', list: l3 }].map(grp => `
        <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-2">
          <h3 class="font-bold text-sm border-b pb-2">${grp.title} (${grp.list.length})</h3>
          ${grp.list.map(c => {
            const parent = cats.find(x => x.id === c.parent_id);
            return `<div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2 text-xs"><div><b>${c.name}</b><div class="text-[10px] text-slate-400">${parent ? `Under: ${parent.name}` : 'Main'}</div></div><div class="flex gap-1"><button class="cat-edit px-2 py-1 rounded bg-white dark:bg-slate-700 font-semibold" data-id="${c.id}">Edit</button><button class="cat-del px-2 py-1 rounded bg-rose-100 text-rose-700 font-semibold" data-id="${c.id}">Del</button></div></div>`;
          }).join('') || '<p class="text-xs text-slate-400">Empty</p>'}
        </div>
      `).join('')}
    </div>
  `;
  document.getElementById('cat-img-file').addEventListener('change', async (e) => { if (e.target.files[0]) document.getElementById('cat-img').value = await processImageFile(e.target.files[0], 1080); });
  document.getElementById('cat-cancel-edit')?.addEventListener('click', () => { editingCatId = null; renderAdminTab(); });
  document.getElementById('form-cat').addEventListener('submit', async (e) => {
    e.preventDefault();
    await dbClient.saveCategory({ id: editingCatId, name: document.getElementById('cat-name').value.trim(), level: Number(document.getElementById('cat-level').value), parent_id: document.getElementById('cat-parent').value || null, max_products: Number(document.getElementById('cat-max').value || 50), image_url: document.getElementById('cat-img').value.trim() });
    editingCatId = null; adminAlerts.speakAction('Category saved successfully'); showToast('Category saved!', 'success'); await reloadApp();
  });
  document.getElementById('btn-del-all-cats').addEventListener('click', async () => { if (!confirm('Delete ALL categories?')) return; await dbClient.deleteAllCategories(); adminAlerts.speakAction('All categories deleted'); await reloadApp(); });
  el.querySelectorAll('.cat-edit').forEach(b => b.addEventListener('click', () => { editingCatId = b.dataset.id; renderAdminTab(); }));
  el.querySelectorAll('.cat-del').forEach(b => b.addEventListener('click', async () => { await dbClient.deleteCategory(b.dataset.id); adminAlerts.speakAction('Category deleted'); await reloadApp(); }));
}

function renderProductsTab(el) {
  const prods = state.db.products || []; const cats = state.db.categories || [];
  const editObj = editingProdId ? prods.find(p => p.id === editingProdId) : null;
  if (editObj && !prodImagesDraft.length) { prodImagesDraft = [...(editObj.images || [])]; prodCoverDraft = editObj.cover_image || prodImagesDraft[0] || ''; }
  const l1 = cats.filter(c => c.level === 1);

  el.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-4"><h2 class="font-heading text-2xl font-bold">Products Manager</h2><button id="btn-del-all-prods" class="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold">Delete All Products</button></div>
    <form id="form-prod" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-3 mb-6">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input id="p-name" required placeholder="Product Name" value="${editObj?.name || ''}" class="px-3 py-2 rounded-xl border bg-transparent text-sm" />
        <input id="p-actual" required type="number" placeholder="Actual Price" value="${editObj?.actual_price || ''}" class="px-3 py-2 rounded-xl border bg-transparent text-sm" />
        <input id="p-sale" required type="number" placeholder="Sale Price" value="${editObj?.sale_price || ''}" class="px-3 py-2 rounded-xl border bg-transparent text-sm" />
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <select id="p-c1" class="px-3 py-2 rounded-xl border bg-white dark:bg-slate-900 text-sm"><option value="">Select Main Category (L1)</option>${l1.map(c => `<option value="${c.id}" ${editObj?.cat_level1 === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select>
        <select id="p-c2" class="px-3 py-2 rounded-xl border bg-white dark:bg-slate-900 text-sm"><option value="">Select Subcategory (L2)</option></select>
        <select id="p-c3" class="px-3 py-2 rounded-xl border bg-white dark:bg-slate-900 text-sm"><option value="">Select 3rd Level (L3)</option></select>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <input id="p-qty" required type="number" min="0" placeholder="Stock Qty" value="${editObj?.quantity ?? 10}" class="px-3 py-2 rounded-xl border bg-transparent text-sm" />
        <input id="p-rating" type="number" step="0.1" min="1" max="5" placeholder="Rating" value="${editObj?.rating || 4.8}" class="px-3 py-2 rounded-xl border bg-transparent text-sm" />
        <input id="p-buy-link" placeholder="Affiliate / Buy Link" value="${editObj?.buy_now_link || ''}" class="px-3 py-2 rounded-xl border bg-transparent text-sm" />
        <label class="flex items-center gap-2 text-xs font-bold px-3 py-2 rounded-xl border"><input id="p-feat" type="checkbox" ${editObj?.is_featured ? 'checked' : ''} /> Featured</label>
        <label class="flex items-center gap-2 text-xs font-bold px-3 py-2 rounded-xl border"><input id="p-wo" type="checkbox" ${editObj?.is_weekly_offer ? 'checked' : ''} /> Weekly Offer</label>
      </div>
      <textarea id="p-desc" rows="2" placeholder="Description" class="w-full px-3 py-2 rounded-xl border bg-transparent text-sm">${editObj?.description || ''}</textarea>
      <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-2">
        <div class="text-xs font-bold">Product Images (Max 1080×1080 px • Click any image to set as COVER)</div>
        <div class="flex flex-wrap gap-2">
          <input id="p-img-url" placeholder="Paste Image URL" class="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border bg-transparent text-xs" />
          <button type="button" id="p-add-url-btn" class="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-semibold">Add URL</button>
          <label class="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer">Choose File<input id="p-img-file" type="file" accept="image/*" multiple class="hidden" /></label>
        </div>
        <div class="flex flex-wrap gap-2 pt-2">${prodImagesDraft.map((img, i) => `<div class="relative cursor-pointer p-1 rounded-xl border-2 ${prodCoverDraft === img ? 'border-emerald-500' : 'border-transparent'}" data-cover="${img}"><img src="${img}" class="w-16 h-16 rounded-lg object-cover" />${prodCoverDraft === img ? `<span class="absolute bottom-1 left-1 px-1 bg-emerald-600 text-white text-[9px] rounded">COVER</span>` : ''}<button type="button" class="p-rem-img absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px]" data-idx="${i}">×</button></div>`).join('')}</div>
      </div>
      <div class="flex gap-2"><button type="submit" class="px-6 py-2.5 rounded-xl text-white font-bold text-sm" style="background:var(--primary)">${editObj ? 'Update Product' : 'Add Product'}</button>${editObj ? `<button type="button" id="p-cancel-edit" class="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-sm">Cancel</button>` : ''}</div>
    </form>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">${prods.map(p => `<div class="p-3 rounded-xl bg-white dark:bg-slate-900 border flex items-center gap-3"><img src="${p.cover_image || ''}" class="w-16 h-16 rounded-xl object-cover bg-slate-100 shrink-0" /><div class="flex-1 min-w-0"><div class="font-bold text-sm truncate">${p.name}</div><div class="text-xs text-slate-500">Sale: ${formatPrice(p.sale_price, state.db.settings)} • Stock: ${p.quantity}</div><div class="flex flex-wrap gap-1.5 mt-2"><button class="p-share-btn px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 text-[11px] font-semibold" data-id="${p.id}">🔗 Share</button><button class="p-edit-btn px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold" data-id="${p.id}">Edit</button><button class="p-del-btn px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-[11px] font-semibold" data-id="${p.id}">Delete</button></div></div></div>`).join('')}</div>
  `;

  // Cascading Category Dropdowns (L1 -> L2 -> L3)
  const c1Sel = document.getElementById('p-c1');
  const c2Sel = document.getElementById('p-c2');
  const c3Sel = document.getElementById('p-c3');
  const populateL2 = (selectedL2 = '') => {
    const pid = c1Sel.value;
    const list2 = cats.filter(c => c.level === 2 && (!pid || c.parent_id === pid));
    c2Sel.innerHTML = `<option value="">Select Subcategory (L2)</option>` + list2.map(c => `<option value="${c.id}" ${selectedL2 === c.id ? 'selected' : ''}>${c.name}</option>`).join('');
    populateL3(editObj?.cat_level3 || '');
  };
  const populateL3 = (selectedL3 = '') => {
    const pid = c2Sel.value;
    const list3 = cats.filter(c => c.level === 3 && (!pid || c.parent_id === pid));
    c3Sel.innerHTML = `<option value="">Select 3rd Level (L3)</option>` + list3.map(c => `<option value="${c.id}" ${selectedL3 === c.id ? 'selected' : ''}>${c.name}</option>`).join('');
  };
  c1Sel.addEventListener('change', () => populateL2());
  c2Sel.addEventListener('change', () => populateL3());
  populateL2(editObj?.cat_level2 || '');

  document.getElementById('p-add-url-btn').addEventListener('click', () => { const u = document.getElementById('p-img-url').value.trim(); if (!u || prodImagesDraft.length >= 5) return; prodImagesDraft.push(u); if (!prodCoverDraft) prodCoverDraft = u; renderAdminTab(); });
  document.getElementById('p-img-file').addEventListener('change', async (e) => { for (const f of e.target.files) { if (prodImagesDraft.length >= 5) break; const u = await processImageFile(f, 1080); prodImagesDraft.push(u); if (!prodCoverDraft) prodCoverDraft = u; } renderAdminTab(); });
  el.querySelectorAll('[data-cover]').forEach(d => d.addEventListener('click', (e) => { if (!e.target.closest('.p-rem-img')) { prodCoverDraft = d.dataset.cover; renderAdminTab(); } }));
  el.querySelectorAll('.p-rem-img').forEach(b => b.addEventListener('click', () => { prodImagesDraft.splice(Number(b.dataset.idx), 1); if (!prodImagesDraft.includes(prodCoverDraft)) prodCoverDraft = prodImagesDraft[0] || ''; renderAdminTab(); }));
  document.getElementById('p-cancel-edit')?.addEventListener('click', () => { editingProdId = null; prodImagesDraft = []; prodCoverDraft = ''; renderAdminTab(); });
  document.getElementById('btn-del-all-prods').addEventListener('click', async () => { if (!confirm('Delete ALL products?')) return; await dbClient.deleteAllProducts(); adminAlerts.speakAction('All products deleted'); await reloadApp(); });
  document.getElementById('form-prod').addEventListener('submit', async (e) => {
    e.preventDefault();
    await dbClient.saveProduct({ id: editingProdId, name: document.getElementById('p-name').value.trim(), actual_price: Number(document.getElementById('p-actual').value), sale_price: Number(document.getElementById('p-sale').value), cat_level1: c1Sel.value || null, cat_level2: c2Sel.value || null, cat_level3: c3Sel.value || null, quantity: Number(document.getElementById('p-qty').value), rating: Number(document.getElementById('p-rating').value), buy_now_link: document.getElementById('p-buy-link').value.trim(), is_featured: document.getElementById('p-feat').checked, is_weekly_offer: document.getElementById('p-wo').checked, description: document.getElementById('p-desc').value.trim(), cover_image: prodCoverDraft || prodImagesDraft[0] || '', images: prodImagesDraft });
    adminAlerts.speakAction(editingProdId ? 'Product updated successfully' : 'Product added successfully');
    editingProdId = null; prodImagesDraft = []; prodCoverDraft = ''; showToast('Product saved!', 'success'); await reloadApp();
  });
  el.querySelectorAll('.p-share-btn').forEach(b => b.addEventListener('click', () => shareProductLink(b.dataset.id)));
  el.querySelectorAll('.p-edit-btn').forEach(b => b.addEventListener('click', () => { editingProdId = b.dataset.id; prodImagesDraft = []; prodCoverDraft = ''; renderAdminTab(); }));
  el.querySelectorAll('.p-del-btn').forEach(b => b.addEventListener('click', async () => { await dbClient.deleteProduct(b.dataset.id); adminAlerts.speakAction('Product deleted'); await reloadApp(); }));
}

function renderFeaturedTab(el) {
  let feat = (state.db.products || []).filter(p => p.is_featured);
  const order = [...(state.db.settings.featured_order || [])];
  feat.sort((a, b) => (order.indexOf(a.id) === -1 ? 999 : order.indexOf(a.id)) - (order.indexOf(b.id) === -1 ? 999 : order.indexOf(b.id)));
  const ids = feat.map(p => p.id);

  el.innerHTML = `
    <h2 class="font-heading text-2xl font-bold mb-2">Featured Products (Order)</h2>
    <p class="text-xs text-slate-500 mb-4">Use ↑ ↓ to change storefront display order, then click Save Featured Order.</p>
    <div class="space-y-2.5 max-w-2xl mb-4">
      ${feat.map((p, idx) => `<div class="p-3 rounded-2xl bg-white dark:bg-slate-900 border flex items-center justify-between gap-3"><div class="flex items-center gap-3"><img src="${p.cover_image}" class="w-12 h-12 rounded-xl object-cover" /><span class="font-bold text-sm">${p.name}</span></div><div class="flex gap-1.5"><button class="f-up px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button><button class="f-dn px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold" data-idx="${idx}" ${idx === feat.length - 1 ? 'disabled' : ''}>↓</button><button class="f-un px-2.5 py-1.5 rounded-lg bg-rose-100 text-rose-700 text-xs font-bold" data-id="${p.id}">Unfeature</button></div></div>`).join('') || '<p class="text-sm text-slate-400">No featured products.</p>'}
    </div>
    <button id="btn-save-feat-order" class="px-5 py-2.5 rounded-xl text-white font-bold text-sm" style="background:var(--primary)">Save Featured Order</button>
  `;
  el.querySelectorAll('.f-up').forEach(b => b.addEventListener('click', async () => { const i = Number(b.dataset.idx); [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]]; await dbClient.updateSettings({ featured_order: ids }); renderAdminTab(); }));
  el.querySelectorAll('.f-dn').forEach(b => b.addEventListener('click', async () => { const i = Number(b.dataset.idx); [ids[i + 1], ids[i]] = [ids[i], ids[i + 1]]; await dbClient.updateSettings({ featured_order: ids }); renderAdminTab(); }));
  el.querySelectorAll('.f-un').forEach(b => b.addEventListener('click', async () => { const p = feat.find(x => x.id === b.dataset.id); if (p) { await dbClient.saveProduct({ ...p, is_featured: false }); adminAlerts.speakAction('Product unfeatured'); await reloadApp(); } }));
  document.getElementById('btn-save-feat-order').addEventListener('click', async () => { await dbClient.updateSettings({ featured_order: ids }); adminAlerts.speakAction('Featured order saved'); showToast('Featured order saved!', 'success'); await reloadApp(); });
}

function renderUnfeaturedTab(el) {
  const unfeat = (state.db.products || []).filter(p => !p.is_featured);
  el.innerHTML = `
    <h2 class="font-heading text-2xl font-bold mb-4">Unfeatured Products (${unfeat.length})</h2>
    <div class="space-y-2.5 max-w-2xl">${unfeat.map(p => `<div class="p-3 rounded-2xl bg-white dark:bg-slate-900 border flex items-center justify-between gap-3"><div class="flex items-center gap-3"><img src="${p.cover_image}" class="w-12 h-12 rounded-xl object-cover" /><span class="font-bold text-sm">${p.name}</span></div><button class="uf-make px-3 py-1.5 rounded-xl text-white text-xs font-bold" style="background:var(--primary)" data-id="${p.id}">Make Featured ★</button></div>`).join('') || '<p class="text-sm text-slate-400">All products are featured.</p>'}</div>
  `;
  el.querySelectorAll('.uf-make').forEach(b => b.addEventListener('click', async () => { const p = unfeat.find(x => x.id === b.dataset.id); if (p) { await dbClient.saveProduct({ ...p, is_featured: true }); adminAlerts.speakAction('Product featured'); await reloadApp(); } }));
}

function renderOrdersTab(el) {
  const orders = state.db.orders || []; const s = state.db.settings;
  el.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
      <h2 class="font-heading text-2xl font-bold">All Orders (${orders.length})</h2>
      <div class="flex gap-2"><button id="ord-refresh" class="px-3 py-1.5 rounded-xl border bg-white dark:bg-slate-900 text-xs font-bold">Refresh</button><button id="ord-del-all" class="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold">Delete All Orders</button></div>
    </div>
    <input id="ord-search" placeholder="Search order ID / name / phone..." class="w-full mb-4 px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-900 text-sm" />
    <div class="rounded-2xl bg-white dark:bg-slate-900 border overflow-x-auto">
      <table class="w-full text-left text-xs">
        <thead class="bg-slate-50 dark:bg-slate-800"><tr><th class="p-3">Order ID</th><th class="p-3">Customer</th><th class="p-3">Total</th><th class="p-3">Status & Apply</th><th class="p-3">Date</th><th class="p-3">Details</th><th class="p-3">Delete</th></tr></thead>
        <tbody id="ord-tbody">${orders.map(o => `
          <tr class="border-t border-slate-100 dark:border-slate-800 ord-row" data-search="${(o.id + o.customer_name + o.phone1).toLowerCase()}">
            <td class="p-3 font-bold">${o.id}</td>
            <td class="p-3"><b>${o.customer_name}</b><div class="text-[11px] text-slate-400">${o.phone1}</div></td>
            <td class="p-3 font-bold">${formatPrice(o.total_amount, s)}</td>
            <td class="p-3"><div class="flex items-center gap-1.5"><select id="st-${o.id}" class="px-2 py-1 rounded-lg border bg-white dark:bg-slate-950 text-xs">${['Pending', 'Confirmed', 'On The Way', 'Delivered', 'Returned'].map(st => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>`).join('')}</select><button class="ord-apply px-2.5 py-1 rounded-lg text-white text-xs font-bold" style="background:var(--primary)" data-id="${o.id}">✓ Apply</button></div></td>
            <td class="p-3 text-slate-400">${new Date(o.created_at).toLocaleDateString()}</td>
            <td class="p-3"><button class="ord-view px-3 py-1 rounded-lg border font-semibold" data-id="${o.id}">View</button></td>
            <td class="p-3"><button class="ord-del px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold" data-id="${o.id}">Delete</button></td>
          </tr>
        `).join('') || '<tr><td colspan="7" class="p-4 text-center text-slate-400">No orders.</td></tr>'}</tbody>
      </table>
    </div>
    <div id="ord-detail-box" class="mt-4"></div>
  `;
  document.getElementById('ord-search').addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    el.querySelectorAll('.ord-row').forEach(r => r.style.display = r.dataset.search.includes(q) ? '' : 'none');
  });
  document.getElementById('ord-refresh').addEventListener('click', reloadApp);
  document.getElementById('ord-del-all').addEventListener('click', async () => { if (!confirm('Delete ALL orders?')) return; await dbClient.deleteAllOrders(); adminAlerts.speakAction('All orders deleted'); await reloadApp(); });
  el.querySelectorAll('.ord-apply').forEach(b => b.addEventListener('click', async () => {
    const st = document.getElementById(`st-${b.dataset.id}`).value;
    const o = await dbClient.updateOrderStatus(b.dataset.id, st);
    if (o) await dbClient.sendNotification({ target_id: o.customer_id || o.visitor_tag, title: `Order ${o.id} Update`, message: `Your order status is now: ${st}` });
    adminAlerts.speakAction(`Order status updated to ${st}`); showToast('Status updated & customer notified!', 'success'); await reloadApp();
  }));
  el.querySelectorAll('.ord-view').forEach(b => b.addEventListener('click', () => {
    const o = orders.find(x => x.id === b.dataset.id); if (!o) return;
    document.getElementById('ord-detail-box').innerHTML = `<div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-2 text-xs"><div class="flex justify-between"><b>Order ${o.id}</b><span>${o.address}</span></div><div>Items: ${(o.items || []).map(i => `${i.name} ×${i.qty}`).join(', ')}</div><div class="flex gap-2 pt-2"><input id="ord-custom-msg" placeholder="Send direct notification to customer..." class="flex-1 px-3 py-1.5 rounded-lg border bg-transparent" /><button id="ord-send-msg" class="px-4 py-1.5 rounded-lg text-white font-bold" style="background:var(--primary)">Send</button></div></div>`;
    document.getElementById('ord-send-msg').addEventListener('click', async () => {
      const m = document.getElementById('ord-custom-msg').value.trim(); if (!m) return;
      await dbClient.sendNotification({ target_id: o.customer_id || o.visitor_tag, title: `Order ${o.id}`, message: m });
      adminAlerts.speakAction('Notification sent to customer'); showToast('Notification sent!', 'success');
    });
  }));
  el.querySelectorAll('.ord-del').forEach(b => b.addEventListener('click', async () => { await dbClient.deleteOrder(b.dataset.id); adminAlerts.speakAction('Order deleted'); await reloadApp(); }));
}

function renderTrafficTab(el) {
  const logs = state.db.traffic_logs || [];
  const todayStr = new Date().toDateString();
  const todayCount = logs.filter(l => new Date(l.visited_at).toDateString() === todayStr).length;
  const countries = [...new Set(logs.map(l => l.country).filter(c => c && c !== 'Unknown'))];
  const onlineNow = logs.filter(l => (Date.now() - new Date(l.visited_at).getTime()) < 300000).length;

  el.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
      <h2 class="font-heading text-2xl font-bold">Live Traffic Analytics</h2>
      <div class="flex gap-2"><button id="tr-pdf" class="px-3 py-1.5 rounded-xl border bg-white dark:bg-slate-900 text-xs font-bold">Export Traffic PDF</button><button id="tr-ref" class="px-3 py-1.5 rounded-xl border bg-white dark:bg-slate-900 text-xs font-bold">Refresh</button><button id="tr-clr" class="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold">Clear Traffic History</button></div>
    </div>
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border"><div class="text-xs text-slate-500">Online Now</div><div class="text-xl font-extrabold text-emerald-600">${onlineNow}</div></div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border"><div class="text-xs text-slate-500">Today</div><div class="text-xl font-extrabold">${todayCount}</div></div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border"><div class="text-xs text-slate-500">Total Visitors</div><div class="text-xl font-extrabold">${logs.length}</div></div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border"><div class="text-xs text-slate-500">Countries</div><div class="text-xl font-extrabold">${countries.length || 1}</div></div>
    </div>
    <div class="rounded-2xl bg-white dark:bg-slate-900 border overflow-x-auto">
      <table class="w-full text-left text-xs">
        <thead class="bg-slate-50 dark:bg-slate-800"><tr><th class="p-3">Status</th><th class="p-3">Location & IP</th><th class="p-3">Device / Browser</th><th class="p-3">Source</th><th class="p-3">Time</th><th class="p-3">Action</th></tr></thead>
        <tbody>${logs.slice(0, 50).map((l, i) => {
          const isOnline = (Date.now() - new Date(l.visited_at).getTime()) < 300000;
          return `<tr class="border-t border-slate-100 dark:border-slate-800"><td class="p-3"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isOnline ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">${isOnline ? 'ONLINE' : 'AWAY'}</span></td><td class="p-3"><b>${l.city || 'Unknown'}, ${l.country || 'Unknown'}</b><div class="text-[11px] text-slate-400">${l.ip_address || '0.0.0.0'}</div></td><td class="p-3">${l.device_type} • ${l.browser || 'Chrome'} • ${l.os || 'OS'}</td><td class="p-3">${l.referrer_source}</td><td class="p-3 text-slate-400">${new Date(l.visited_at).toLocaleString()}</td><td class="p-3"><button class="tr-view px-3 py-1 rounded-lg text-white text-xs font-bold" style="background:var(--primary)" data-idx="${i}">👁 View</button></td></tr>`;
        }).join('') || '<tr><td colspan="6" class="p-4 text-center text-slate-400">No traffic logs.</td></tr>'}</tbody>
      </table>
    </div>
    <div id="tr-single-modal" class="mt-4"></div>
  `;
  document.getElementById('tr-ref').addEventListener('click', reloadApp);
  document.getElementById('tr-clr').addEventListener('click', async () => { if (!confirm('Clear all traffic history?')) return; await dbClient.clearTraffic(); adminAlerts.speakAction('Traffic history cleared'); await reloadApp(); });
  document.getElementById('tr-pdf').addEventListener('click', () => {
    if (!window.jspdf) return;
    const { jsPDF } = window.jspdf; const doc = new jsPDF();
    doc.text('Live Traffic Report', 14, 15);
    logs.slice(0, 35).forEach((l, i) => doc.text(`${l.visitor_tag} | ${l.city}, ${l.country} | ${l.ip_address} | ${l.device_type}`, 14, 25 + i * 7));
    doc.save('traffic-report.pdf');
    adminAlerts.speakAction('Traffic PDF exported');
  });
  el.querySelectorAll('.tr-view').forEach(b => b.addEventListener('click', () => {
    const l = logs[Number(b.dataset.idx)]; if (!l) return;
    document.getElementById('tr-single-modal').innerHTML = `
      <div class="p-5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-[var(--primary)] space-y-3 text-xs">
        <div class="flex justify-between font-bold text-sm"><span>Visitor: ${l.visitor_tag}</span><button onclick="this.closest('#tr-single-modal').innerHTML=''" class="text-rose-500">Close ✕</button></div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800"><div class="text-slate-400">LOCATION</div><b>${l.city}, ${l.country}</b></div>
          <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800"><div class="text-slate-400">IP ADDRESS</div><b>${l.ip_address || '0.0.0.0'}</b></div>
          <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800"><div class="text-slate-400">DEVICE / BROWSER</div><b>${l.device_type} • ${l.browser} (${l.os})</b></div>
          <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800"><div class="text-slate-400">REFERRER</div><b>${l.referrer_source}</b></div>
        </div>
        <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800"><b>Landing Page:</b> ${l.landing_page || '/'} • <b>Time:</b> ${new Date(l.visited_at).toLocaleString()}</div>
      </div>
    `;
  }));
}

function renderUsersTab(el) {
  const custs = state.db.customers || [];
  el.innerHTML = `
    <h2 class="font-heading text-2xl font-bold mb-4">Users Management (${custs.length})</h2>
    <input id="usr-search" placeholder="Search users..." class="w-full mb-4 px-4 py-2.5 rounded-xl border bg-white dark:bg-slate-900 text-sm" />
    <div class="rounded-2xl bg-white dark:bg-slate-900 border overflow-x-auto">
      <table class="w-full text-left text-xs">
        <thead class="bg-slate-50 dark:bg-slate-800"><tr><th class="p-3">Name</th><th class="p-3">Email</th><th class="p-3">Phone</th><th class="p-3">Role</th><th class="p-3">Status</th><th class="p-3">Actions</th></tr></thead>
        <tbody>${custs.map(c => `
          <tr class="border-t border-slate-100 dark:border-slate-800 usr-row" data-search="${(c.name + c.email + c.phone).toLowerCase()}">
            <td class="p-3 font-bold">${c.name}</td><td class="p-3">${c.email}</td><td class="p-3">${c.phone || '-'}</td>
            <td class="p-3"><span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold uppercase">${c.role || 'CUSTOMER'}</span></td>
            <td class="p-3"><span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold">${c.status || 'ACTIVE'}</span></td>
            <td class="p-3 flex flex-wrap gap-1.5"><button class="u-view px-2.5 py-1 rounded border" data-id="${c.id}">View</button><button class="u-reset px-2.5 py-1 rounded text-white font-bold" style="background:var(--primary)" data-id="${c.id}">Reset PW</button><button class="u-del px-2.5 py-1 rounded bg-rose-600 text-white font-bold" data-id="${c.id}">Delete</button></td>
          </tr>
        `).join('') || '<tr><td colspan="6" class="p-4 text-center text-slate-400">No users yet.</td></tr>'}</tbody>
      </table>
    </div>
  `;
  document.getElementById('usr-search').addEventListener('input', (e) => { const q = e.target.value.toLowerCase(); el.querySelectorAll('.usr-row').forEach(r => r.style.display = r.dataset.search.includes(q) ? '' : 'none'); });
  el.querySelectorAll('.u-view').forEach(b => b.addEventListener('click', () => { const c = custs.find(x => x.id === b.dataset.id); if (c) alert(`Name: ${c.name}\nEmail: ${c.email}\nPassword: ${c.password_hash}\nTotal Spend: ${c.total_spend}`); }));
  el.querySelectorAll('.u-reset').forEach(b => b.addEventListener('click', async () => { const c = custs.find(x => x.id === b.dataset.id); const np = prompt('Enter new password for ' + c.name); if (!np) return; await dbClient.saveCustomer({ ...c, password_hash: np }); adminAlerts.speakAction('User password updated'); showToast('Password updated!', 'success'); await reloadApp(); }));
  el.querySelectorAll('.u-del').forEach(b => b.addEventListener('click', async () => { if (!confirm('Delete user?')) return; await dbClient.deleteCustomer(b.dataset.id); adminAlerts.speakAction('User deleted'); await reloadApp(); }));
}

function renderChatTab(el) {
  const msgs = state.db.chat_messages || [];
  const sessions = [...new Set([...msgs.map(m => m.session_id), ...(state.db.traffic_logs || []).map(t => t.visitor_tag)])];
  if (!activeChatSession && sessions.length) activeChatSession = sessions[0];
  const currentMsgs = msgs.filter(m => m.session_id === activeChatSession);
  el.innerHTML = `
    <h2 class="font-heading text-2xl font-bold mb-4">Live Chat Support Inbox</h2>
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 h-[520px]">
      <div class="rounded-2xl bg-white dark:bg-slate-900 border p-3 overflow-y-auto space-y-1.5"><div class="text-xs font-bold uppercase text-slate-400 mb-2">Customers & Visitors</div>${sessions.map(sid => `<button class="chat-sess-btn w-full text-left px-3 py-2 rounded-xl text-xs font-semibold ${activeChatSession === sid ? 'text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}" style="${activeChatSession === sid ? 'background:var(--primary)' : ''}" data-sid="${sid}">${sid}</button>`).join('')}</div>
      <div class="md:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border flex flex-col overflow-hidden"><div class="p-3 border-b font-bold text-sm">Chatting with: ${activeChatSession || 'None'}</div><div class="flex-1 overflow-y-auto p-4 space-y-2.5 bg-slate-50 dark:bg-slate-950">${currentMsgs.map(m => `<div class="flex flex-col ${m.sender_role === 'admin' ? 'items-end' : 'items-start'}"><span class="text-[10px] text-slate-400">${m.sender_name}</span><div class="max-w-[75%] px-3 py-2 rounded-xl text-xs ${m.sender_role === 'admin' ? 'text-white' : 'bg-white dark:bg-slate-800 border'}" style="${m.sender_role === 'admin' ? 'background:var(--primary)' : ''}">${m.image_url ? `<img src="${m.image_url}" class="w-40 rounded-lg mb-1" />` : ''}${m.message || ''}</div></div>`).join('')}</div><div class="p-3 border-t flex items-center gap-2"><label class="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 cursor-pointer"><i data-lucide="image" class="w-4 h-4"></i><input id="adm-chat-file" type="file" accept="image/*" class="hidden" /></label><input id="adm-chat-input" placeholder="Reply..." class="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm" /><button id="adm-chat-send" class="px-4 py-2 rounded-xl text-white text-sm font-semibold" style="background:var(--primary)">Send</button></div></div>
    </div>
  `;
  el.querySelectorAll('.chat-sess-btn').forEach(b => b.addEventListener('click', () => { activeChatSession = b.dataset.sid; renderAdminTab(); }));
  document.getElementById('adm-chat-file').addEventListener('change', async (e) => { if (e.target.files[0]) { adminChatImg = await processImageFile(e.target.files[0], 1080); showToast('Image attached', 'info'); } });
  document.getElementById('adm-chat-send').addEventListener('click', async () => { const txt = document.getElementById('adm-chat-input').value.trim(); if (!activeChatSession || (!txt && !adminChatImg)) return; await dbClient.sendChatMessage({ session_id: activeChatSession, sender_role: 'admin', sender_name: 'Admin Support', message: txt, image_url: adminChatImg }); adminChatImg = ''; adminAlerts.speakAction('Reply sent'); await reloadApp(); });
}

function renderReviewsTab(el) {
  const prods = state.db.products || []; const revs = state.db.reviews || [];
  el.innerHTML = `
    <h2 class="font-heading text-2xl font-bold mb-4">Reviews Manager</h2>
    <form id="form-adm-rev" class="p-5 rounded-2xl bg-white dark:bg-slate-900 border grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
      <select id="ar-prod" required class="px-3 py-2.5 rounded-xl border bg-white dark:bg-slate-900 text-sm">${prods.map(p => `<option value="${p.id}">${p.name}</option>`).join('')}</select>
      <input id="ar-name" required placeholder="Reviewer Name" class="px-3 py-2.5 rounded-xl border bg-transparent text-sm" />
      <select id="ar-stars" class="px-3 py-2.5 rounded-xl border bg-white dark:bg-slate-900 text-sm"><option value="5">★★★★★ (5 Stars)</option><option value="4">★★★★ (4 Stars)</option><option value="3">★★★ (3 Stars)</option><option value="2">★★ (2 Stars)</option><option value="1">★ (1 Star)</option></select>
      <div class="flex gap-2 items-center"><input id="ar-img" placeholder="Review Image URL" class="flex-1 px-3 py-2.5 rounded-xl border bg-transparent text-xs" /><label class="px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer shrink-0">Choose File<input id="ar-file" type="file" accept="image/*" class="hidden" /></label></div>
      <textarea id="ar-msg" required rows="2" placeholder="Write review message..." class="sm:col-span-2 px-3 py-2.5 rounded-xl border bg-transparent text-sm"></textarea>
      <button type="submit" class="sm:col-span-2 py-2.5 rounded-xl text-white font-bold text-sm" style="background:var(--primary)">Publish Review</button>
    </form>
    <div class="space-y-2">${revs.map(r => `<div class="p-3 rounded-xl bg-white dark:bg-slate-900 border text-xs flex justify-between"><div><b>${r.reviewer_name}</b> (${'★'.repeat(r.rating)}): ${r.message}</div>${r.image_url ? `<img src="${r.image_url}" class="w-10 h-10 rounded object-cover" />` : ''}</div>`).join('')}</div>
  `;
  document.getElementById('ar-file').addEventListener('change', async (e) => { if (e.target.files[0]) { document.getElementById('ar-img').value = await processImageFile(e.target.files[0], 1080); showToast('Image selected!', 'success'); } });
  document.getElementById('form-adm-rev').addEventListener('submit', async (e) => { e.preventDefault(); await dbClient.saveReview({ product_id: document.getElementById('ar-prod').value, reviewer_name: document.getElementById('ar-name').value.trim(), rating: document.getElementById('ar-stars').value, message: document.getElementById('ar-msg').value.trim(), image_url: document.getElementById('ar-img').value.trim(), is_admin_review: true }); adminAlerts.speakAction('Review published successfully'); showToast('Review published!', 'success'); await reloadApp(); });
}

function renderBannersTab(el) {
  const s = state.db.settings;
  const slides = [...(s.hero_slides || [])];
  const sales = [...(s.sale_banners || (s.sale_banner?.title ? [s.sale_banner] : []))];
  const ab = s.announcement_bar || {}; const wo = s.weekly_offer || {}; const hs = s.hero_settings || {};

  el.innerHTML = `
    <h2 class="font-heading text-2xl font-bold mb-4">Announcement, Weekly Offer, Multi-Hero & Multi-Sale Banners</h2>
    <div class="space-y-5">
      <form id="form-ann-bar" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-3">
        <div class="flex justify-between"><h3 class="font-bold text-sm">Top Announcement Bar</h3><label class="text-xs font-bold"><input id="ab-en" type="checkbox" ${ab.enabled !== false ? 'checked' : ''} /> Enabled</label></div>
        <input id="ab-txt" value="${ab.text || ''}" class="w-full px-3 py-2 rounded-xl border bg-transparent text-sm" />
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs"><div>BG<input id="ab-bg" type="color" value="${ab.bg_color || '#0f766e'}" class="w-full h-9 rounded mt-1" /></div><div>Text<input id="ab-fg" type="color" value="${ab.text_color || '#ffffff'}" class="w-full h-9 rounded mt-1" /></div><div>Opacity<input id="ab-op" type="range" min="0.2" max="1" step="0.05" value="${ab.opacity ?? 1}" class="w-full mt-2" /></div><div>Speed (sec)<input id="ab-spd" type="number" min="6" max="60" value="${ab.speed || 22}" class="w-full px-2 py-1.5 rounded border mt-1 bg-transparent" /></div></div>
        <button type="submit" class="px-5 py-2 rounded-xl text-white font-bold text-xs" style="background:var(--primary)">Save Announcement</button>
      </form>

      <form id="form-wo-edit" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-3">
        <div class="flex justify-between"><h3 class="font-bold text-sm">Weekly Offer Timer</h3><label class="text-xs font-bold"><input id="wo-en" type="checkbox" ${wo.enabled !== false ? 'checked' : ''} /> Enabled</label></div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3"><input id="wo-title" value="${wo.title || 'WEEKLY OFFER'}" class="px-3 py-2 rounded-xl border bg-transparent text-sm" /><input id="wo-end" type="datetime-local" value="${(wo.end_time || '2026-12-31T23:59').slice(0, 16)}" class="px-3 py-2 rounded-xl border bg-transparent text-sm" /><input id="wo-sub" value="${wo.subtitle || 'Or Till The Stock Last'}" class="px-3 py-2 rounded-xl border bg-transparent text-sm" /></div>
        <button type="submit" class="px-5 py-2 rounded-xl text-white font-bold text-xs" style="background:var(--primary)">Save Weekly Offer</button>
      </form>

      <!-- Multi Hero Banners -->
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-3">
        <div class="flex justify-between items-center"><h3 class="font-bold text-sm">Hero Banners (${slides.length})</h3><div class="flex items-center gap-2 text-xs">Interval (s): <input id="hs-int" type="number" min="2" max="30" value="${hs.interval_sec || 5}" class="w-16 px-2 py-1 rounded border bg-transparent" /><button id="hs-int-save" class="px-3 py-1 rounded bg-slate-200 dark:bg-slate-800 font-bold">Save</button></div></div>
        <form id="form-add-hero" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input id="hs-title" required placeholder="New Hero Title" class="px-3 py-2 rounded-xl border bg-transparent text-xs" />
          <input id="hs-sub" placeholder="Subtitle" class="px-3 py-2 rounded-xl border bg-transparent text-xs" />
          <div class="flex gap-1"><input id="hs-img" required placeholder="Hero Image URL" class="flex-1 px-3 py-2 rounded-xl border bg-transparent text-xs" /><label class="px-3 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer">Choose File<input id="hs-file" type="file" accept="image/*" class="hidden" /></label></div>
          <button type="submit" class="py-2 rounded-xl text-white font-bold text-xs" style="background:var(--primary)">+ Add Hero Banner</button>
        </form>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${slides.map((sl, i) => `<div class="p-2 rounded-xl border flex items-center justify-between gap-2 text-xs"><div class="flex items-center gap-2 min-w-0"><img src="${sl.image}" class="w-14 h-10 rounded object-cover" /><span class="font-bold truncate">${sl.title}</span></div><button class="hs-del px-2 py-1 rounded bg-rose-100 text-rose-700 font-bold" data-idx="${i}">Del</button></div>`).join('')}</div>
      </div>

      <!-- Multi Sale Banners -->
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-3">
        <h3 class="font-bold text-sm">Sale Banners (${sales.length})</h3>
        <form id="form-add-sale" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input id="sb-title" required placeholder="Sale Banner Title" class="px-3 py-2 rounded-xl border bg-transparent text-xs" />
          <input id="sb-sub" placeholder="Sale Subtitle" class="px-3 py-2 rounded-xl border bg-transparent text-xs" />
          <div class="flex gap-1"><input id="sb-img" placeholder="Sale Image URL" class="flex-1 px-3 py-2 rounded-xl border bg-transparent text-xs" /><label class="px-3 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer">Choose File<input id="sb-file" type="file" accept="image/*" class="hidden" /></label></div>
          <button type="submit" class="py-2 rounded-xl text-white font-bold text-xs" style="background:var(--primary)">+ Add Sale Banner</button>
        </form>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${sales.map((sb, i) => `<div class="p-2 rounded-xl border flex items-center justify-between gap-2 text-xs"><div class="flex items-center gap-2 min-w-0">${sb.image ? `<img src="${sb.image}" class="w-14 h-10 rounded object-cover" />` : ''}<span class="font-bold truncate">${sb.title}</span></div><button class="sb-del px-2 py-1 rounded bg-rose-100 text-rose-700 font-bold" data-idx="${i}">Del</button></div>`).join('')}</div>
      </div>
    </div>
  `;

  document.getElementById('form-ann-bar').addEventListener('submit', async (e) => { e.preventDefault(); await dbClient.updateSettings({ announcement_bar: { enabled: document.getElementById('ab-en').checked, text: document.getElementById('ab-txt').value, bg_color: document.getElementById('ab-bg').value, text_color: document.getElementById('ab-fg').value, opacity: Number(document.getElementById('ab-op').value), speed: Number(document.getElementById('ab-spd').value || 22) } }); adminAlerts.speakAction('Announcement bar updated'); await reloadApp(); });
  document.getElementById('form-wo-edit').addEventListener('submit', async (e) => { e.preventDefault(); await dbClient.updateSettings({ weekly_offer: { enabled: document.getElementById('wo-en').checked, title: document.getElementById('wo-title').value, end_time: document.getElementById('wo-end').value, subtitle: document.getElementById('wo-sub').value } }); adminAlerts.speakAction('Weekly offer updated'); await reloadApp(); });
  document.getElementById('hs-file').addEventListener('change', async (e) => { if (e.target.files[0]) document.getElementById('hs-img').value = await processImageFile(e.target.files[0], 1080); });
  document.getElementById('sb-file').addEventListener('change', async (e) => { if (e.target.files[0]) document.getElementById('sb-img').value = await processImageFile(e.target.files[0], 1080); });
  document.getElementById('hs-int-save').addEventListener('click', async () => { await dbClient.updateSettings({ hero_settings: { ...hs, interval_sec: Number(document.getElementById('hs-int').value || 5) } }); adminAlerts.speakAction('Hero timing saved'); await reloadApp(); });
  document.getElementById('form-add-hero').addEventListener('submit', async (e) => { e.preventDefault(); slides.push({ title: document.getElementById('hs-title').value, subtitle: document.getElementById('hs-sub').value, cta: 'Shop Now', image: document.getElementById('hs-img').value }); await dbClient.updateSettings({ hero_slides: slides }); adminAlerts.speakAction('Hero banner added'); await reloadApp(); });
  el.querySelectorAll('.hs-del').forEach(b => b.addEventListener('click', async () => { slides.splice(Number(b.dataset.idx), 1); await dbClient.updateSettings({ hero_slides: slides }); adminAlerts.speakAction('Hero banner removed'); await reloadApp(); }));
  document.getElementById('form-add-sale').addEventListener('submit', async (e) => { e.preventDefault(); sales.push({ title: document.getElementById('sb-title').value, subtitle: document.getElementById('sb-sub').value, badge: 'SALE', cta: 'Shop Deal', image: document.getElementById('sb-img').value }); await dbClient.updateSettings({ sale_banners: sales }); adminAlerts.speakAction('Sale banner added'); await reloadApp(); });
  el.querySelectorAll('.sb-del').forEach(b => b.addEventListener('click', async () => { sales.splice(Number(b.dataset.idx), 1); await dbClient.updateSettings({ sale_banners: sales }); adminAlerts.speakAction('Sale banner removed'); await reloadApp(); }));
}

function renderSectionsTab(el) {
  const s = state.db.settings;
  const order = [...(s.sections_order || ['hero', 'categories', 'main_categories', 'weekly_offer', 'featured_products', 'catalog', 'affiliate_products', 'partners', 'sale_banner'])];
  const customs = [...(s.custom_sections || [])];

  el.innerHTML = `
    <h2 class="font-heading text-2xl font-bold mb-4">Section Order & Custom Section Builder</h2>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="space-y-2">
        <h3 class="font-bold text-sm">Storefront Sections (Move Up / Down)</h3>
        ${order.map((sec, idx) => {
          const cs = customs.find(x => x.id === sec);
          return `<div class="p-3 rounded-xl bg-white dark:bg-slate-900 border flex items-center justify-between gap-2"><span class="font-bold text-xs uppercase">${cs ? `Custom: ${cs.title}` : sec.replace(/_/g, ' ')}</span><div class="flex gap-1.5"><button class="sec-up px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-xs font-bold" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button><button class="sec-dn px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-xs font-bold" data-idx="${idx}" ${idx === order.length - 1 ? 'disabled' : ''}>↓</button>${cs ? `<button class="sec-del px-2 py-1 rounded bg-rose-100 text-rose-700 text-xs font-bold" data-id="${cs.id}">Del</button>` : ''}</div></div>`;
        }).join('')}
      </div>
      <form id="form-new-sec" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-3 h-fit">
        <h3 class="font-bold text-sm">+ Add New Custom Section</h3>
        <input id="cs-title" required placeholder="Section Title" class="w-full px-3 py-2 rounded-xl border bg-transparent text-sm" />
        <input id="cs-sub" placeholder="Subtitle / Description" class="w-full px-3 py-2 rounded-xl border bg-transparent text-sm" />
        <div class="grid grid-cols-2 gap-2"><input id="cs-badge" placeholder="Badge (e.g. NEW)" class="px-3 py-2 rounded-xl border bg-transparent text-xs" /><input id="cs-cta" placeholder="Button Text (e.g. Explore)" class="px-3 py-2 rounded-xl border bg-transparent text-xs" /></div>
        <div class="grid grid-cols-2 gap-2"><input id="cs-link" placeholder="Button Link (#sec-catalog)" class="px-3 py-2 rounded-xl border bg-transparent text-xs" /><input id="cs-bg" type="color" value="#0f766e" class="w-full h-9 rounded-xl" /></div>
        <div class="flex gap-2"><input id="cs-img" placeholder="Background Image URL" class="flex-1 px-3 py-2 rounded-xl border bg-transparent text-xs" /><label class="px-3 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer">Choose File<input id="cs-file" type="file" accept="image/*" class="hidden" /></label></div>
        <button type="submit" class="w-full py-2.5 rounded-xl text-white font-bold text-sm" style="background:var(--primary)">Create & Add Section</button>
      </form>
    </div>
  `;

  document.getElementById('cs-file').addEventListener('change', async (e) => { if (e.target.files[0]) document.getElementById('cs-img').value = await processImageFile(e.target.files[0], 1080); });
  document.getElementById('form-new-sec').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = 'custom_' + Date.now();
    customs.push({ id, title: document.getElementById('cs-title').value, subtitle: document.getElementById('cs-sub').value, badge: document.getElementById('cs-badge').value, cta_text: document.getElementById('cs-cta').value, cta_link: document.getElementById('cs-link').value, bg_color: document.getElementById('cs-bg').value, image: document.getElementById('cs-img').value });
    order.push(id);
    await dbClient.updateSettings({ custom_sections: customs, sections_order: order });
    adminAlerts.speakAction('New custom section added'); showToast('Section added!', 'success'); await reloadApp();
  });
  el.querySelectorAll('.sec-up').forEach(b => b.addEventListener('click', async () => { const i = Number(b.dataset.idx); [order[i - 1], order[i]] = [order[i], order[i - 1]]; await dbClient.updateSettings({ sections_order: order }); adminAlerts.speakAction('Section moved up'); await reloadApp(); }));
  el.querySelectorAll('.sec-dn').forEach(b => b.addEventListener('click', async () => { const i = Number(b.dataset.idx); [order[i + 1], order[i]] = [order[i], order[i + 1]]; await dbClient.updateSettings({ sections_order: order }); adminAlerts.speakAction('Section moved down'); await reloadApp(); }));
  el.querySelectorAll('.sec-del').forEach(b => b.addEventListener('click', async () => { const id = b.dataset.id; await dbClient.updateSettings({ custom_sections: customs.filter(x => x.id !== id), sections_order: order.filter(x => x !== id) }); adminAlerts.speakAction('Custom section deleted'); await reloadApp(); }));
}

function renderThemesTab(el) {
  const s = state.db.settings;
  const card = (t) => `<button class="theme-pick p-2.5 rounded-2xl bg-white dark:bg-slate-900 border-2 ${s.theme_id === t.id ? 'border-amber-500' : 'border-slate-200 dark:border-slate-800'} text-left" data-tid="${t.id}"><div class="h-10 rounded-xl mb-1.5" style="background:${t.gradient}"></div><div class="flex gap-1 mb-1"><span class="w-3 h-3 rounded-full" style="background:${t.primary}"></span><span class="w-3 h-3 rounded-full" style="background:${t.secondary}"></span><span class="w-3 h-3 rounded-full" style="background:${t.accent}"></span></div><div class="font-bold text-xs truncate">${t.name}</div></button>`;
  el.innerHTML = `
    <div class="flex items-center justify-between mb-4"><h2 class="font-heading text-2xl font-bold">40 Multi-Color Themes & 40 Fonts</h2><button id="adm-dark-toggle" class="px-4 py-2 rounded-xl bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950 text-xs font-bold">Toggle ${s.dark_mode ? 'Light' : 'Dark'} Mode</button></div>
    <h3 class="font-bold text-sm uppercase text-slate-400 mb-2">40 Trending Fonts (Click for Instant Live Update)</h3>
    <div class="flex flex-wrap gap-2 mb-6">${FONTS.map(f => `<button class="font-pick px-3 py-1.5 rounded-xl text-xs font-semibold border ${s.font_family === f ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-white dark:bg-slate-900'}" style="font-family:'${f}',sans-serif" data-font="${f}">${f}</button>`).join('')}</div>
    <h3 class="font-bold text-sm uppercase text-slate-400 mb-2">20 Multi-Color Gradient Themes</h3>
    <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 mb-6">${GRADIENT_THEMES.map(card).join('')}</div>
    <h3 class="font-bold text-sm uppercase text-slate-400 mb-2">20 5-Color Plain Contrast Themes</h3>
    <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">${PLAIN_THEMES.map(card).join('')}</div>
  `;
  document.getElementById('adm-dark-toggle').addEventListener('click', async () => { await dbClient.updateSettings({ dark_mode: !s.dark_mode }); adminAlerts.speakAction('Display mode switched'); await reloadApp(); });
  el.querySelectorAll('.theme-pick').forEach(b => b.addEventListener('click', async () => { await dbClient.updateSettings({ theme_id: b.dataset.tid }); adminAlerts.speakAction('Theme applied'); showToast('Theme applied!', 'success'); await reloadApp(); }));
  el.querySelectorAll('.font-pick').forEach(b => b.addEventListener('click', async () => { await dbClient.updateSettings({ font_family: b.dataset.font }); adminAlerts.speakAction(`Font changed to ${b.dataset.font}`); showToast(`Font: ${b.dataset.font}`, 'success'); await reloadApp(); }));
}

const ANIMS_15 = [
  'anim-fade-up', 'anim-fade-down', 'anim-zoom-in', 'anim-zoom-out', 'anim-slide-left',
  'anim-slide-right', 'anim-bounce-pop', 'anim-flip-in', 'anim-rotate-in', 'anim-blur-in',
  'anim-float-gentle', 'anim-elastic-pop', 'anim-swing-in', 'anim-roll-in', 'anim-scale-up'
];

function renderCssTab(el) {
  const s = state.db.settings; const c = s.copy_settings || {}; const cs = s.cat_settings || {};
  const secAnims = s.section_animations || {};
  const order = s.sections_order || ['hero', 'categories', 'main_categories', 'weekly_offer', 'featured_products', 'catalog', 'affiliate_products', 'partners', 'sale_banner'];

  el.innerHTML = `
    <h2 class="font-heading text-2xl font-bold mb-4">CSS Animations (15 Presets Per Section) & Category Slider</h2>
    <form id="form-css-copy" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-4 max-w-3xl">
      <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><label class="text-xs font-bold">Circle Size (px)</label><input id="cs-size" type="number" min="56" max="140" value="${cs.circle_size || 88}" class="w-full mt-1 px-3 py-1.5 rounded-lg border bg-transparent text-sm" /></div>
        <div><label class="text-xs font-bold">Scroll Speed (sec)</label><input id="cs-speed" type="number" min="6" max="80" value="${cs.scroll_speed || 28}" class="w-full mt-1 px-3 py-1.5 rounded-lg border bg-transparent text-sm" /></div>
        <div><label class="text-xs font-bold">Scroll Direction</label><select id="cs-dir" class="w-full mt-1 px-3 py-1.5 rounded-lg border bg-white dark:bg-slate-900 text-sm"><option value="left" ${cs.scroll_direction !== 'right' ? 'selected' : ''}>Right → Left</option><option value="right" ${cs.scroll_direction === 'right' ? 'selected' : ''}>Left → Right</option></select></div>
      </div>

      <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-2">
        <div class="text-xs font-bold uppercase text-slate-500">Per-Section Animation (15 Animations)</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          ${order.map(sec => `
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="font-bold uppercase truncate">${sec.replace(/_/g, ' ')}</span>
              <select class="sec-anim-sel px-2 py-1.5 rounded-lg border bg-white dark:bg-slate-900" data-sec="${sec}">
                ${ANIMS_15.map(a => `<option value="${a}" ${(secAnims[sec] || s.animation_style || 'anim-fade-up') === a ? 'selected' : ''}>${a.replace('anim-', '')}</option>`).join('')}
              </select>
            </div>
          `).join('')}
        </div>
      </div>

      <input id="cp-hero" value="${c.hero_heading || ''}" placeholder="Hero Heading" class="w-full px-3 py-2 rounded-xl border bg-transparent text-sm" />
      <input id="cp-cat-h" value="${c.categories_heading || ''}" placeholder="Categories Heading" class="w-full px-3 py-2 rounded-xl border bg-transparent text-sm" />
      <input id="cp-pro-h" value="${c.catalog_heading || ''}" placeholder="Catalog Heading" class="w-full px-3 py-2 rounded-xl border bg-transparent text-sm" />
      <textarea id="cp-foot" rows="2" placeholder="Footer Copy" class="w-full px-3 py-2 rounded-xl border bg-transparent text-sm">${c.footer_text || ''}</textarea>
      <button type="submit" class="px-6 py-2.5 rounded-xl text-white font-bold text-sm" style="background:var(--primary)">Apply All Animations & Copy</button>
    </form>
  `;
  document.getElementById('form-css-copy').addEventListener('submit', async (e) => {
    e.preventDefault();
    const newSecAnims = {};
    el.querySelectorAll('.sec-anim-sel').forEach(sel => { newSecAnims[sel.dataset.sec] = sel.value; });
    await dbClient.updateSettings({
      section_animations: newSecAnims,
      cat_settings: { circle_size: Number(document.getElementById('cs-size').value || 88), scroll_speed: Number(document.getElementById('cs-speed').value || 28), scroll_direction: document.getElementById('cs-dir').value },
      copy_settings: { ...c, hero_heading: document.getElementById('cp-hero').value, categories_heading: document.getElementById('cp-cat-h').value, catalog_heading: document.getElementById('cp-pro-h').value, footer_text: document.getElementById('cp-foot').value }
    });
    adminAlerts.speakAction('Section animations and slider settings updated'); showToast('Updated!', 'success'); await reloadApp();
  });
}

function renderBrainTab(el) {
  const s = state.db.settings; const ci = s.contact_info || {};
  el.innerHTML = `
    <h2 class="font-heading text-2xl font-bold mb-4">Central Brain</h2>
    <form id="form-brain" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-3 max-w-2xl">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3"><input id="br-name" value="${s.store_name}" placeholder="Store Name" class="px-3 py-2 rounded-xl border bg-transparent text-sm" /><select id="br-curr" class="px-3 py-2 rounded-xl border bg-white dark:bg-slate-900 text-sm">${CURRENCIES.map(c => `<option value="${c.code}" ${s.currency === c.code ? 'selected' : ''}>${c.label}</option>`).join('')}</select></div>
      <div class="flex gap-2"><input id="br-logo" value="${s.logo_url || ''}" placeholder="Logo URL" class="flex-1 px-3 py-2 rounded-xl border bg-transparent text-sm" /><label class="px-3 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer">Choose File<input id="br-logo-file" type="file" accept="image/*" class="hidden" /></label></div>
      <input id="br-wa" value="${s.whatsapp_number}" placeholder="WhatsApp Number" class="w-full px-3 py-2 rounded-xl border bg-transparent text-sm" />
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2"><input id="br-cphone" value="${ci.phone || ''}" placeholder="Contact Phone" class="px-3 py-2 rounded-xl border bg-transparent text-xs" /><input id="br-cemail" value="${ci.email || ''}" placeholder="Contact Email" class="px-3 py-2 rounded-xl border bg-transparent text-xs" /><input id="br-caddr" value="${ci.address || ''}" placeholder="Address" class="px-3 py-2 rounded-xl border bg-transparent text-xs" /></div>
      <textarea id="br-wa-tpl" rows="4" class="w-full px-3 py-2 rounded-xl border bg-transparent text-xs font-mono">${s.whatsapp_template}</textarea>
      <button type="submit" class="px-6 py-2.5 rounded-xl text-white font-bold text-sm" style="background:var(--primary)">Save Central Brain</button>
    </form>
  `;
  document.getElementById('br-logo-file').addEventListener('change', async (e) => { if (e.target.files[0]) document.getElementById('br-logo').value = await processImageFile(e.target.files[0], 512); });
  document.getElementById('form-brain').addEventListener('submit', async (e) => {
    e.preventDefault();
    const curr = CURRENCIES.find(c => c.code === document.getElementById('br-curr').value) || CURRENCIES[0];
    await dbClient.updateSettings({ store_name: document.getElementById('br-name').value.trim(), logo_url: document.getElementById('br-logo').value.trim(), currency: curr.code, currency_symbol: curr.symbol, exchange_rate: curr.rate, whatsapp_number: document.getElementById('br-wa').value.trim(), whatsapp_template: document.getElementById('br-wa-tpl').value, contact_info: { phone: document.getElementById('br-cphone').value, email: document.getElementById('br-cemail').value, address: document.getElementById('br-caddr').value } });
    adminAlerts.speakAction('Central brain settings saved'); showToast('Saved!', 'success'); await reloadApp();
  });
}

function renderAssignStoreTab(el) {
  const stores = state.db.assigned_stores || [];
  el.innerHTML = `
    <h2 class="font-heading text-2xl font-bold mb-2">Assign New Store (Multi-Tenant)</h2>
    <p class="text-xs text-slate-500 mb-4">Create a store link for any person with their own email, password, and feature permissions.</p>
    <form id="form-assign-store" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-3 max-w-2xl mb-6">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input id="as-name" required placeholder="Store Name (e.g. Ali Shoes)" class="px-3 py-2 rounded-xl border bg-transparent text-sm" />
        <input id="as-slug" required placeholder="Store URL Slug (e.g. ali-shoes)" class="px-3 py-2 rounded-xl border bg-transparent text-sm" />
        <input id="as-email" required type="email" placeholder="Owner Email" class="px-3 py-2 rounded-xl border bg-transparent text-sm" />
        <div class="relative"><input id="as-pass" required type="password" placeholder="Owner Password" class="w-full px-3 py-2 pr-10 rounded-xl border bg-transparent text-sm" /><button type="button" class="pw-eye-btn absolute right-3 top-1/2 -translate-y-1/2 text-sm" data-target="as-pass">👁</button></div>
      </div>
      <div class="text-xs font-bold pt-1">Enable / Disable Features for this Store:</div>
      <div class="flex flex-wrap gap-3 text-xs">
        ${['chat', 'weekly_offer', 'affiliate', 'reviews', 'themes', 'traffic', 'reports'].map(f => `<label class="flex items-center gap-1.5 font-semibold"><input type="checkbox" class="as-feat" value="${f}" checked /> ${f.replace('_', ' ').toUpperCase()}</label>`).join('')}
      </div>
      <button type="submit" class="px-6 py-2.5 rounded-xl text-white font-bold text-sm" style="background:var(--primary)">Create & Assign Store</button>
    </form>
    <div class="space-y-2.5">${stores.map(st => {
      const url = `${window.location.origin}/?store=${st.slug}`;
      return `<div class="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border flex flex-wrap items-center justify-between gap-2 text-xs"><div><b>${st.store_name}</b> (${st.owner_email})<div class="text-slate-400">${url}</div></div><div class="flex gap-2"><button class="as-copy px-3 py-1 rounded-lg bg-indigo-100 text-indigo-700 font-bold" data-url="${url}">Copy Link</button><button class="as-del px-3 py-1 rounded-lg bg-rose-100 text-rose-700 font-bold" data-id="${st.id}">Remove</button></div></div>`;
    }).join('') || '<p class="text-xs text-slate-400">No assigned stores yet.</p>'}</div>
  `;
  document.getElementById('form-assign-store').addEventListener('submit', async (e) => {
    e.preventDefault();
    const feats = {};
    el.querySelectorAll('.as-feat').forEach(cb => { feats[cb.value] = cb.checked; });
    await dbClient.saveAssignedStore({ store_name: document.getElementById('as-name').value.trim(), slug: document.getElementById('as-slug').value.trim(), owner_email: document.getElementById('as-email').value.trim(), owner_password: document.getElementById('as-pass').value, features: feats });
    adminAlerts.speakAction('New store assigned successfully'); showToast('Store assigned!', 'success'); await reloadApp();
  });
  el.querySelectorAll('.as-copy').forEach(b => b.addEventListener('click', () => { navigator.clipboard?.writeText(b.dataset.url); showToast('Store link copied!', 'success'); }));
  el.querySelectorAll('.as-del').forEach(b => b.addEventListener('click', async () => { await dbClient.deleteAssignedStore(b.dataset.id); adminAlerts.speakAction('Assigned store removed'); await reloadApp(); }));
}

function renderSecretTab(el) {
  const s = state.db.settings; const custs = state.db.customers || [];
  el.innerHTML = `
    <h2 class="font-heading text-2xl font-bold mb-4">Secret Room & Demo Data</h2>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <form id="form-sec-admin" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-3"><h3 class="font-bold text-sm">Change Admin Credentials</h3><input id="sec-adm-email" type="email" value="${s.admin_email}" class="w-full px-3 py-2 rounded-xl border bg-transparent text-sm" /><div class="relative"><input id="sec-adm-pass" type="password" value="${s.admin_password}" class="w-full px-3 py-2 pr-10 rounded-xl border bg-transparent text-sm" /><button type="button" class="pw-eye-btn absolute right-3 top-1/2 -translate-y-1/2 text-sm" data-target="sec-adm-pass">👁</button></div><button type="submit" class="px-4 py-2 rounded-xl text-white font-bold text-xs" style="background:var(--primary)">Update Admin Login</button></form>
      <form id="form-sec-user" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-3"><h3 class="font-bold text-sm">Change Customer Password</h3><select id="sec-u-id" class="w-full px-3 py-2 rounded-xl border bg-white dark:bg-slate-900 text-sm">${custs.map(c => `<option value="${c.id}">${c.name} (${c.email})</option>`).join('')}</select><div class="relative"><input id="sec-u-pass" type="password" required placeholder="New Password" class="w-full px-3 py-2 pr-10 rounded-xl border bg-transparent text-sm" /><button type="button" class="pw-eye-btn absolute right-3 top-1/2 -translate-y-1/2 text-sm" data-target="sec-u-pass">👁</button></div><button type="submit" class="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs">Update User Password</button></form>
      <div class="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-slate-900 border space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="font-bold text-base">Custom Demo Data Generator & Reset</h3>
          <button type="button" id="btn-auto-demo" class="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">⚡ Auto-Set Recommended</button>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div><label class="font-bold">Categories</label><input id="dm-cats" type="number" min="1" max="15" value="4" class="w-full mt-1 px-3 py-2 rounded-xl border bg-transparent" /></div>
          <div><label class="font-bold">Products</label><input id="dm-prods" type="number" min="1" max="50" value="10" class="w-full mt-1 px-3 py-2 rounded-xl border bg-transparent" /></div>
          <div><label class="font-bold">Hero Banners</label><input id="dm-hero" type="number" min="1" max="10" value="3" class="w-full mt-1 px-3 py-2 rounded-xl border bg-transparent" /></div>
          <div><label class="font-bold">Sale Banners</label><input id="dm-sale" type="number" min="1" max="10" value="2" class="w-full mt-1 px-3 py-2 rounded-xl border bg-transparent" /></div>
          <div><label class="font-bold">Orders</label><input id="dm-ords" type="number" min="0" max="25" value="3" class="w-full mt-1 px-3 py-2 rounded-xl border bg-transparent" /></div>
          <div><label class="font-bold">Reviews</label><input id="dm-revs" type="number" min="0" max="30" value="6" class="w-full mt-1 px-3 py-2 rounded-xl border bg-transparent" /></div>
        </div>
        <div class="flex flex-wrap gap-3">
          <button id="btn-load-demo" class="px-5 py-2.5 rounded-xl text-white font-bold text-sm" style="background:var(--primary)">Load Custom Demo Data</button>
          <button id="btn-clear-db" class="px-5 py-2.5 rounded-xl bg-rose-600 text-white font-bold text-sm">Clear All Store Data</button>
        </div>
      </div>
    </div>
  `;
  document.getElementById('form-sec-admin').addEventListener('submit', async (e) => { e.preventDefault(); await dbClient.updateSettings({ admin_email: document.getElementById('sec-adm-email').value.trim(), admin_password: document.getElementById('sec-adm-pass').value }); adminAlerts.speakAction('Admin credentials changed successfully'); showToast('Updated!', 'success'); });
  document.getElementById('form-sec-user').addEventListener('submit', async (e) => { e.preventDefault(); const cust = custs.find(c => c.id === document.getElementById('sec-u-id').value); if (!cust) return; await dbClient.saveCustomer({ ...cust, password_hash: document.getElementById('sec-u-pass').value }); adminAlerts.speakAction('Customer password changed'); showToast('Updated!', 'success'); await reloadApp(); });
  document.getElementById('btn-auto-demo').addEventListener('click', () => {
    document.getElementById('dm-cats').value = 5; document.getElementById('dm-prods').value = 12;
    document.getElementById('dm-hero').value = 3; document.getElementById('dm-sale').value = 2;
    document.getElementById('dm-ords').value = 4; document.getElementById('dm-revs').value = 8;
    adminAlerts.speakAction('Recommended quantities set');
  });
  document.getElementById('btn-load-demo').addEventListener('click', async () => {
    const counts = {
      catsCount: Number(document.getElementById('dm-cats').value || 4),
      prodsCount: Number(document.getElementById('dm-prods').value || 10),
      heroCount: Number(document.getElementById('dm-hero').value || 3),
      saleCount: Number(document.getElementById('dm-sale').value || 2),
      ordersCount: Number(document.getElementById('dm-ords').value || 3),
      reviewsCount: Number(document.getElementById('dm-revs').value || 6)
    };
    await dbClient.loadDemoData(counts);
    adminAlerts.speakAction(`Loaded ${counts.prodsCount} demo products and banners`);
    showToast('Custom Demo Data loaded!', 'success'); await reloadApp();
  });
  document.getElementById('btn-clear-db').addEventListener('click', async () => { if (!confirm('Clear ALL data?')) return; await dbClient.clearAllData(); adminAlerts.speakAction('All store data cleared'); showToast('Cleared!', 'info'); await reloadApp(); });
}

function renderHelpTab(el) {
  el.innerHTML = `
    <h2 class="font-heading text-2xl font-bold mb-4">Admin Help & Image Size Guide</h2>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-2">
        <h3 class="font-bold text-base" style="color:var(--primary)">Recommended Image Sizes</h3>
        <ul class="space-y-1.5 text-slate-600 dark:text-slate-300">
          <li><b>Hero Slider Banner:</b> 1920 × 700 px (Landscape)</li>
          <li><b>Sale Banner:</b> 1400 × 450 px (Wide Landscape)</li>
          <li><b>Main Category Card (L1):</b> 800 × 600 px</li>
          <li><b>3rd-Level Circle Category (L3):</b> 400 × 400 px (Square)</li>
          <li><b>Product Images:</b> 1080 × 1080 px max (Auto-resized on upload)</li>
          <li><b>Store Logo:</b> 512 × 512 px (PNG/WebP)</li>
        </ul>
      </div>
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-2">
        <h3 class="font-bold text-base" style="color:var(--primary)">Tab-by-Tab Quick Guide</h3>
        <ul class="space-y-1.5 text-slate-600 dark:text-slate-300">
          <li><b>Categories:</b> Create L1 (Main), L2 (Sub), and L3 (Circle) and assign parents.</li>
          <li><b>Products:</b> Pick L1 → L2 auto-filters → L3 auto-filters. Click any image to set Cover.</li>
          <li><b>Featured / Unfeatured:</b> Reorder featured items with ↑ ↓ arrows.</li>
          <li><b>Banners & Offer:</b> Set Top Announcement Bar, Weekly Offer countdown, and Hero speed.</li>
          <li><b>Assign Store:</b> Create ?store=slug links with custom owner login & feature toggles.</li>
          <li><b>Voice & Ring:</b> Keep ON in Reports tab so every alert speaks & rings live.</li>
        </ul>
      </div>
    </div>
  `;
}
