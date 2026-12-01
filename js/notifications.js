// Real-Time Ringtone + 20 Voice/Audio Notification Templates + Service Worker Push + Click-to-Reply

export const VOICE_TEMPLATES = [
  { id: 'v1', name: 'Executive Chime', notes: [523, 659, 784], rate: 1.0, pitch: 1.0, prefix: 'Attention:' },
  { id: 'v2', name: 'Crystal Bell', notes: [880, 1174, 1318], rate: 1.05, pitch: 1.15, prefix: 'Notification:' },
  { id: 'v3', name: 'Warm Marimba', notes: [440, 554, 659], rate: 0.98, pitch: 0.95, prefix: 'Store update:' },
  { id: 'v4', name: 'Cyber Pulse', notes: [660, 880, 660, 990], rate: 1.1, pitch: 1.08, prefix: 'Live alert:' },
  { id: 'v5', name: 'Royal Fanfare', notes: [523, 659, 784, 1046], rate: 0.96, pitch: 0.92, prefix: 'Announcement:' },
  { id: 'v6', name: 'Gentle Harp', notes: [392, 493, 587, 784], rate: 0.95, pitch: 1.1, prefix: 'Please note:' },
  { id: 'v7', name: 'Urgent Alert', notes: [988, 784, 988, 1174], rate: 1.12, pitch: 1.05, prefix: 'Urgent:' },
  { id: 'v8', name: 'Arcade Pop', notes: [587, 740, 880, 1174], rate: 1.08, pitch: 1.18, prefix: 'Hey!' },
  { id: 'v9', name: 'Zen Gong', notes: [261, 392, 523], rate: 0.9, pitch: 0.85, prefix: 'Calm update:' },
  { id: 'v10', name: 'Jazz Chord', notes: [440, 523, 659, 784], rate: 1.0, pitch: 0.98, prefix: 'New activity:' },
  { id: 'v11', name: 'Futuristic Ping', notes: [1046, 1318, 1568], rate: 1.06, pitch: 1.12, prefix: 'System ping:' },
  { id: 'v12', name: 'Classic Doorbell', notes: [659, 523], rate: 1.0, pitch: 1.0, prefix: 'Ding dong!' },
  { id: 'v13', name: 'Sparkle Rise', notes: [523, 587, 659, 784, 880], rate: 1.04, pitch: 1.14, prefix: 'Great news!' },
  { id: 'v14', name: 'Deep Bass', notes: [196, 261, 329], rate: 0.92, pitch: 0.8, prefix: 'Boss,' },
  { id: 'v15', name: 'Morning Chime', notes: [587, 659, 880], rate: 1.0, pitch: 1.08, prefix: 'Good news:' },
  { id: 'v16', name: 'Hotel Concierge', notes: [784, 988, 1174], rate: 0.96, pitch: 1.02, prefix: 'Service desk:' },
  { id: 'v17', name: 'VIP Lounge', notes: [493, 659, 740, 988], rate: 0.94, pitch: 0.95, prefix: 'VIP alert:' },
  { id: 'v18', name: 'Flash Deal', notes: [880, 1046, 1318], rate: 1.12, pitch: 1.1, prefix: 'Flash update:' },
  { id: 'v19', name: 'Retro Beep', notes: [740, 740, 988], rate: 1.05, pitch: 1.0, prefix: 'Notice:' },
  { id: 'v20', name: 'Symphony Triad', notes: [440, 554, 659, 880], rate: 0.98, pitch: 1.04, prefix: 'Store desk:' }
];

class AlertEngine {
  constructor() {
    this.enabled = localStorage.getItem('ls_admin_alerts') !== 'false';
    this.templateId = localStorage.getItem('ls_voice_template') || 'v1';
    this.channel = null;
    this.audioCtx = null;
    this.onNavigate = null;
    this.swReg = null;
    this.registerSW();
  }

  getTemplate() {
    return VOICE_TEMPLATES.find(t => t.id === this.templateId) || VOICE_TEMPLATES[0];
  }

  setTemplate(id) {
    this.templateId = id;
    localStorage.setItem('ls_voice_template', id);
  }

  async registerSW() {
    if ('serviceWorker' in navigator) {
      try { this.swReg = await navigator.serviceWorker.register('/sw.js'); } catch {}
    }
  }

  unlockAudioAndPermissions() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx && !this.audioCtx) this.audioCtx = new Ctx();
      if (this.audioCtx && this.audioCtx.state === 'suspended') this.audioCtx.resume();
    } catch {}
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  }

  playRingtone() {
    if (!this.enabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!this.audioCtx) this.audioCtx = new Ctx();
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

      const tpl = this.getTemplate();
      let t = this.audioCtx.currentTime;
      tpl.notes.forEach((freq) => {
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.24, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.24);
        t += 0.16;
      });
    } catch {}
  }

  speak(text) {
    if (!this.enabled || !('speechSynthesis' in window) || !text) return;
    try {
      const tpl = this.getTemplate();
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(`${tpl.prefix} ${text}`);
      utter.rate = tpl.rate;
      utter.pitch = tpl.pitch;
      window.speechSynthesis.speak(utter);
    } catch {}
  }

  speakAction(text) {
    this.playRingtone();
    this.speak(text);
  }

  async showSystemNotification(title, body, tab, sessionId) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      if (this.swReg && this.swReg.showNotification) {
        await this.swReg.showNotification(title, { body, tag: 'ls-' + Date.now(), renotify: true });
      } else {
        const n = new Notification(title, { body, tag: 'ls-' + Date.now() });
        n.onclick = () => { window.focus(); if (this.onNavigate) this.onNavigate(tab, sessionId); n.close(); };
      }
    } catch {}
  }

  triggerAlert({ type, title, body, voiceText, sessionId, tab, clickable = true }) {
    if (!this.enabled) return;
    this.playRingtone();
    if (voiceText) this.speak(voiceText);
    this.showSystemNotification(title, body, tab, sessionId);

    const box = document.getElementById('toast-box');
    if (!box) return;
    const card = document.createElement('button');
    card.className = 'pointer-events-auto text-left w-72 sm:w-80 p-3.5 rounded-2xl bg-slate-900 text-white border-2 border-amber-400 shadow-2xl anim-bounce-pop flex items-start gap-3';
    card.innerHTML = `<div class="w-9 h-9 rounded-full bg-amber-400 text-slate-950 font-extrabold flex items-center justify-center shrink-0">🔔</div><div class="flex-1 min-w-0"><div class="font-bold text-xs text-amber-300">${title}</div><div class="text-xs text-slate-200 truncate">${body}</div>${clickable ? `<div class="text-[10px] text-emerald-400 font-semibold mt-1">Tap to open & reply →</div>` : ''}</div>`;
    card.addEventListener('click', () => { if (clickable && this.onNavigate) this.onNavigate(tab, sessionId); card.remove(); });
    box.appendChild(card);
    setTimeout(() => card.remove(), 7500);
  }

  startRealtime(sb, getContext, onRefresh, onNavigate) {
    this.onNavigate = onNavigate;
    if (!sb || this.channel) return;
    this.channel = sb
      .channel('live-store-sync-v4')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_settings' }, () => onRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, () => onRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => onRefresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reviews' }, () => onRefresh())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, (payload) => {
        const m = payload.new; const ctx = getContext();
        if ((m.store_slug || 'main') !== ctx.storeSlug) return;
        if (ctx.isAdmin && m.sender_role !== 'admin') {
          this.triggerAlert({ type: 'message', title: `New Message from ${m.sender_name}`, body: m.message || 'Sent an image', voiceText: `New message from ${m.sender_name}`, sessionId: m.session_id, tab: 'chat' });
        } else if (!ctx.isAdmin && m.sender_role === 'admin' && m.session_id === ctx.myTargetId) {
          this.triggerAlert({ type: 'message', title: 'Support Reply', body: m.message || 'Sent an image', voiceText: 'New message from store support', clickable: false });
        }
        onRefresh();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
        const ctx = getContext();
        if (payload.new && (payload.new.store_slug || 'main') !== ctx.storeSlug) return;
        if (payload.eventType === 'INSERT' && ctx.isAdmin) {
          const o = payload.new;
          this.triggerAlert({ type: 'order', title: `New Order ${o.id}`, body: `${o.customer_name} • ${o.order_via.toUpperCase()}`, voiceText: `New order received from ${o.customer_name}`, tab: 'orders' });
        }
        onRefresh();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, (payload) => {
        const n = payload.new; const ctx = getContext();
        if ((n.store_slug || 'main') !== ctx.storeSlug) return;
        if (!ctx.isAdmin && n.target_id === ctx.myTargetId) {
          this.triggerAlert({ type: 'message', title: n.title || 'Store Notification', body: n.message, voiceText: `${n.title}. ${n.message}`, clickable: false });
        }
        onRefresh();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'traffic_logs' }, (payload) => {
        const t = payload.new; const ctx = getContext();
        if ((t.store_slug || 'main') !== ctx.storeSlug) return;
        if (ctx.isAdmin) {
          this.triggerAlert({ type: 'visit', title: `Visitor: ${t.visitor_tag}`, body: `${t.city || 'Unknown'}, ${t.country || 'Unknown'}`, voiceText: `New visitor from ${t.city || ''} ${t.country || ''}`, sessionId: t.visitor_tag, tab: 'chat' });
        }
        onRefresh();
      })
      .subscribe();
  }
}

export const adminAlerts = new AlertEngine();
