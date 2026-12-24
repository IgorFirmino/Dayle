/* ==========================================================
   Utilitários: atalhos de DOM, datas, números e localStorage
   ========================================================== */

// ---------- DOM ----------
const $ = (i) => document.getElementById(i);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

// ---------- Datas (formato AAAA-MM-DD) ----------
const p2 = (n) => String(n).padStart(2, '0');
const iso = (d) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const hoje = () => iso(new Date());
const mk = (s) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const br = (s) => (s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '–');
const diaTxt = (s) =>
  mk(s).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });

// ---------- Números ----------
const nf = (n, d = 0) =>
  n == null ? '–' : n.toLocaleString('pt-BR', { maximumFractionDigits: d });

const pct = (n) =>
  n == null ? '–' : (n * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';

// ---------- localStorage ----------
const ls = {
  g(k) {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch {
      return null;
    }
  },
  s(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
};
