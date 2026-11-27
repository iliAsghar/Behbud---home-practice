(function () {
  const HP = (window.HP = window.HP || {});
  const U = (HP.util = {});
  const pad = n => String(n).padStart(2, '0');
  U.iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  U.today = () => U.iso(new Date());
  U.parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  U.addDays = (s, n) => { const d = U.parse(s); d.setDate(d.getDate() + n); return U.iso(d); };
  U.dow = s => U.parse(s).getDay();
  U.esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.loc = v => (v && typeof v === 'object' ? v[HP.state.language] || v.en || '' : v == null ? '' : v);
  U.digits = s => String(s).replace(/[۰-۹]/g, c => c.charCodeAt(0) - 1776).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632);

  const KEY = 'homePracticeDemo.v1';
  HP.storage = {
    ok: true,
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const s = JSON.parse(raw);
          if (s && Array.isArray(s.users) && Array.isArray(s.programs) && Array.isArray(s.prescriptions)) return s;
        }
      } catch (e) { HP.storage.ok = false; }
      return null;
    },
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(HP.state)); } catch (e) { HP.storage.ok = false; }
    }
  };
})();