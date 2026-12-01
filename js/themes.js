// 40 Multi-Color Themes (20 5-Color Gradients + 20 5-Color Plain Contrast) + 40 Trending Fonts

export const GRADIENT_THEMES = [
  { id: 'grad-aurora-5', name: 'Aurora Prism', primary: '#0f766e', secondary: '#0284c7', accent: '#f59e0b', surface: '#f0fdfa', footerBg: 'linear-gradient(135deg,#042f2e,#0f766e,#0369a1,#1e1b4b)', gradient: 'linear-gradient(135deg,#0f766e 0%,#0d9488 25%,#0284c7 55%,#4f46e5 80%,#f59e0b 100%)' },
  { id: 'grad-sunset-5', name: 'Tropical Sunset', primary: '#ea580c', secondary: '#db2777', accent: '#facc15', surface: '#fff7ed', footerBg: 'linear-gradient(135deg,#451a03,#9a3412,#9d174d,#4c1d95)', gradient: 'linear-gradient(135deg,#f59e0b 0%,#ea580c 25%,#e11d48 55%,#9333ea 80%,#4f46e5 100%)' },
  { id: 'grad-royal-5', name: 'Royal Nebula', primary: '#4338ca', secondary: '#9333ea', accent: '#22d3ee', surface: '#eef2ff', footerBg: 'linear-gradient(135deg,#1e1b4b,#312e81,#581c87,#0e7490)', gradient: 'linear-gradient(135deg,#1e1b4b 0%,#4338ca 25%,#7c3aed 50%,#ec4899 75%,#22d3ee 100%)' },
  { id: 'grad-cyber-5', name: 'Cyber Spectrum', primary: '#0891b2', secondary: '#6366f1', accent: '#a3e635', surface: '#ecfeff', footerBg: 'linear-gradient(135deg,#083344,#164e63,#312e81,#365314)', gradient: 'linear-gradient(135deg,#06b6d4 0%,#3b82f6 28%,#8b5cf6 55%,#ec4899 80%,#84cc16 100%)' },
  { id: 'grad-crimson-5', name: 'Crimson Ember', primary: '#be123c', secondary: '#ea580c', accent: '#fbbf24', surface: '#fff1f2', footerBg: 'linear-gradient(135deg,#4c0519,#881337,#9a3412,#451a03)', gradient: 'linear-gradient(135deg,#881337 0%,#be123c 25%,#e11d48 50%,#f97316 75%,#fbbf24 100%)' },
  { id: 'grad-emerald-5', name: 'Rainforest Lush', primary: '#059669', secondary: '#0d9488', accent: '#eab308', surface: '#ecfdf5', footerBg: 'linear-gradient(135deg,#022c22,#065f46,#115e59,#365314)', gradient: 'linear-gradient(135deg,#064e3b 0%,#059669 25%,#14b8a6 50%,#84cc16 78%,#facc15 100%)' },
  { id: 'grad-candy-5', name: 'Velvet Candy', primary: '#db2777', secondary: '#7c3aed', accent: '#38bdf8', surface: '#fdf2f8', footerBg: 'linear-gradient(135deg,#500724,#9d174d,#5b21b6,#075985)', gradient: 'linear-gradient(135deg,#f43f5e 0%,#db2777 25%,#a855f7 50%,#6366f1 75%,#38bdf8 100%)' },
  { id: 'grad-gold-5', name: 'Imperial Gold', primary: '#b45309', secondary: '#1e293b', accent: '#fbbf24', surface: '#fffbeb', footerBg: 'linear-gradient(135deg,#0f172a,#451a03,#78350f,#1e293b)', gradient: 'linear-gradient(135deg,#0f172a 0%,#78350f 28%,#d97706 55%,#fbbf24 80%,#fef08a 100%)' },
  { id: 'grad-ocean-5', name: 'Pacific Reef', primary: '#0369a1', secondary: '#0d9488', accent: '#fb7185', surface: '#f0f9ff', footerBg: 'linear-gradient(135deg,#082f49,#0369a1,#115e59,#881337)', gradient: 'linear-gradient(135deg,#0c4a6e 0%,#0284c7 25%,#06b6d4 50%,#10b981 78%,#fb7185 100%)' },
  { id: 'grad-plum-5', name: 'Plum Galaxy', primary: '#701a75', secondary: '#be185d', accent: '#34d399', surface: '#fae8ff', footerBg: 'linear-gradient(135deg,#2e1065,#701a75,#831843,#064e3b)', gradient: 'linear-gradient(135deg,#3b0764 0%,#701a75 25%,#be185d 52%,#f43f5e 78%,#34d399 100%)' },
  { id: 'grad-steel-5', name: 'Titanium Frost', primary: '#334155', secondary: '#0284c7', accent: '#38bdf8', surface: '#f8fafc', footerBg: 'linear-gradient(135deg,#020617,#1e293b,#0c4a6e,#312e81)', gradient: 'linear-gradient(135deg,#0f172a 0%,#334155 28%,#0369a1 55%,#38bdf8 80%,#818cf8 100%)' },
  { id: 'grad-mango-5', name: 'Mango Citrus', primary: '#d97706', secondary: '#16a34a', accent: '#ef4444', surface: '#fefce8', footerBg: 'linear-gradient(135deg,#78350f,#b45309,#14532d,#7f1d1d)', gradient: 'linear-gradient(135deg,#ef4444 0%,#f97316 25%,#f59e0b 50%,#eab308 75%,#22c55e 100%)' },
  { id: 'grad-lavender-5', name: 'Lavender Mist', primary: '#6d28d9', secondary: '#ec4899', accent: '#14b8a6', surface: '#f5f3ff', footerBg: 'linear-gradient(135deg,#2e1065,#6d28d9,#9d174d,#115e59)', gradient: 'linear-gradient(135deg,#4c1d95 0%,#7c3aed 28%,#c084fc 55%,#f472b6 80%,#2dd4bf 100%)' },
  { id: 'grad-ruby-5', name: 'Ruby Fire', primary: '#b91c1c', secondary: '#9333ea', accent: '#fde047', surface: '#fef2f2', footerBg: 'linear-gradient(135deg,#450a0a,#991b1b,#7c2d12,#581c87)', gradient: 'linear-gradient(135deg,#7f1d1d 0%,#dc2626 25%,#f97316 50%,#facc15 75%,#a855f7 100%)' },
  { id: 'grad-mint-5', name: 'Mint Breeze', primary: '#0d9488', secondary: '#2563eb', accent: '#f43f5e', surface: '#f0fdfa', footerBg: 'linear-gradient(135deg,#134e4a,#0f766e,#1e3a8a,#881337)', gradient: 'linear-gradient(135deg,#0f766e 0%,#14b8a6 25%,#38bdf8 52%,#6366f1 78%,#f43f5e 100%)' },
  { id: 'grad-olive-5', name: 'Olive Safari', primary: '#4d7c0f', secondary: '#b45309', accent: '#f59e0b', surface: '#f7fee7', footerBg: 'linear-gradient(135deg,#1a2e05,#365314,#78350f,#451a03)', gradient: 'linear-gradient(135deg,#365314 0%,#65a30d 28%,#ca8a04 55%,#ea580c 80%,#78350f 100%)' },
  { id: 'grad-sapphire-5', name: 'Sapphire Wave', primary: '#1d4ed8', secondary: '#0891b2', accent: '#34d399', surface: '#eff6ff', footerBg: 'linear-gradient(135deg,#172554,#1e40af,#0e7490,#064e3b)', gradient: 'linear-gradient(135deg,#1e3a8a 0%,#2563eb 25%,#0ea5e9 52%,#14b8a6 78%,#34d399 100%)' },
  { id: 'grad-bronze-5', name: 'Bronze Canyon', primary: '#92400e', secondary: '#be123c', accent: '#fbbf24', surface: '#fffbeb', footerBg: 'linear-gradient(135deg,#27272a,#451a03,#78350f,#881337)', gradient: 'linear-gradient(135deg,#451a03 0%,#92400e 28%,#d97706 55%,#e11d48 80%,#fbbf24 100%)' },
  { id: 'grad-noir-5', name: 'Obsidian Neon', primary: '#18181b', secondary: '#4f46e5', accent: '#22d3ee', surface: '#f4f4f5', footerBg: 'linear-gradient(135deg,#09090b,#18181b,#312e81,#083344)', gradient: 'linear-gradient(135deg,#09090b 0%,#27272a 28%,#4f46e5 55%,#ec4899 80%,#22d3ee 100%)' },
  { id: 'grad-coral-5', name: 'Coral Blossom', primary: '#e11d48', secondary: '#f97316', accent: '#6366f1', surface: '#fff1f2', footerBg: 'linear-gradient(135deg,#881337,#be123c,#c2410c,#312e81)', gradient: 'linear-gradient(135deg,#be123c 0%,#fb7185 28%,#fb923c 55%,#facc15 80%,#818cf8 100%)' }
];

export const PLAIN_THEMES = [
  { id: 'plain-chase-5', name: 'Chase Signature', primary: '#ea580c', secondary: '#1e293b', accent: '#facc15', surface: '#fff7ed', footerBg: '#ea580c', gradient: '#ea580c' },
  { id: 'plain-teal-5', name: 'Teal Contrast', primary: '#0f766e', secondary: '#134e4a', accent: '#f59e0b', surface: '#f0fdfa', footerBg: '#115e59', gradient: '#0f766e' },
  { id: 'plain-indigo-5', name: 'Indigo Studio', primary: '#4338ca', secondary: '#1e1b4b', accent: '#ec4899', surface: '#eef2ff', footerBg: '#1e1b4b', gradient: '#4338ca' },
  { id: 'plain-crimson-5', name: 'Crimson Bold', primary: '#be123c', secondary: '#4c0519', accent: '#fbbf24', surface: '#fff1f2', footerBg: '#881337', gradient: '#be123c' },
  { id: 'plain-navy-5', name: 'Admiral Navy', primary: '#1e3a8a', secondary: '#0f172a', accent: '#38bdf8', surface: '#eff6ff', footerBg: '#172554', gradient: '#1e3a8a' },
  { id: 'plain-black-5', name: 'Monochrome Pro', primary: '#18181b', secondary: '#3f3f46', accent: '#f59e0b', surface: '#f4f4f5', footerBg: '#09090b', gradient: '#18181b' },
  { id: 'plain-emerald-5', name: 'Emerald Pure', primary: '#059669', secondary: '#064e3b', accent: '#fde047', surface: '#ecfdf5', footerBg: '#064e3b', gradient: '#059669' },
  { id: 'plain-purple-5', name: 'Royal Purple', primary: '#7c3aed', secondary: '#2e1065', accent: '#fb7185', surface: '#f5f3ff', footerBg: '#4c1d95', gradient: '#7c3aed' },
  { id: 'plain-cobalt-5', name: 'Cobalt Crisp', primary: '#2563eb', secondary: '#1e3a8a', accent: '#10b981', surface: '#eff6ff', footerBg: '#1e3a8a', gradient: '#2563eb' },
  { id: 'plain-rose-5', name: 'Rose Boutique', primary: '#e11d48', secondary: '#881337', accent: '#a855f7', surface: '#fff1f2', footerBg: '#881337', gradient: '#e11d48' },
  { id: 'plain-cyan-5', name: 'Cyan Tech', primary: '#0891b2', secondary: '#083344', accent: '#f59e0b', surface: '#ecfeff', footerBg: '#164e63', gradient: '#0891b2' },
  { id: 'plain-amber-5', name: 'Amber Craft', primary: '#d97706', secondary: '#451a03', accent: '#0f172a', surface: '#fffbeb', footerBg: '#78350f', gradient: '#d97706' },
  { id: 'plain-forest-5', name: 'Forest Pine', primary: '#15803d', secondary: '#052e16', accent: '#eab308', surface: '#f0fdf4', footerBg: '#14532d', gradient: '#15803d' },
  { id: 'plain-plum-5', name: 'Plum Luxury', primary: '#86198f', secondary: '#4a044e', accent: '#fb7185', surface: '#fdf4ff', footerBg: '#4a044e', gradient: '#86198f' },
  { id: 'plain-slate-5', name: 'Slate Modern', primary: '#334155', secondary: '#0f172a', accent: '#0ea5e9', surface: '#f8fafc', footerBg: '#0f172a', gradient: '#334155' },
  { id: 'plain-coral-5', name: 'Coral Pop', primary: '#f43f5e', secondary: '#881337', accent: '#fbbf24', surface: '#fff1f2', footerBg: '#9f1239', gradient: '#f43f5e' },
  { id: 'plain-olive-5', name: 'Olive Classic', primary: '#4d7c0f', secondary: '#1a2e05', accent: '#f59e0b', surface: '#f7fee7', footerBg: '#365314', gradient: '#4d7c0f' },
  { id: 'plain-espresso-5', name: 'Espresso Luxe', primary: '#78350f', secondary: '#27272a', accent: '#fbbf24', surface: '#fffbeb', footerBg: '#451a03', gradient: '#78350f' },
  { id: 'plain-magenta-5', name: 'Magenta Vivid', primary: '#c026d3', secondary: '#4a044e', accent: '#22d3ee', surface: '#fdf4ff', footerBg: '#701a75', gradient: '#c026d3' },
  { id: 'plain-sky-5', name: 'Sky Cerulean', primary: '#0284c7', secondary: '#0c4a6e', accent: '#fbbf24', surface: '#f0f9ff', footerBg: '#0c4a6e', gradient: '#0284c7' }
];

export const THEMES = [...GRADIENT_THEMES, ...PLAIN_THEMES];

export const FONTS = [
  'Plus Jakarta Sans', 'Inter', 'Poppins', 'Montserrat', 'Outfit', 'Space Grotesk',
  'DM Sans', 'Syne', 'Urbanist', 'Manrope', 'Rubik', 'Raleway',
  'Nunito', 'Quicksand', 'Josefin Sans', 'Work Sans', 'Karla', 'Barlow',
  'Lato', 'Open Sans', 'Roboto', 'Oswald', 'Bebas Neue', 'Anton',
  'Playfair Display', 'Merriweather', 'Lora', 'Cormorant Garamond', 'Cinzel', 'Libre Baskerville',
  'PT Serif', 'Crimson Pro', 'Bitter', 'Arvo', 'Fira Sans', 'Source Sans 3',
  'Kanit', 'Chakra Petch', 'Exo 2', 'Comfortaa'
];

export function applyTheme(themeId, darkMode = false, fontFamily = 'Plus Jakarta Sans') {
  const theme = THEMES.find(t => t.id === themeId) || THEMES[0];
  const root = document.documentElement;
  root.style.setProperty('--primary', theme.primary);
  root.style.setProperty('--primary-hover', theme.secondary || theme.primary);
  root.style.setProperty('--accent', theme.accent);
  root.style.setProperty('--hero-gradient', theme.gradient);
  root.style.setProperty('--footer-bg', theme.footerBg);
  if (!darkMode && theme.surface) {
    root.style.setProperty('--bg-page', theme.surface);
  } else if (darkMode) {
    root.style.removeProperty('--bg-page');
  }
  root.style.setProperty('--font-heading', `'${fontFamily}', system-ui, sans-serif`);
  root.style.setProperty('--font-body', `'${fontFamily}', system-ui, sans-serif`);

  // Dynamically load selected Google Font if not loaded yet
  const fontId = 'gf-' + fontFamily.replace(/\s+/g, '-');
  if (!document.getElementById(fontId)) {
    const link = document.createElement('link');
    link.id = fontId;
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fontFamily)}:wght@400;500;600;700;800&display=swap`;
    document.head.appendChild(link);
  }

  if (darkMode) root.classList.add('dark');
  else root.classList.remove('dark');
}
