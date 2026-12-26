import React, { useState, useEffect, useRef, useMemo, useCallback, memo } from 'react';
import { createPortal } from 'react-dom';
import PocketBase from 'pocketbase';
import { sceneUrl } from './scenes.js';
import { BellButton } from './bell.jsx';
import { savedList } from './saved.js';
import { wipeFrom, RollingNumber, DecodeText, DrawnCheck, FaceStack, Toaster, toast, SwipeRow, foldAway, applyDepth, useDragOrder } from './motion.jsx';
import {
  EyeOff,
  Check,
  Plus,
  ExternalLink,
  Copy,
  Lock,
  Trash2,
  Pencil,
  ChevronLeft,
  ChevronRight,
  LogOut,
  ArrowRight,
  Cake,
  TrendingDown,
  DollarSign,
  Loader2,
  Palette,
  RotateCcw,
  Image as ImageIcon,
  X,
  UserCheck,
  ArrowUpDown,
  CheckSquare,
  Square,
  UserPlus,
  ShieldCheck,
  Baby,
  Eye,
  Menu,
  Camera,
  Gift,
  ChevronUp,
  ChevronDown,
  Shirt,
  Star,
  MessageCircle,
  Reply,
  Send,
  ShoppingBag,
  KeyRound,
  FileUp,
  Compass,
  GripVertical,
  Repeat,
} from 'lucide-react';

const PB_URL =
  import.meta.env.VITE_PB_URL ||
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://127.0.0.1:8090'
    : window.location.origin);

const pb = new PocketBase(PB_URL);
pb.autoCancellation(false);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_INDEX = Object.fromEntries(MONTHS.map((m, idx) => [m.toLowerCase(), idx]));

const MAX_MOST_WANTED = 3;

const SORT_OPTIONS = [
  { id: 'newest', label: 'Newest First', short: 'Newest' },
  { id: 'oldest', label: 'Oldest First', short: 'Oldest' },
  { id: 'price-asc', label: 'Price: Low → High', short: 'Price ↑' },
  { id: 'price-desc', label: 'Price: High → Low', short: 'Price ↓' },
  { id: 'custom', label: 'My order (drag to arrange)', short: 'My order' },
];

const THEME_CATEGORIES = [
  { id: 'classic', label: 'Classic' },
  { id: 'gradients', label: 'Gradients' },
  { id: 'luxurious', label: 'Luxurious' },
  { id: 'seasonal', label: 'Seasonal' },
  { id: 'artistic', label: 'Painted & Drawn' },
  { id: 'worlds', label: 'Themed Worlds' },
  { id: 'glass', label: 'Glass' },
];

const THEME_PRESETS = [
  {
    id: 'liquid-glass',
    category: 'glass',
    name: 'Liquid Glass',
    primary: '#0A62D6',
    accent: '#0A7AFF',
    bg: '#DDE9FF',
    bgCss:
      'radial-gradient(70% 38% at 0% 0%, #5BB4FF 0%, transparent 70%), radial-gradient(60% 34% at 100% 22%, #FF8DC4 0%, transparent 70%), radial-gradient(70% 40% at 0% 62%, #FFC47D 0%, transparent 70%), radial-gradient(75% 42% at 100% 100%, #9C86FF 0%, transparent 70%)',
    surface: 'rgba(255, 255, 255, 0.22)',
    card: 'rgba(255, 255, 255, 0.3)',
    border: 'rgba(255, 255, 255, 0.7)',
    dark: false,
    glass: true,
    radius: 'bubbly',
  },
  { id: 'default-velvet', category: 'classic', name: 'Default Velvet', primary: '#243E32', accent: '#3B5E4D', bg: '#F6F2EB', surface: '#EFE8DC', card: '#FAF7F2', border: '#D9CFC1', dark: false },
  { id: 'red-velvet', category: 'classic', name: 'Red Velvet', primary: '#5A1822', accent: '#8A2635', bg: '#F8F1EE', surface: '#F0E3DE', card: '#FCF8F6', border: '#DFC7C1', dark: false },
  { id: 'bubble-gum', category: 'classic', name: 'Bubble Gum', primary: '#B8336A', accent: '#0B7A86', bg: '#FFF2F7', surface: '#FCE3ED', card: '#FFFFFF', border: '#F2C6D8', dark: false },
  { id: 'crisp-light', category: 'classic', name: 'Crisp Light', primary: '#1E293B', accent: '#3B82F6', bg: '#F8FAFC', surface: '#F1F5F9', card: '#FFFFFF', border: '#E2E8F0', dark: false },
  { id: 'matcha-latte', category: 'classic', name: 'Matcha Latte', primary: '#3B5733', accent: '#9A5B2E', bg: '#F6F8F2', surface: '#EBF0E3', card: '#FCFDFB', border: '#CFD9C3', dark: false },
  { id: 'high-contrast', category: 'classic', name: 'High Contrast', primary: '#0B1F4D', accent: '#1D4ED8', bg: '#FFFFFF', surface: '#F1F5F9', card: '#FFFFFF', border: '#64748B', dark: false },
  { id: 'midnight-dark', category: 'classic', name: 'Midnight Dark', primary: '#1E293B', accent: '#4ADE80', bg: '#0F172A', surface: '#1E293B', card: '#162032', border: '#334155', dark: true },
  { id: 'lavender-linen', category: 'classic', name: 'Lavender Linen', primary: '#4C3A7A', accent: '#7B5FC4', bg: '#F7F4FC', surface: '#EEE8F8', card: '#FDFBFF', border: '#D8CCEC', dark: false },
  { id: 'ocean-mist', category: 'classic', name: 'Ocean Mist', primary: '#0E4A5C', accent: '#0E7C93', bg: '#EFF7FA', surface: '#E0EFF4', card: '#FBFEFF', border: '#BFDCE5', dark: false },
  { id: 'peach-fuzz', category: 'classic', name: 'Peach Fuzz', primary: '#8A3B22', accent: '#D9683F', bg: '#FFF6F0', surface: '#FDE9DD', card: '#FFFDFB', border: '#F2CDB9', dark: false },
  { id: 'graphite-amber', category: 'classic', name: 'Graphite & Amber', primary: '#1F2024', accent: '#F2A93B', bg: '#131417', surface: '#1D1E22', card: '#232428', border: '#3A3C43', dark: true },
  { id: 'plum-night', category: 'classic', name: 'Plum Night', primary: '#2E1A47', accent: '#E879B9', bg: '#170D26', bgCss: 'linear-gradient(160deg, #140A22 0%, #2A1745 100%)', surface: '#241438', card: '#2B1A44', border: '#52307A', dark: true },
  {
    id: 'aurora-gradient',
    category: 'gradients',
    name: 'Northern Aurora',
    primary: '#064E3B',
    accent: '#10B981',
    bg: '#06201B',
    bgCss: 'linear-gradient(135deg, #042F2E 0%, #064E3B 50%, #1E1B4B 100%)',
    surface: 'rgba(6, 46, 39, 0.86)',
    card: 'rgba(13, 61, 52, 0.92)',
    border: '#047857',
    dark: true,
  },
  {
    id: 'cotton-candy-grad',
    category: 'gradients',
    name: 'Sky & Berry Mist',
    primary: '#6D28D9',
    accent: '#DB2777',
    bg: '#F5F3FF',
    bgCss: 'linear-gradient(135deg, #E0F2FE 0%, #F3E8FF 52%, #FCE7F3 100%)',
    surface: 'rgba(250, 245, 255, 0.88)',
    card: 'rgba(255, 255, 255, 0.94)',
    border: '#DDD6FE',
    dark: false,
  },
  {
    id: 'sunset-gradient',
    category: 'gradients',
    name: 'Sunset Coral',
    primary: '#9A3412',
    accent: '#EA580C',
    bg: '#FFF7ED',
    bgCss: 'linear-gradient(135deg, #FFEDD5 0%, #FED7AA 45%, #FECDD3 100%)',
    surface: 'rgba(255, 247, 237, 0.88)',
    card: 'rgba(255, 255, 255, 0.94)',
    border: '#FDBA74',
    dark: false,
  },
  { id: 'golden-hour', category: 'gradients', name: 'Golden Hour', primary: '#92400E', accent: '#D97706', bg: '#FFFBEB', bgCss: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 40%, #FBCFE8 100%)', surface: 'rgba(255, 251, 235, 0.88)', card: 'rgba(255, 255, 255, 0.94)', border: '#FCD34D', dark: false },
  { id: 'lagoon-breeze', category: 'gradients', name: 'Lagoon Breeze', primary: '#0F5560', accent: '#0891B2', bg: '#ECFEFF', bgCss: 'linear-gradient(135deg, #CFFAFE 0%, #DBEAFE 55%, #E0F2FE 100%)', surface: 'rgba(236, 254, 255, 0.88)', card: 'rgba(255, 255, 255, 0.94)', border: '#A5E4EE', dark: false },
  { id: 'mint-frost', category: 'gradients', name: 'Mint Frost', primary: '#115E4A', accent: '#0F9F7A', bg: '#F0FDF8', bgCss: 'linear-gradient(135deg, #D1FAE5 0%, #ECFCCB 50%, #F0FDFA 100%)', surface: 'rgba(240, 253, 248, 0.88)', card: 'rgba(255, 255, 255, 0.94)', border: '#A7E8D0', dark: false },
  { id: 'berry-smoothie', category: 'gradients', name: 'Berry Smoothie', primary: '#4A1230', accent: '#F472B6', bg: '#1E0A18', bgCss: 'linear-gradient(145deg, #1A0814 0%, #4A1230 55%, #3B1352 100%)', surface: 'rgba(48, 16, 38, 0.86)', card: 'rgba(62, 22, 50, 0.92)', border: '#7E2A5E', dark: true },

  {
    id: 'espresso-gold',
    category: 'luxurious',
    name: 'Espresso & Gold',
    primary: '#2D211B',
    accent: '#D4A359',
    bg: '#18120F',
    bgCss: 'linear-gradient(145deg, #140E0C 0%, #261B15 100%)',
    surface: '#241B16',
    card: '#2B201A',
    border: '#5C4433',
    dark: true,
  },
  {
    id: 'champagne-silk',
    category: 'luxurious',
    name: 'Champagne Silk',
    primary: '#4A3728',
    accent: '#B0894C',
    bg: '#FAF6F0',
    bgCss: 'linear-gradient(135deg, #FDFBF7 0%, #F3E9DC 100%)',
    surface: '#F2E8DA',
    card: '#FFFDF9',
    border: '#DECBB2',
    dark: false,
  },
  {
    id: 'obsidian-rose',
    category: 'luxurious',
    name: 'Obsidian & Rose Gold',
    primary: '#291720',
    accent: '#E295A8',
    bg: '#140B10',
    bgCss: 'linear-gradient(145deg, #12090E 0%, #2A1621 100%)',
    surface: '#21121A',
    card: '#2B1822',
    border: '#593246',
    dark: true,
  },
  { id: 'sapphire-silver', category: 'luxurious', name: 'Sapphire & Silver', primary: '#10234F', accent: '#B8C4D9', bg: '#0A1530', bgCss: 'linear-gradient(145deg, #08112B 0%, #14295F 100%)', surface: '#122350', card: '#172B5E', border: '#3C528F', dark: true },
  { id: 'ivory-bordeaux', category: 'luxurious', name: 'Ivory & Bordeaux', primary: '#5B1A2B', accent: '#9C3350', bg: '#FBF7F2', bgCss: 'linear-gradient(135deg, #FFFCF8 0%, #F6EBE3 100%)', surface: '#F4EAE2', card: '#FFFDFB', border: '#E3CFC6', dark: false },

  {
    id: 'pastel-watercolor',
    category: 'artistic',
    name: 'Pastel Watercolor',
    primary: '#5B3A63',
    accent: '#D96B8A',
    bg: '#FDF8F5',
    scene: 'watercolor',
    surface: 'rgba(255, 252, 249, 0.55)',
    card: 'rgba(255, 255, 255, 0.9)',
    border: '#E3CBE0',
    dark: false,
    font: 'serif',
  },
  {
    id: 'hand-drawn-notebook',
    category: 'artistic',
    name: 'Hand-Drawn Grid',
    primary: '#1E293B',
    accent: '#E11D48',
    bg: '#FFFDF7',
    scene: 'sketchbook',
    surface: 'rgba(255, 253, 247, 0.5)',
    card: 'rgba(255, 255, 255, 0.92)',
    border: '#475569',
    dark: false,
    font: 'hand',
    radius: 'sketchy',
  },

  {
    id: 'world-soccer',
    category: 'worlds',
    name: 'Soccer Stadium',
    primary: '#14532D',
    accent: '#C2410C',
    bg: '#14532D',
    scene: 'soccer',
    surface: 'rgba(240, 253, 244, 0.9)',
    card: 'rgba(255, 255, 255, 0.96)',
    border: '#86EFAC',
    dark: false,
  },
  {
    id: 'world-starwars',
    category: 'worlds',
    name: 'Star Wars Galaxy',
    primary: '#0F172A',
    accent: '#38BDF8',
    bg: '#050814',
    scene: 'starwars',
    surface: 'rgba(15, 23, 42, 0.88)',
    card: 'rgba(22, 33, 58, 0.94)',
    border: '#1E3A8A',
    dark: true,
  },
  {
    id: 'world-fortnite',
    category: 'worlds',
    name: 'Fortnite Storm',
    primary: '#4C1D95',
    accent: '#38BDF8',
    bg: '#2E1065',
    scene: 'fortnite',
    surface: 'rgba(30, 27, 75, 0.88)',
    card: 'rgba(46, 16, 101, 0.92)',
    border: '#7C3AED',
    dark: true,
  },
  {
    id: 'world-roblox',
    category: 'worlds',
    name: 'Roblox Studs',
    primary: '#991B1B',
    accent: '#0D69AC',
    bg: '#B91C1C',
    scene: 'roblox',
    surface: 'rgba(254, 242, 242, 0.92)',
    card: 'rgba(255, 255, 255, 0.97)',
    border: '#FCA5A5',
    dark: false,
    radius: 'crisp',
  },
  {
    id: 'world-minecraft',
    category: 'worlds',
    name: 'Minecraft Overworld',
    primary: '#15803D',
    accent: '#78350F',
    bg: '#38BDF8',
    scene: 'minecraft',
    surface: 'rgba(240, 253, 244, 0.92)',
    card: 'rgba(255, 255, 255, 0.97)',
    border: '#4ADE80',
    dark: false,
    radius: 'crisp',
  },
  {
    id: 'world-rookie',
    category: 'worlds',
    name: 'The Rookie LAPD Night',
    primary: '#1E3A8A',
    accent: '#F87171',
    bg: '#090D16',
    scene: 'rookie',
    surface: 'rgba(15, 23, 42, 0.9)',
    card: 'rgba(23, 37, 84, 0.92)',
    border: '#2563EB',
    dark: true,
  },

  {
    id: 'seasonal-christmas',
    category: 'seasonal',
    name: 'Christmas Eve',
    primary: '#0B3D2C',
    accent: '#F87171',
    bg: '#052E1F',
    scene: 'christmas',
    surface: 'rgba(6, 46, 31, 0.86)',
    card: 'rgba(10, 64, 44, 0.93)',
    border: '#1F6B4A',
    dark: true,
  },
  {
    id: 'seasonal-confetti',
    category: 'seasonal',
    name: 'Birthday Confetti',
    primary: '#9D174D',
    accent: '#DB2777',
    bg: '#FFF1F2',
    scene: 'confetti',
    surface: 'rgba(255, 255, 255, 0.82)',
    card: 'rgba(255, 255, 255, 0.95)',
    border: '#F5C2D7',
    dark: false,
  },
  { id: 'seasonal-autumn', category: 'seasonal', name: 'Autumn Harvest', primary: '#7C2D12', accent: '#C2410C', bg: '#FFF7ED', bgCss: 'linear-gradient(135deg, #FFEDD5 0%, #FDBA74 55%, #F5A67A 100%)', surface: 'rgba(255, 247, 237, 0.88)', card: 'rgba(255, 255, 255, 0.94)', border: '#F5C79B', dark: false },
  { id: 'seasonal-spring', category: 'seasonal', name: 'Spring Blossom', primary: '#9D2F5B', accent: '#2F7D4F', bg: '#FFF5F8', bgCss: 'linear-gradient(135deg, #FFE4EE 0%, #FCEFF4 45%, #E5F6E0 100%)', surface: 'rgba(255, 245, 248, 0.88)', card: 'rgba(255, 255, 255, 0.95)', border: '#F7C9D9', dark: false },
  { id: 'seasonal-winter', category: 'seasonal', name: 'Winter Frost', primary: '#1E3A5F', accent: '#2870B0', bg: '#F1F7FC', bgCss: 'linear-gradient(160deg, #E8F2FB 0%, #F8FBFE 50%, #DCEBF7 100%)', surface: 'rgba(241, 247, 252, 0.88)', card: 'rgba(255, 255, 255, 0.95)', border: '#BCD6EC', dark: false },
  { id: 'seasonal-summer', category: 'seasonal', name: 'Summer Citrus', primary: '#7A4A00', accent: '#D97706', bg: '#FFFDF0', bgCss: 'linear-gradient(135deg, #FEF9C3 0%, #FFEDD5 50%, #FEE2E2 100%)', surface: 'rgba(255, 253, 240, 0.88)', card: 'rgba(255, 255, 255, 0.95)', border: '#F3DB7A', dark: false },
  { id: 'seasonal-spooky', category: 'seasonal', name: 'Spooky Night', primary: '#2A1442', accent: '#F97316', bg: '#150A24', bgCss: 'linear-gradient(160deg, #120820 0%, #2B1550 100%)', surface: 'rgba(36, 18, 58, 0.88)', card: 'rgba(46, 24, 72, 0.93)', border: '#5B3590', dark: true },
];

// Hue of a #rrggbb colour (0-360) and whether it's close to grey.
function hueInfo(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (d < 0.08) return { h: -1 };
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return { h };
}

// Shown in each collection: light themes first, then dark; inside each group
// by colour (greys, then red through to purple) so similar ones sit together.
const SORTED_PRESETS = THEME_PRESETS.map((p, i) => ({ p, i })).sort((a, b) => {
  if (a.p.id === 'default-velvet') return -1;
  if (b.p.id === 'default-velvet') return 1;
  if (a.p.category !== b.p.category) return a.i - b.i;
  if (a.p.dark !== b.p.dark) return a.p.dark ? 1 : -1;
  if (a.p.category === 'worlds') return a.i - b.i;
  return hueInfo(a.p.accent).h - hueInfo(b.p.accent).h;
}).map((x) => x.p);

const FONT_OPTIONS = [
  { id: 'sans', name: 'Classic Sans', family: 'ui-sans-serif, system-ui, -apple-system, sans-serif' },
  { id: 'rounded', name: 'Rounded Soft', family: '"Trebuchet MS", "Nunito", ui-rounded, sans-serif' },
  { id: 'hand', name: 'Handwritten', family: '"Bradley Hand", "Noteworthy", "Segoe Print", "Chalkboard SE", "Comic Sans MS", cursive' },
  { id: 'serif', name: 'Warm Serif', family: 'Georgia, Cambria, "Times New Roman", serif' },
  { id: 'mono', name: 'Clean Mono', family: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
];

const FONT_MAP = Object.fromEntries(FONT_OPTIONS.map((f) => [f.id, f]));

const RADIUS_OPTIONS = [
  { id: 'classic', name: 'Classic', card: '16px', inner: '12px', btn: '10px' },
  { id: 'bubbly', name: 'Bubbly', card: '26px', inner: '18px', btn: '9999px' },
  { id: 'crisp', name: 'Crisp', card: '8px', inner: '6px', btn: '6px' },
  { id: 'sketchy', name: 'Sketchy', card: '18px 5px 16px 7px / 7px 16px 5px 18px', inner: '12px 4px 10px 5px / 5px 10px 4px 12px', btn: '10px 4px 9px 5px / 5px 9px 4px 10px' },
];

const RADIUS_MAP = Object.fromEntries(RADIUS_OPTIONS.map((r) => [r.id, r]));

const DEFAULT_THEME_CONFIG = {
  presetId: 'default-velvet',
  primary: '#243E32',
  accent: '#3B5E4D',
  bg: '#F6F2EB',
  bgCss: '',
  scene: '',
  surface: '#EFE8DC',
  card: '#FAF7F2',
  border: '#D9CFC1',
  dark: false,
  glass: false,
  font: 'sans',
  radius: 'classic',
  bgImage: '',
  bgDim: 35,
  bgBlur: 4,
  easyMode: false,
};

function WishlistIcon({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect x="12" y="26" width="40" height="28" rx="5" fill="#FAF7F2" />
      <rect x="9" y="19" width="46" height="9" rx="3.5" fill="#EFE8DC" />
      <rect x="29" y="19" width="6" height="35" fill="#F59E0B" />
      <rect x="12" y="37" width="40" height="5" fill="#F59E0B" />
      <path d="M32 19C32 19 21 18 19 12.5C17.5 8.5 23 6.5 27 10C30.2 12.8 32 19 32 19Z" fill="#FDE047" />
      <path d="M32 19C32 19 43 18 45 12.5C46.5 8.5 41 6.5 37 10C33.8 12.8 32 19 32 19Z" fill="#FACC15" />
    </svg>
  );
}

const DAYS_IN_MONTH = { Jan: 31, Feb: 29, Mar: 31, Apr: 30, May: 31, Jun: 30, Jul: 31, Aug: 31, Sep: 30, Oct: 31, Nov: 30, Dec: 31 };

// Month + day pickers that start empty (so nobody ends up with a made-up birthday) and
// only offer days that exist in the chosen month.
function BirthdayPicker({ month, day, onMonth, onDay, pad = 'py-2.5' }) {
  const max = DAYS_IN_MONTH[month] || 31;
  const style = { backgroundColor: 'var(--vw-input)', borderColor: 'var(--vw-border)', color: 'var(--vw-text)' };
  const cls = `px-2.5 ${pad} rounded-xl border text-base sm:text-sm focus:outline-none`;
  return (
    <div className="grid grid-cols-2 gap-1.5">
      <select
        value={month}
        aria-label="Birthday month"
        onChange={(e) => {
          onMonth(e.target.value);
          if (day && Number(day) > (DAYS_IN_MONTH[e.target.value] || 31)) onDay('');
        }}
        style={{ ...style, color: month ? 'var(--vw-text)' : 'var(--vw-muted)' }}
        className={cls}
      >
        <option value="">Month</option>
        {MONTHS.map((m) => (
          <option key={m} value={m}>{m}</option>
        ))}
      </select>
      <select
        value={day}
        aria-label="Birthday day"
        onChange={(e) => onDay(e.target.value)}
        style={{ ...style, color: day ? 'var(--vw-text)' : 'var(--vw-muted)' }}
        className={cls}
      >
        <option value="">Day</option>
        {Array.from({ length: max }, (_, i) => String(i + 1)).map((d) => (
          <option key={d} value={d}>{d}</option>
        ))}
      </select>
    </div>
  );
}

// Reads a Trello board export (.json). Open lists and cards only, in board order.
function parseTrelloExport(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (_) {
    throw new Error("That file isn't a Trello .json export.");
  }
  if (!data || !Array.isArray(data.lists) || !Array.isArray(data.cards)) {
    throw new Error("That doesn't look like a Trello export (no lists or cards).");
  }
  const urlRe = /https?:\/\/[^\s<>)\]]+/i;
  const byPos = (a, b) => (a.pos || 0) - (b.pos || 0);
  return data.lists
    .filter((l) => !l.closed)
    .sort(byPos)
    .map((l) => ({
      id: l.id,
      name: String(l.name || '').trim(),
      cards: data.cards
        .filter((c) => c.idList === l.id && !c.closed)
        .sort(byPos)
        .map((c) => {
          const desc = String(c.desc || '').trim();
          const attached = Array.isArray(c.attachments) ? c.attachments.find((a) => a && /^https?:\/\//i.test(a.url || '')) : null;
          const link = attached?.url || (desc.match(urlRe) || String(c.name || '').match(urlRe) || [''])[0];
          return { title: String(c.name || '').trim(), notes: desc, link };
        })
        .filter((c) => c.title),
    }))
    .filter((l) => l.name);
}

function getBirthdayCountdown(birthdayStr) {
  if (!birthdayStr || typeof birthdayStr !== 'string') return null;
  const parts = birthdayStr.trim().split(/\s+/);
  if (parts.length < 2) return null;
  const monthIdx = MONTH_INDEX[parts[0].slice(0, 3).toLowerCase()];
  const day = parseInt(parts[1], 10);
  if (monthIdx === undefined || !Number.isFinite(day)) return null;

  if (day < 1 || day > (DAYS_IN_MONTH[Object.keys(DAYS_IN_MONTH)[monthIdx]] || 31)) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let nextBday = new Date(now.getFullYear(), monthIdx, day);
  if (nextBday < today) {
    nextBday = new Date(now.getFullYear() + 1, monthIdx, day);
  }
  const diffDays = Math.round((nextBday - today) / (1000 * 60 * 60 * 24));
  return {
    daysUntil: diffDays,
    isToday: diffDays === 0,
    isSoon: diffDays > 0 && diffDays <= 14,
  };
}

// Calls fn at most once every `ms` while a value is being dragged, always ending on the last value.
// Theme changes repaint the whole app, so a slider or colour wheel firing 60 times a second
// can lock up a phone.
function useThrottled(fn, ms) {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const state = useRef({ last: 0, timer: null, args: null });
  useEffect(() => () => clearTimeout(state.current.timer), []);
  return useCallback(
    (...args) => {
      const st = state.current;
      st.args = args;
      const run = () => {
        st.last = Date.now();
        st.timer = null;
        fnRef.current(...st.args);
      };
      const wait = ms - (Date.now() - st.last);
      if (wait <= 0) run();
      else if (!st.timer) st.timer = setTimeout(run, wait);
    },
    [ms]
  );
}

function ColorField({ label, value, onChange }) {
  const [local, setLocal] = useState(value);
  useEffect(() => setLocal(value), [value]);
  const push = useThrottled(onChange, 150);
  return (
    <label
      style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)' }}
      className="flex items-center justify-between px-3 py-2 rounded-xl border cursor-pointer"
    >
      <span>{label}</span>
      <input
        type="color"
        value={local}
        onChange={(e) => {
          setLocal(e.target.value);
          push(e.target.value);
        }}
        className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
      />
    </label>
  );
}

function DraggableSlider({ label, value: outerValue, min, max, unit = '', onChange: commit }) {
  const [value, setValue] = useState(outerValue);
  useEffect(() => setValue(outerValue), [outerValue]);
  const push = useThrottled(commit, 150);
  const onChange = useCallback(
    (v) => {
      setValue(v);
      push(v);
    },
    [push]
  );
  const trackRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const updateFromClientX = useCallback(
    (clientX) => {
      if (!trackRef.current) return;
      const rect = trackRef.current.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const nextVal = Math.round(min + ratio * (max - min));
      onChange(nextVal);
    },
    [min, max, onChange]
  );

  const handlePointerDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e) => {
    if (!dragging) return;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

  return (
    <div className="select-none touch-none">
      <div className="flex justify-between text-xs mb-1.5">
        <span>{label}</span>
        <span className="font-semibold">
          {value}
          {unit}
        </span>
      </div>
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative h-7 flex items-center cursor-grab active:cursor-grabbing"
      >
        <div
          style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)' }}
          className="w-full h-2.5 rounded-full border overflow-hidden"
        >
          <div
            style={{ width: `${pct}%`, backgroundColor: 'var(--vw-accent)' }}
            className="h-full"
          />
        </div>
        <div
          style={{
            left: `calc(${pct}% - 10px)`,
            backgroundColor: 'var(--vw-primary)',
            borderColor: '#FFFFFF',
          }}
          className={`w-5 h-5 rounded-full border-2 shadow-md absolute transition-transform ${
            dragging ? 'scale-125' : ''
          }`}
        />
      </div>
    </div>
  );
}

function loadSavedTheme() {
  try {
    const raw = localStorage.getItem('velvet_theme_v1');
    if (!raw) return DEFAULT_THEME_CONFIG;
    const saved = { ...DEFAULT_THEME_CONFIG, ...JSON.parse(raw) };
    // Older saves embedded the (landscape-only) artwork itself; switch to the live scene.
    if (!saved.scene && String(saved.bgCss).startsWith('url("data:image/svg+xml')) {
      saved.scene = THEME_PRESETS.find((t) => t.id === saved.presetId)?.scene || '';
      saved.bgCss = '';
    }
    return saved;
  } catch {
    return DEFAULT_THEME_CONFIG;
  }
}

function compressWallpaper(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1440;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Image compression unavailable in this browser.'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read that image file.'));
    };
    img.src = objectUrl;
  });
}

// Pick white or near-black text, whichever is easier to read on this background colour.
function readableOn(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return '#FFFFFF';
  const lin = (i) => {
    const v = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const L = 0.2126 * lin(0) + 0.7152 * lin(2) + 0.0722 * lin(4);
  // #111827 has relative luminance ~0.0092, so its contrast is (L + 0.05) / 0.0592.
  return 1.05 / (L + 0.05) >= (L + 0.05) / 0.0592 ? '#FFFFFF' : '#111827';
}

// Shrink a phone photo before uploading: ~1000px wide JPEG is plenty for a gift card.
function compressImage(file, maxDim = 1000, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      const scale = Math.min(1, maxDim / Math.max(width, height));
      width = Math.round(width * scale);
      height = Math.round(height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Photo compression is unavailable in this browser.'));
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Could not process that photo.'))),
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read that photo.'));
    };
    img.src = objectUrl;
  });
}

// The picture to show for a gift: an uploaded photo wins over a scraped link image.
function itemImage(item, thumb = '200x200') {
  if (item?.photo) return pb.files.getURL(item, item.photo, { thumb });
  // Only ever load real web pictures (never javascript: or data: values someone saved).
  const u = item?.imageUrl;
  return typeof u === 'string' && u.length < 2000 && /^https?:\/\//i.test(u) ? u : '';
}

// PocketBase takes multipart for file uploads; JSON values travel as strings.
function toFormData(obj) {
  const fd = new FormData();
  Object.entries(obj).forEach(([k, v]) => {
    if (v === undefined) return;
    if (v instanceof Blob) fd.append(k, v, 'photo.jpg');
    else if (v === null) fd.append(k, '');
    else if (typeof v === 'object') fd.append(k, JSON.stringify(v));
    else fd.append(k, String(v));
  });
  return fd;
}

// One full-width box per answer: the label sits inside it and any problem shows right under it.
const Field = ({ label, error, hint, children }) => (
  <div>
    <label className="vw-field" data-bad={error ? '' : undefined}>
      <span className="vw-field-label">{label}</span>
      {children}
    </label>
    {error ? (
      <p role="alert" className="mt-1 px-1 text-xs text-rose-600">{error}</p>
    ) : (
      hint && <p style={{ color: 'var(--vw-muted)' }} className="mt-1 px-1 text-xs flex items-center gap-1.5">{hint}</p>
    )}
  </div>
);

// Two icons in one spot that fade into each other instead of swapping.
// A labelled on/off row for forms.
const SwitchRow = ({ label, hint, on, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    onClick={() => onChange(!on)}
    className="w-full min-h-12 px-1 py-1.5 flex items-center gap-3 text-left cursor-pointer"
  >
    <span className="flex-1 min-w-0">
      <span className="block text-sm font-medium">{label}</span>
      <span style={{ color: 'var(--vw-muted)' }} className="block text-xs mt-0.5">{hint}</span>
    </span>
    <span
      aria-hidden="true"
      style={{ backgroundColor: on ? 'var(--vw-accent)' : 'color-mix(in srgb, var(--vw-text) 28%, transparent)' }}
      className="vw-switch relative w-12 h-7 rounded-full shrink-0"
    >
      <span style={{ transform: on ? 'translateX(20px)' : 'none' }} className="absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow" />
    </span>
  </button>
);
const MULTIPLE_ROW = { label: 'Allow more than one', hint: 'For things like money, where several people can each give one.' };

const SwapIcon = ({ on, off: Off, onIcon: On, className = 'w-4 h-4', onClass = '' }) => (
  <span aria-hidden="true" className={`vw-swap ${className}`} data-on={on ? '' : undefined}>
    <Off className="w-full h-full" />
    <On className={`w-full h-full ${onClass}`} />
  </span>
);

// Grey shapes the size of real gifts, so a slow load never looks like an empty list.
const GiftSkeletons = () => (
  <div role="status" aria-label="Loading gifts" className="space-y-3">
    {[62, 44, 54].map((w) => (
      <div key={w} style={{ borderColor: 'var(--vw-border)', borderRadius: 'var(--vw-r-inner)' }} className="border p-4 space-y-3">
        <div className="vw-skel h-4" style={{ width: `${w}%` }} />
        <div className="vw-skel h-4 w-1/4" />
        <div className="vw-skel h-11" />
      </div>
    ))}
  </div>
);

const PhotoPicker = memo(function PhotoPicker({ file, existingUrl, onPick, onClear, onError }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pick = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setBusy(true);
    try {
      onPick(await compressImage(f));
    } catch (err) {
      onError?.(err.message);
    } finally {
      setBusy(false);
    }
  };

  const shown = preview || existingUrl;
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        aria-label={shown ? 'Change photo' : 'Add a photo'}
        style={{
          backgroundColor: 'var(--vw-input)',
          borderColor: 'var(--vw-border)',
          color: 'var(--vw-muted)',
          borderRadius: 'var(--vw-r-btn)',
        }}
        className="w-[54px] h-[54px] border flex items-center justify-center overflow-hidden cursor-pointer"
      >
        {busy ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : shown ? (
          <img src={shown} alt="" className="w-full h-full object-cover" />
        ) : (
          <Camera className="w-5 h-5" />
        )}
      </button>
      {shown && !busy && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Remove photo"
          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
        >
          <X className="w-3 h-3" />
        </button>
      )}
      <input ref={inputRef} type="file" accept="image/*" onChange={pick} className="hidden" />
    </div>
  );
});

function getDomain(url) {
  if (!url) return '';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'Product Link';
  }
}

function normalizeUrl(url) {
  if (!url || !url.trim()) return { valid: true, value: '' };
  const trimmed = url.trim();
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    // Some browsers turn "not a link" into an address with %20 in it, so ask for a real site name.
    if (/^https?:$/.test(parsed.protocol) && /^[^\s%]+\.[^\s%]+$/.test(parsed.hostname)) {
      return { valid: true, value: parsed.href };
    }
    return { valid: false, value: '' };
  } catch {
    return { valid: false, value: '' };
  }
}

function parsePrice(val) {
  if (val === '' || val === null || val === undefined) return null;
  const cleaned = String(val).replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  const normalized = parts.length > 1 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
  if (!normalized || normalized === '.') return null;
  const num = Number(normalized);
  return Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : null;
}

function sanitizePriceInput(raw) {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
}

function sanitizeCode(raw) {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function generateCandidateCode(boardName) {
  const base = sanitizeCode(boardName).slice(0, 12) || 'BOARD';
  return `${base}-${Math.floor(100 + Math.random() * 900)}`;
}

function denomToUnits(denom) {
  if (!Number.isInteger(denom) || denom <= 0) return 0;
  return Math.round(10000 / denom);
}

// A gift that allows more than one keeps a record of each time it was given ({ ...claim, given: year }).
// Those are finished: only the others count as someone getting it now.
const allClaims = (item) => (Array.isArray(item?.claims) ? item.claims : []);
const activeClaims = (item) => allClaims(item).filter((c) => !c.given);
const isMine = (userId) => (c) => c.userId === userId && !c.given;

// Someone giving a whole one of their own, next to others doing the same: no shares, nobody owes anybody.
const givesOwn = (item, claim) =>
  Boolean(claim) && (claim.denom || 1) === 1 && (Boolean(item.allowMultiple) || activeClaims(item).length > 1);

function getClaimSummary(item, currentUserId) {
  const safeClaims = activeClaims(item);
  let claimedUnits = 0;
  let myClaim = null;
  const others = [];

  for (const c of safeClaims) {
    const u = denomToUnits(c.denom);
    claimedUnits += u;
    if (c.userId === currentUserId) {
      myClaim = c;
    } else {
      others.push(c);
    }
  }

  const given = allClaims(item).filter((c) => c.given);
  if (item.allowMultiple) {
    return { claimedUnits: 0, remainingUnits: 10000, isFullyClaimed: false, myClaim, others, given, availableDenoms: [1] };
  }

  const clampedClaimedUnits = Math.min(10000, claimedUnits);
  const remainingUnits = Math.max(0, 10000 - clampedClaimedUnits);
  const isFullyClaimed = remainingUnits < 100;

  return {
    claimedUnits: clampedClaimedUnits,
    remainingUnits,
    isFullyClaimed,
    myClaim,
    others,
    given,
    availableDenoms: [1, 2, 3, 4].filter((d) => denomToUnits(d) <= remainingUnits + 5),
  };
}

// Money for split gifts. paidSplits is { buyer, buyerName, paid: { [userId]: true } };
// whoever bought it fronted the cost and the other claimants owe them their share.
function getMoney(item, currentUserId) {
  const ps = item?.paidSplits && !Array.isArray(item.paidSplits) && typeof item.paidSplits === 'object' ? item.paidSplits : null;
  const claims = activeClaims(item);
  const price = typeof item?.currentPrice === 'number' && item.currentPrice > 0 ? item.currentPrice : null;
  const amountFor = (c) => (price ? Math.round((price / (c.denom || 1)) * 100) / 100 : null);
  const mine = claims.find((c) => c.userId === currentUserId) || null;
  let buyerId = ps?.buyer || '';
  if (givesOwn(item, mine)) buyerId = mine.bought || buyerId === currentUserId ? currentUserId : '';
  const paid = ps?.paid || {};
  const owing = ps?.buyer && ps.buyer === buyerId
    ? claims.filter((c) => c.userId !== buyerId && c.denom > 1).map((c) => ({ ...c, amount: amountFor(c), paid: Boolean(paid[c.userId]) }))
    : [];
  return {
    buyerId,
    buyerName: (ps?.buyer === buyerId && ps?.buyerName) || claims.find((c) => c.userId === buyerId)?.by || 'Someone',
    iAmBuyer: Boolean(buyerId) && buyerId === currentUserId,
    myAmount: mine ? amountFor(mine) : null,
    iPaid: Boolean(paid[currentUserId]),
    owing,
    unpaid: owing.filter((o) => !o.paid),
    price,
  };
}

function formatMoney(n) {
  return `$${Number(n).toFixed(2)}`;
}

function formatRemainingFraction(remainingUnits) {
  if (remainingUnits < 100) return '0 (Full)';
  if (Math.abs(remainingUnits - 5000) < 50) return '1/2 left';
  if (Math.abs(remainingUnits - 2500) < 50) return '1/4 left';
  if (Math.abs(remainingUnits - 7500) < 50) return '3/4 left';
  if (Math.abs(remainingUnits - 3333) < 50) return '1/3 left';
  if (Math.abs(remainingUnits - 6667) < 50) return '2/3 left';
  return `${Math.round(remainingUnits / 100)}% left`;
}

function denomLabel(denom) {
  if (denom === 1) return '1/1';
  if (denom === 2) return '1/2';
  if (denom === 3) return '1/3';
  if (denom === 4) return '1/4';
  return `1/${denom}`;
}

// Guest accounts are real accounts with a hidden random login, kept on this device.
const GUEST_DOMAIN = '@guest.velvet.local';
const GUEST_KEY = 'velvet_guest';
const isGuestUser = (u) => String(u?.email || '').toLowerCase().endsWith(GUEST_DOMAIN);
function readGuestLogin() {
  try {
    const g = JSON.parse(localStorage.getItem(GUEST_KEY) || 'null');
    return g?.email && g?.password ? g : null;
  } catch {
    return null;
  }
}
function saveGuestLogin(email, password) {
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify({ email, password }));
  } catch {
    // private mode: the recovery code still works
  }
}
function clearGuestLogin() {
  try {
    localStorage.removeItem(GUEST_KEY);
  } catch {
    // ignore
  }
}

// Shows a recovery code once (after sign-up, guest start, recovery, or from the menu).
function RecoveryCodeSheet({ sheet, isGuest, busy, error, onMake, onClose }) {
  const [copied, setCopied] = useState(false);
  const code = sheet.code;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // select-and-copy still works
    }
  };
  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center p-4 z-[60]">
      <div
        role="dialog"
        aria-label="Recovery code"
        style={{ backgroundColor: 'var(--vw-card)', borderColor: 'var(--vw-border)', color: 'var(--vw-text)', borderRadius: 'var(--vw-r-card)' }}
        className="w-full max-w-md border shadow-xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <KeyRound style={{ color: 'var(--vw-accent)' }} className="w-5 h-5" />
          <h3 className="font-semibold text-base">
            {sheet.recovered ? "You're back in" : code ? 'Your recovery code' : 'Recovery code'}
          </h3>
        </div>
        {code ? (
          <>
            <p style={{ color: 'var(--vw-muted)' }} className="text-sm leading-relaxed">
              {sheet.recovered ? 'Your old code is used up. Here is your new one. ' : ''}
              Keep it somewhere safe, like a screenshot or your Notes app. It's the only way back in if you
              {isGuest ? ' lose this phone or clear its browsing data.' : ' forget your password.'}
            </p>
            <button
              type="button"
              onClick={copy}
              style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)' }}
              className="w-full py-3.5 rounded-xl border font-mono text-xl tracking-[0.15em] font-semibold select-all cursor-pointer"
              aria-label="Copy recovery code"
            >
              {code}
            </button>
            <p style={{ color: 'var(--vw-muted)' }} className="text-[11px] text-center -mt-2">
              {copied ? 'Copied' : 'Tap the code to copy it'}
            </p>
            <button
              type="button"
              onClick={onClose}
              style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }}
              className="w-full py-3 rounded-xl font-medium cursor-pointer"
            >
              I've saved it
            </button>
          </>
        ) : (
          <>
            <p style={{ color: 'var(--vw-muted)' }} className="text-sm leading-relaxed">
              A recovery code gets you back in if you
              {isGuest ? ' lose this phone or clear its browsing data' : ' forget your password'}. Making a new one
              stops your old one working.
            </p>
            {error && <p className="text-xs text-rose-600">{error}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                style={{ borderColor: 'var(--vw-border)' }}
                className="flex-1 py-3 rounded-xl border font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onMake}
                style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }}
                className="flex-1 py-3 rounded-xl font-medium disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Making...' : 'Make a new code'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function getErrorMessage(err) {
  if (!err) return 'Something went wrong.';
  const fieldErrors = err?.response?.data;
  if (fieldErrors && typeof fieldErrors === 'object') {
    const firstKey = Object.keys(fieldErrors)[0];
    if (firstKey && fieldErrors[firstKey]?.message) {
      return `${firstKey}: ${fieldErrors[firstKey].message}`;
    }
  }
  return err?.response?.message || err?.message || 'Unable to reach PocketBase server.';
}

function formatChatTime(iso) {
  const d = new Date(String(iso).replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return '';
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

function AddFromSiteSheet({ onClose }) {
  const [copied, setCopied] = useState(false);
  // Runs on the shop page in YOUR browser (so it sees what you see), then opens this app with
  // the name, price and picture filled in. Nothing is sent anywhere except this app's address.
  const code = useMemo(() => {
    const origin = window.location.origin;
    const src = `(function(){try{var d=document,q=function(s){var e=d.querySelector(s);return e?(e.content||e.textContent||''):''},m=function(n){return q('meta[property="'+n+'"]')||q('meta[name="'+n+'"]')};var t=m('og:title')||q('#productTitle')||d.title;var i=m('og:image');var p=m('product:price:amount')||m('og:price:amount');var o=m('product:original_price:amount');if(!p){p=q('#corePriceDisplay_desktop_feature_div .a-price:not(.a-text-price) .a-offscreen')||q('#corePrice_feature_div .a-price:not(.a-text-price) .a-offscreen')}if(!o){o=q('#corePriceDisplay_desktop_feature_div .a-text-price .a-offscreen')}if(!p){var l=d.querySelectorAll('script[type="application/ld+json"]');for(var k=0;k<l.length&&!p;k++){var x=/"price"\\s*:\\s*"?([0-9][0-9.,]*)/.exec(l[k].textContent);if(x)p=x[1]}}var u=new URL('${origin}/');u.searchParams.set('add',location.href);u.searchParams.set('t',(t||'').trim().slice(0,180));if(p)u.searchParams.set('p',p.trim());if(o)u.searchParams.set('o',o.trim());if(i)u.searchParams.set('i',i);location.href=u.toString()}catch(e){alert('Could not read this page')}})()`;
    return `javascript:${src}`;
  }, []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('Copy this code:', code);
    }
  };
  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--vw-card)',
          borderColor: 'var(--vw-border)',
          color: 'var(--vw-text)',
          borderRadius: 'var(--vw-r-card)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
        className="w-full sm:max-w-md max-h-[85dvh] overflow-y-auto border shadow-xl rounded-b-none sm:rounded-b-[var(--vw-r-card)]"
      >
        <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-lg">Add from any site</h3>
            <p style={{ color: 'var(--vw-muted)' }} className="text-sm mt-1 leading-relaxed">
              Some shops stop the app from reading their pages. This one-tap button reads the page you're looking at in your own browser, then brings the name, price and picture back here.
            </p>
          </div>
          <button type="button" onClick={onClose} style={{ color: 'var(--vw-muted)' }} className="hit text-sm cursor-pointer shrink-0">
            Close
          </button>
        </div>
        <ol className="px-5 pb-2 space-y-3 text-sm leading-relaxed list-decimal list-inside">
          <li>
            Tap{' '}
            <button
              type="button"
              onClick={copy}
              style={{ backgroundColor: 'var(--vw-accent)', color: 'var(--vw-on-accent)', borderRadius: 'var(--vw-r-btn)' }}
              className="px-3 py-1 text-sm font-medium cursor-pointer"
            >
              {copied ? 'Copied' : 'Copy button code'}
            </button>
          </li>
          <li>In Safari, open any page and bookmark it (Share, then Add Bookmark). Then open Bookmarks, edit that bookmark, name it "Add to Wishlist", and paste the code where the address is.</li>
          <li>On a product page, open Bookmarks and tap "Add to Wishlist". You'll land back here with the gift filled in on your own list.</li>
        </ol>
        <p style={{ color: 'var(--vw-muted)' }} className="px-5 pb-5 pt-1 text-xs leading-relaxed">
          You only set this up once. It only sends the page's name, price and picture to this app's address.
        </p>
      </div>
    </div>
  );
}

// Everything I've said I'll get, across all lists on the board, with what's still to buy.
function ShoppingListSheet({ items, columns, me, onClose, onOpenList, onBought, onPaid, onGiven, onUndo }) {
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const rows = useMemo(() => {
    const out = [];
    for (const it of items) {
      if (it.givenYear || !Array.isArray(it.claims)) continue;
      const mine = it.claims.find(isMine(me));
      if (!mine) continue;
      const m = getMoney(it, me);
      const colIdx = columns.findIndex((c) => c.id === (it.recipientProfile || it.recipient));
      const bought = Boolean(mine.bought) || m.iAmBuyer;
      out.push({
        it,
        m,
        mine,
        bought,
        colIdx,
        who: columns[colIdx]?.name || 'Someone',
        share: mine.denom > 1 ? (mine.denom === 2 ? 'half share' : `1/${mine.denom} share`) : '',
        amount: m.myAmount,
      });
    }
    out.sort((a, b) => a.colIdx - b.colIdx || String(a.it.title).localeCompare(String(b.it.title)));
    return out;
  }, [items, columns, me]);

  const toBuy = rows.filter((r) => !r.bought);
  const done = rows.filter((r) => r.bought);
  const total = toBuy.reduce((sum, r) => sum + (r.amount || 0), 0);
  const noPrice = toBuy.filter((r) => r.amount === null).length;

  const run = async (id, fn, it) => {
    setBusyId(id);
    setError('');
    try {
      await fn(it);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId('');
    }
  };

  const renderRow = (r) => {
    const { it, m } = r;
    const otherBought = Boolean(m.buyerId) && !m.iAmBuyer;
    const go = { backgroundColor: 'var(--vw-accent)', color: 'var(--vw-on-accent)' };
    const back = { backgroundColor: 'var(--vw-surface)', color: 'var(--vw-text)' };
    const swipe = r.bought
      ? [
          { label: 'Undo', style: back, run: () => run(it.id, onUndo, it) },
          { label: 'Given', style: go, run: () => run(it.id, onGiven, it) },
        ]
      : otherBought
      ? [{ label: 'I paid', style: go, run: () => run(it.id, onPaid, it) }]
      : [{ label: 'Bought', style: go, run: () => run(it.id, onBought, it) }];
    return (
      <li key={it.id} style={{ borderColor: 'var(--vw-border)' }} className="border-b last:border-b-0">
        <SwipeRow actions={swipe} fullSwipe={!r.bought && !otherBought} disabled={busyId === it.id}>
        <div className="py-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => r.colIdx >= 0 && onOpenList(r.colIdx)}
            className="flex-1 min-h-11 text-left min-w-0 cursor-pointer"
          >
            <span className="flex items-start gap-1.5 text-sm font-medium leading-snug">
              {r.bought && (
                <span style={{ color: 'var(--vw-good)' }} className="shrink-0">
                  <DrawnCheck className="w-4 h-4 mt-px" />
                </span>
              )}
              <span className="min-w-0 wrap-anywhere">{it.title}</span>
            </span>
            <span style={{ color: 'var(--vw-muted)' }} className="block text-xs mt-0.5">
              for {r.who}
              {r.share ? ` · ${r.share}` : ''}
              {r.amount !== null ? ` · ${formatMoney(r.amount)}` : ''}
            </span>
          </button>
          {it.link && /^https?:\/\//i.test(it.link) && (
            <a
              href={it.link}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${it.title}`}
              style={{ color: 'var(--vw-muted)' }}
              className="shrink-0 w-11 h-11 flex items-center justify-center"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
          {r.bought && (
            <button
              type="button"
              disabled={busyId === it.id}
              onClick={() => run(it.id, onUndo, it)}
              style={{ color: 'var(--vw-muted)' }}
              className="px-3 min-h-11 text-sm underline underline-offset-2 cursor-pointer shrink-0 disabled:opacity-50"
            >
              Undo
            </button>
          )}
          <button
            type="button"
            disabled={busyId === it.id}
            aria-busy={busyId === it.id}
            onClick={() => run(it.id, r.bought ? onGiven : otherBought ? onPaid : onBought, it)}
            style={{ ...go, borderRadius: 'var(--vw-r-btn)' }}
            className="px-4 min-h-11 text-sm font-medium cursor-pointer shrink-0 disabled:opacity-50"
          >
            {r.bought ? 'Mark given' : otherBought ? 'I paid' : 'I bought it'}
          </button>
        </div>
        {otherBought && (
          <p style={{ color: 'var(--vw-muted)' }} className="text-xs mt-1">
            {m.buyerName} bought it{!r.bought && r.amount !== null ? `. You owe ${formatMoney(r.amount)}` : ''}
          </p>
        )}
        </div>
        </SwipeRow>
      </li>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Shopping list"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--vw-card)',
          borderColor: 'var(--vw-border)',
          color: 'var(--vw-text)',
          borderRadius: 'var(--vw-r-card)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
        className="w-full sm:max-w-md max-h-[85dvh] flex flex-col border shadow-xl rounded-b-none sm:rounded-b-[var(--vw-r-card)] overflow-hidden"
      >
        <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3 shrink-0">
          <div>
            <h3 className="font-semibold text-lg">Shopping list</h3>
            <p style={{ color: 'var(--vw-muted)' }} className="text-sm mt-0.5">
              {rows.length === 0
                ? 'What you\'ve said you\'ll get'
                : toBuy.length === 0
                ? 'All bought. Nice.'
                : (
                  <>
                    <RollingNumber value={toBuy.length} /> to buy
                    {total > 0 && <> · about <RollingNumber value={formatMoney(total)} /></>}
                    {noPrice > 0 && total > 0 ? ` + ${noPrice} with no price` : ''}
                  </>
                )}
            </p>
          </div>
          <button type="button" onClick={onClose} style={{ color: 'var(--vw-muted)' }} className="hit text-sm min-h-9 px-1 cursor-pointer shrink-0">
            Close
          </button>
        </div>
        <div className="px-5 pb-5 overflow-y-auto overscroll-contain min-h-0">
          {error && <p className="text-xs text-rose-600 mb-2">{error}</p>}
          {rows.length === 0 && (
            <p style={{ color: 'var(--vw-muted)' }} className="text-sm leading-relaxed py-6">
              Nothing here yet. When you tap "I'll get this" on someone's gift, it shows up here so you can see it all in one place.
            </p>
          )}
          {toBuy.length > 0 && <ul>{toBuy.map(renderRow)}</ul>}
          {done.length > 0 && (
            <>
              <p style={{ color: 'var(--vw-muted)' }} className="text-xs font-medium mt-5 mb-1">
                Bought, not given yet
              </p>
              <ul>{done.map(renderRow)}</ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function SantaSheet({ board, members, me, isManager, onClose, onOpenList }) {
  const [loading, setLoading] = useState(true);
  const [round, setRound] = useState(null);
  const [mine, setMine] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('Secret Santa');
  const [budget, setBudget] = useState('');
  const [date, setDate] = useState('');
  const [picked, setPicked] = useState(() => members.map((m) => m.id));
  const [pairs, setPairs] = useState([]);
  const [pairA, setPairA] = useState('');
  const [pairB, setPairB] = useState('');
  const nameOf = (id) => members.find((m) => m.id === id)?.name || 'Someone';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const rounds = await pb.collection('santa_rounds').getList(1, 1, { filter: `board = "${board.id}"`, sort: '-created' });
      const r = rounds.items[0] || null;
      setRound(r);
      if (r) {
        const a = await pb.collection('santa_assignments').getList(1, 1, { filter: `round = "${r.id}"` });
        setMine(a.items[0] || null);
      } else {
        setMine(null);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [board.id]);
  useEffect(() => {
    load();
  }, [load]);

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const addPair = () => {
    if (!pairA || !pairB || pairA === pairB) return;
    if (pairs.some(([x, y]) => (x === pairA && y === pairB) || (x === pairB && y === pairA))) return;
    setPairs((p) => [...p, [pairA, pairB]]);
    setPairA('');
    setPairB('');
  };
  const doDraw = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await pb.send('/api/velvet/santa/draw', {
        method: 'POST',
        body: {
          board: board.id,
          name: name.trim() || 'Secret Santa',
          budget,
          date,
          participants: picked,
          exclusions: pairs.filter(([x, y]) => picked.includes(x) && picked.includes(y)),
        },
      });
      setRevealed(false);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const doDelete = async () => {
    if (busy || !round) return;
    if (!window.confirm('Delete this Secret Santa round? Everyone loses their match.')) return;
    setBusy(true);
    try {
      await pb.send(`/api/velvet/santa/${round.id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const fieldStyle = {
    backgroundColor: 'var(--vw-input)',
    borderColor: 'var(--vw-border)',
    color: 'var(--vw-text)',
    borderRadius: 'var(--vw-r-btn)',
  };
  const btnPrimary = { backgroundColor: 'var(--vw-primary)', color: '#FFFFFF', borderRadius: 'var(--vw-r-btn)' };
  const inRound = round && (round.participants || []).includes(me);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--vw-card)',
          borderColor: 'var(--vw-border)',
          color: 'var(--vw-text)',
          borderRadius: 'var(--vw-r-card)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
        className="w-full sm:max-w-md max-h-[85dvh] flex flex-col border shadow-xl overflow-hidden rounded-b-none sm:rounded-b-[var(--vw-r-card)]"
      >
        <div style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }} className="px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Gift className="w-4 h-4" />
            <h3 className="font-semibold text-base">{round ? round.name : 'Secret Santa'}</h3>
          </div>
          <button type="button" onClick={onClose} className="hit text-sm text-white/85 hover:text-white cursor-pointer px-1">
            Close
          </button>
        </div>

        <div className="p-5 space-y-3 overflow-y-auto text-sm">
          {loading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          ) : round ? (
            <>
              {inRound && mine ? (
                <button
                  type="button"
                  onClick={() => setRevealed((v) => !v)}
                  style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)', borderRadius: 'var(--vw-r-inner)' }}
                  className="w-full border px-4 py-5 text-center cursor-pointer"
                >
                  {revealed ? (
                    <>
                      <span style={{ color: 'var(--vw-muted)' }} className="block text-xs mb-1">You're giving to</span>
                      <span className="block text-2xl font-bold"><DecodeText text={nameOf(mine.receiver)} /></span>
                      <span style={{ color: 'var(--vw-muted)' }} className="block text-[11px] mt-2">Tap to hide</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-5 h-5 mx-auto mb-1" style={{ color: 'var(--vw-accent)' }} />
                      <span className="font-semibold">Tap to see who you got</span>
                      <span style={{ color: 'var(--vw-muted)' }} className="block text-[11px] mt-1">Only you can see this</span>
                    </>
                  )}
                </button>
              ) : (
                <p style={{ color: 'var(--vw-muted)' }}>You're not in this draw.</p>
              )}

              {(round.budget || round.date) && (
                <p style={{ color: 'var(--vw-muted)' }} className="text-xs">
                  {[round.budget && `Budget ${round.budget}`, round.date && `Swap on ${round.date}`].filter(Boolean).join(' · ')}
                </p>
              )}

              {revealed && mine && (
                <button
                  type="button"
                  onClick={() => onOpenList(mine.receiver)}
                  style={btnPrimary}
                  className="w-full py-2 font-medium cursor-pointer"
                >
                  Open {nameOf(mine.receiver)}'s list
                </button>
              )}

              {isManager && (
                <div style={{ borderColor: 'var(--vw-border)' }} className="pt-3 border-t flex items-center justify-between gap-2">
                  <span style={{ color: 'var(--vw-muted)' }} className="text-xs">
                    Nobody can see the pairs, not even you.
                  </span>
                  <button
                    type="button"
                    onClick={doDelete}
                    disabled={busy}
                    className="hit text-xs font-medium text-rose-600 underline disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    Delete round
                  </button>
                </div>
              )}
            </>
          ) : isManager ? (
            <>
              <p style={{ color: 'var(--vw-muted)' }} className="text-xs leading-relaxed">
                Everyone gets one person to buy for. The pairs are hidden from everybody, including you, and nobody gets the same person as last time.
              </p>
              <input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Name of the draw" style={fieldStyle} className="w-full px-3 py-2 text-base sm:text-sm border focus:outline-none" />
              <div className="grid grid-cols-2 gap-2">
                <input value={budget} maxLength={40} onChange={(e) => setBudget(e.target.value)} placeholder="Budget, e.g. $30" style={fieldStyle} className="w-full px-3 py-2 text-base sm:text-sm border focus:outline-none" />
                <input value={date} maxLength={40} onChange={(e) => setDate(e.target.value)} placeholder="Date, e.g. Dec 25" style={fieldStyle} className="w-full px-3 py-2 text-base sm:text-sm border focus:outline-none" />
              </div>

              <div>
                <p className="text-xs font-semibold mb-1.5">Who's in ({picked.length})</p>
                <div className="flex flex-wrap gap-1.5">
                  {members.map((m) => {
                    const on = picked.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggle(m.id)}
                        aria-pressed={on}
                        style={on ? { backgroundColor: 'var(--vw-primary)', color: '#FFFFFF', borderColor: 'transparent' } : { backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)', color: 'var(--vw-muted)' }}
                        className="px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer"
                      >
                        {m.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <details>
                <summary className="text-xs font-semibold cursor-pointer">
                  Keep some people apart{pairs.length ? ` (${pairs.length})` : ''}
                </summary>
                <div className="mt-2 space-y-2">
                  <p style={{ color: 'var(--vw-muted)' }} className="text-xs">For couples, or anyone who shouldn't draw each other.</p>
                  {pairs.map(([x, y], i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span>{nameOf(x)} ↔ {nameOf(y)}</span>
                      <button type="button" onClick={() => setPairs((p) => p.filter((_, j) => j !== i))} aria-label="Remove pair" className="p-1 cursor-pointer">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <div className="flex items-center gap-1.5">
                    <select value={pairA} onChange={(e) => setPairA(e.target.value)} style={fieldStyle} className="flex-1 min-w-0 px-2 py-1.5 text-base sm:text-xs border">
                      <option value="">Person</option>
                      {members.filter((m) => picked.includes(m.id)).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                    <select value={pairB} onChange={(e) => setPairB(e.target.value)} style={fieldStyle} className="flex-1 min-w-0 px-2 py-1.5 text-base sm:text-xs border">
                      <option value="">and</option>
                      {members.filter((m) => picked.includes(m.id) && m.id !== pairA).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                    <button type="button" onClick={addPair} disabled={!pairA || !pairB} style={btnPrimary} className="px-3 py-1.5 text-xs font-medium disabled:opacity-40 cursor-pointer">
                      Add
                    </button>
                  </div>
                </div>
              </details>

              <button type="button" onClick={doDraw} disabled={busy || picked.length < 3} style={btnPrimary} className="w-full py-2.5 font-semibold disabled:opacity-40 min-h-12 cursor-pointer">
                {busy ? 'Drawing...' : picked.length < 3 ? 'Pick at least 3 people' : 'Draw names'}
              </button>
            </>
          ) : (
            <p style={{ color: 'var(--vw-muted)' }}>No draw yet. A board manager can start one from the Board menu.</p>
          )}
          {error && <p className="text-xs text-rose-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}

// ---- First-run tour: a practice board that exists only in this tab ----
const TOUR_BOARD_ID = 'tour-demo';
const EMPTY_LIST = [];

function makeTourData(me) {
  const d = new Date();
  d.setDate(d.getDate() + 9);
  const bday = `${d.toLocaleString('en-US', { month: 'short' })} ${String(d.getDate()).padStart(2, '0')}`;
  const gran = {
    id: 'tour-gran',
    name: 'Grandma',
    birthday: bday,
    likes: 'Gardening, tea, crime novels',
    dislikes: 'Anything scented',
    shirtSize: 'M',
    pantsSize: '12',
    shoeSize: '7',
  };
  const steph = { id: 'tour-steph', name: 'Aunt Steph', birthday: '', likes: 'Candles, board games' };
  const members = [me, gran, steph];
  const board = {
    id: TOUR_BOARD_ID,
    name: 'Practice board',
    code: 'PRACTICE',
    members: members.map((m) => m.id),
    managers: [me.id],
    kidProfiles: [],
    created: '2026-01-01 00:00:00.000Z',
    expand: { members },
  };
  const day = (n) => new Date(Date.now() - n * 86400000).toISOString().replace('T', ' ');
  const base = { board: TOUR_BOARD_ID, recipientProfile: '', link: '', notes: '', isSecret: false, originalPrice: 0, imageUrl: '', claims: [], paidSplits: null, givenYear: 0 };
  const items = [
    { ...base, id: 'tour-i1', recipient: me.id, title: 'Walking boots', currentPrice: 89, originalPrice: 89, isMostWanted: true, created: day(9) },
    { ...base, id: 'tour-i2', recipient: me.id, title: 'Cosy blanket', currentPrice: 45, originalPrice: 45, created: day(8) },
    { ...base, id: 'tour-i3', recipient: gran.id, title: 'Tea sampler', currentPrice: 24, originalPrice: 24, claims: [{ userId: me.id, by: me.name, denom: 1 }], created: day(7) },
    { ...base, id: 'tour-i4', recipient: gran.id, title: 'Crime novel box set', currentPrice: 38, originalPrice: 38, claims: [{ userId: steph.id, by: steph.name, denom: 1 }], created: day(6) },
    { ...base, id: 'tour-i5', recipient: gran.id, title: 'Garden gloves', currentPrice: 18, originalPrice: 18, created: day(5) },
    { ...base, id: 'tour-i6', recipient: steph.id, title: 'Scented candle set', currentPrice: 30, originalPrice: 30, created: day(4) },
  ];
  return { board, items };
}

const tourEl = (fn) => () => {
  try {
    return fn();
  } catch {
    return null;
  }
};
const sectionButton = (name, re) =>
  tourEl(() => {
    const sec = [...document.querySelectorAll('section')].find((x) => x.querySelector('h2')?.textContent.includes(name));
    return [...(sec || document).querySelectorAll('button')].find((b) => re.test(b.textContent));
  });
const TOUR_STEPS = [
  { title: 'Welcome to your gift board', body: "Here's a practice board with made-up people so you can see how everything works. Nothing you see is real, and it only takes a minute." },
  { title: 'Your board', body: 'This is the name of the board. Tap it to switch boards or to create or join another one.', target: tourEl(() => document.querySelector('[data-tour="board"]')) },
  { title: 'Everyone has a list', body: 'Each person on the board gets their own list. Tap a name or swipe sideways to flip between them.', target: tourEl(() => document.querySelector('[role="tablist"]')) },
  { title: 'Your own list', body: "Add the things you'd like here. You can't see who is getting what for you, so your gifts stay a surprise.", col: 0, target: sectionButton('Your list', /add to my wishlist/i) },
  { title: 'Getting something for someone', body: "On someone else's list, tap \"I'll get this\" so nobody doubles up. They won't be able to see who claimed what.", col: 1, target: sectionButton('Grandma', /get this/i) },
  { title: 'Sizes and likes', body: 'Shirt, pants and shoe sizes, plus likes and dislikes, live here. Add yours from your own list.', col: 1, target: tourEl(() => [...document.querySelectorAll('section')].find((x) => x.querySelector('h2')?.textContent.includes('Grandma'))?.querySelector('[data-tour="profile"]')) },
  { title: 'Updates', body: 'The bell shows what is new: gifts added, and who owes who when a gift is split.', target: tourEl(() => document.querySelector('[data-tour="bell"]')) },
  { title: 'Your shopping list', body: "Everything you said you'd get, in one place, so you can tick it off in the shop. The number shows how many are left.", target: tourEl(() => document.querySelector('[data-tour="shop"]')) },
  { title: 'Make it easier to read', body: 'Tap the palette to change colours. Turn on Easy View for bigger text and buttons. Go on, try it now. Tap it again to switch back.', drawer: true, interactive: true, target: tourEl(() => document.querySelector('[data-tour="easy"]')) },
  { title: 'Everything else', body: 'The menu has Secret Santa, adding a child, your invite code and your recovery code. You can replay this tour from there any time.', target: tourEl(() => document.querySelector('[data-tour="menu"]')) },
  { title: "That's it", body: 'Now for the real thing. Add something to your own list, and share the invite code so your family can join.' },
];

function TourOverlay({ step, index, total, onNext, onBack, onClose }) {
  const [rect, setRect] = useState(null);
  useEffect(() => {
    let alive = true;
    let timer = 0;
    let scrolled = false;
    let misses = 0;
    setRect(null);
    const measure = () => {
      if (!alive) return;
      const el = step.target ? step.target() : null;
      if (el) {
        misses = 0;
        let r = el.getBoundingClientRect();
        if (!scrolled && (r.top < 0 || r.bottom > window.innerHeight)) {
          scrolled = true;
          el.scrollIntoView({ block: 'center', inline: 'nearest' });
          r = el.getBoundingClientRect();
        }
        const next = { top: r.top, left: r.left, width: r.width, height: r.height };
        setRect((prev) =>
          prev && prev.top === next.top && prev.left === next.left && prev.width === next.width && prev.height === next.height ? prev : next
        );
      } else if (++misses > 8) {
        setRect(null);
      }
      timer = setTimeout(measure, 120);
    };
    timer = setTimeout(measure, 60);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [step]);

  const PAD = 6;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const hole = rect && {
    top: Math.max(0, rect.top - PAD),
    left: Math.max(0, rect.left - PAD),
    width: rect.width + PAD * 2,
    height: rect.height + PAD * 2,
  };
  const cardOnTop = hole ? hole.top + hole.height / 2 > vh / 2 : false;
  const dim = 'fixed bg-black/60 z-[100]';
  const last = index === total - 1;
  return (
    <div role="dialog" aria-label="App tour" aria-modal="true">
      {hole ? (
        <>
          <div className={dim} style={{ top: 0, left: 0, right: 0, height: hole.top }} />
          <div className={dim} style={{ top: hole.top + hole.height, left: 0, right: 0, bottom: 0 }} />
          <div className={dim} style={{ top: hole.top, left: 0, width: hole.left, height: hole.height }} />
          <div className={dim} style={{ top: hole.top, left: hole.left + hole.width, right: 0, height: hole.height }} />
          {!step.interactive && (
            <div className="fixed z-[100]" style={{ top: hole.top, left: hole.left, width: hole.width, height: hole.height }} />
          )}
          <div
            className="fixed z-[101] pointer-events-none border-2 border-white rounded-xl transition-all duration-150"
            style={{ top: hole.top, left: hole.left, width: hole.width, height: hole.height, boxShadow: '0 0 0 2px rgba(0,0,0,0.25)' }}
          />
        </>
      ) : (
        <div className={`${dim} inset-0`} />
      )}
      <div
        style={{
          backgroundColor: 'var(--vw-card)',
          color: 'var(--vw-text)',
          borderColor: 'var(--vw-border)',
          borderRadius: 'var(--vw-r-inner)',
          ...(hole && cardOnTop ? { top: 'max(1rem, env(safe-area-inset-top))' } : hole ? { bottom: 'max(1rem, env(safe-area-inset-bottom))' } : { top: '50%', transform: 'translateY(-50%)' }),
        }}
        className="fixed z-[102] left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-96 border shadow-2xl p-4"
      >
        <p style={{ color: 'var(--vw-muted)' }} className="text-[11px] font-semibold uppercase tracking-wide mb-1">
          {index + 1} of {total}
        </p>
        <h3 className="text-base font-semibold mb-1">{step.title}</h3>
        <p className="text-sm leading-relaxed mb-3">{step.body}</p>
        <div className="flex items-center gap-2">
          {!last && (
            <button type="button" onClick={onClose} style={{ color: 'var(--vw-muted)' }} className="px-2 py-2 text-sm cursor-pointer">
              Skip
            </button>
          )}
          <span className="flex-1" />
          {index > 0 && (
            <button
              type="button"
              onClick={onBack}
              style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)', borderRadius: 'var(--vw-r-btn)' }}
              className="px-4 py-2 border text-sm font-medium cursor-pointer"
            >
              Back
            </button>
          )}
          <button
            type="button"
            onClick={last ? onClose : onNext}
            style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF', borderRadius: 'var(--vw-r-btn)' }}
            className="px-5 py-2 text-sm font-semibold cursor-pointer"
          >
            {last ? 'Start' : index === 0 ? "Let's go" : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}

const ColumnProfile = memo(function ColumnProfile({ member, canEdit, onSave }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [sizes, setSizes] = useState('');
  const [likes, setLikes] = useState('');
  const [dislikes, setDislikes] = useState('');
  const [fit, setFit] = useState({ shirtSize: '', pantsSize: '', shoeSize: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const FIT_FIELDS = [
    ['shirtSize', 'Shirt', 'M'],
    ['pantsSize', 'Pants', '32'],
    ['shoeSize', 'Shoes', '10'],
  ];
  const hasFit = FIT_FIELDS.some(([k]) => (member[k] || '').trim());
  const has = Boolean(hasFit || (member.sizes || '').trim() || (member.likes || '').trim() || (member.dislikes || '').trim());
  if (!has && !canEdit) return null;

  const startEdit = () => {
    setSizes(member.sizes || '');
    setLikes(member.likes || '');
    setDislikes(member.dislikes || '');
    setFit({ shirtSize: member.shirtSize || '', pantsSize: member.pantsSize || '', shoeSize: member.shoeSize || '' });
    setError('');
    setEditing(true);
    setOpen(true);
  };
  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      await onSave(member, {
        ...(member.sizes ? { sizes: sizes.trim() } : {}),
        likes: likes.trim(),
        dislikes: dislikes.trim(),
        shirtSize: fit.shirtSize.trim(),
        pantsSize: fit.pantsSize.trim(),
        shoeSize: fit.shoeSize.trim(),
      });
      setEditing(false);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="shrink-0 px-5 pt-2 text-sm">
      <button
        type="button"
        data-tour="profile"
        aria-expanded={open}
        onClick={() => (has || editing ? setOpen((o) => !o) : startEdit())}
        className="w-full min-h-11 flex items-center justify-between gap-2 text-left text-sm cursor-pointer"
      >
        <span className="flex items-center gap-2 font-medium">
          <Shirt style={{ color: 'var(--vw-accent)' }} className="w-4 h-4" />
          {has ? 'Sizes & likes' : member.isKid ? 'Add sizes & likes' : 'Add your sizes & likes'}
        </span>
        {has && (open ? <ChevronUp className="w-3.5 h-3.5 opacity-60" /> : <ChevronDown className="w-3.5 h-3.5 opacity-60" />)}
      </button>

      {open && !editing && (
        <div className="mt-1 space-y-1 leading-relaxed">
          {hasFit && (
            <div className="grid grid-cols-3 gap-1.5">
              {FIT_FIELDS.filter(([k]) => (member[k] || '').trim()).map(([k, label]) => (
                <div
                  key={k}
                  style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)', borderRadius: 'var(--vw-r-btn)' }}
                  className="border px-2 py-1 text-center"
                >
                  <div style={{ color: 'var(--vw-muted)' }} className="text-[10px] font-semibold uppercase tracking-wide">{label}</div>
                  <div className="font-semibold truncate">{member[k]}</div>
                </div>
              ))}
            </div>
          )}
          {member.sizes && (
            <p>
              <span style={{ color: 'var(--vw-muted)' }} className="font-semibold">{hasFit ? 'Other sizes · ' : 'Sizes · '}</span>
              {member.sizes}
            </p>
          )}
          {member.likes && (
            <p>
              <span style={{ color: 'var(--vw-muted)' }} className="font-semibold">Likes · </span>
              {member.likes}
            </p>
          )}
          {member.dislikes && (
            <p>
              <span style={{ color: 'var(--vw-muted)' }} className="font-semibold">Dislikes · </span>
              {member.dislikes}
            </p>
          )}
          {canEdit && (
            <button type="button" onClick={startEdit} className="min-h-11 pr-4 underline underline-offset-2 opacity-75 hover:opacity-100 cursor-pointer">
              Edit
            </button>
          )}
        </div>
      )}

      {editing && (
        <form onSubmit={save} className="mt-1 space-y-2">
          <div className="grid grid-cols-3 gap-2">
            {FIT_FIELDS.map(([k, label, ph]) => (
              <Field key={k} label={label}>
                <input
                  type="text"
                  value={fit[k]}
                  maxLength={24}
                  onChange={(e) => setFit((f) => ({ ...f, [k]: e.target.value }))}
                  placeholder={ph}
                  aria-label={`${label} size`}
                />
              </Field>
            ))}
          </div>
          {member.sizes && (
            <Field label="Other sizes (clear to remove)">
              <input type="text" value={sizes} maxLength={400} onChange={(e) => setSizes(e.target.value)} />
            </Field>
          )}
          <Field label="Likes">
            <input type="text" value={likes} maxLength={600} onChange={(e) => setLikes(e.target.value)} placeholder="Favourite things" />
          </Field>
          <Field label="Dislikes" error={error}>
            <input type="text" value={dislikes} maxLength={600} onChange={(e) => setDislikes(e.target.value)} placeholder="Things to avoid" />
          </Field>
          <button
            type="submit"
            disabled={saving}
            aria-busy={saving}
            style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF', borderRadius: 'var(--vw-r-btn)' }}
            className="vw-btn w-full"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            style={{ color: 'var(--vw-muted)' }}
            className="w-full min-h-11 cursor-pointer"
          >
            Cancel
          </button>
        </form>
      )}
    </div>
  );
});

function chatSeenKey(aboutId) {
  return `velvet_chat_seen_${aboutId}`;
}

const ColumnChat = memo(function ColumnChat({ compact, aboutId, aboutName, isKid, messages, currentUserId, memberNames, items, request, onGoToItem, onSend, onDelete }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [seenAt, setSeenAt] = useState(() => localStorage.getItem(chatSeenKey(aboutId)) || '');
  const [attachId, setAttachId] = useState('');
  const [replyId, setReplyId] = useState('');
  const [pickOpen, setPickOpen] = useState(false);
  const [flashId, setFlashId] = useState('');
  const listRef = useRef(null);
  const inputRef = useRef(null);

  const itemsById = useMemo(() => Object.fromEntries(items.map((i) => [i.id, i])), [items]);
  const msgById = useMemo(() => Object.fromEntries(messages.map((m) => [m.id, m])), [messages]);
  const whoIs = (id) => (id === currentUserId ? 'You' : memberNames[id] || 'Former member');
  const gone = (id) => !itemsById[id];
  const msgPreview = (m) => (m.text ? m.text : m.item && itemsById[m.item] ? `Gift: ${itemsById[m.item].title}` : 'Gift');

  const unread = messages.filter((m) => m.author !== currentUserId && (!seenAt || m.created > seenAt)).length;
  const last = messages[messages.length - 1];

  // "Chat about this" on a gift card opens the chat with that gift ready to send.
  useEffect(() => {
    if (!request) return;
    setOpen(true);
    setAttachId(request.itemId);
    setReplyId('');
    setPickOpen(false);
  }, [request]);

  // While open, keep scrolled to the newest message and mark everything seen.
  useEffect(() => {
    if (!open) return;
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
    if (last?.created) {
      localStorage.setItem(chatSeenKey(aboutId), last.created);
      setSeenAt(last.created);
    }
  }, [open, messages.length, last?.created, aboutId]);

  // Stop the page behind the sheet from scrolling (iOS rubber-banding).
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Typing "@" opens the list of this person's gifts; the words after it narrow the list.
  const atMatch = draft.match(/(^|\s)@([^\s@]{0,30})$/);
  const query = atMatch ? atMatch[2].toLowerCase() : '';
  const candidates = items
    .filter((i) => !i.givenYear)
    .filter((i) => !query || i.title.toLowerCase().includes(query))
    .slice(0, 30);
  const showPicker = (pickOpen || Boolean(atMatch)) && !attachId;

  const pickItem = (item) => {
    if (atMatch) setDraft((d) => d.replace(/(^|\s)@[^\s@]{0,30}$/, '$1').trimStart());
    setAttachId(item.id);
    setPickOpen(false);
    inputRef.current?.focus();
  };

  const startReply = (m) => {
    setReplyId(m.id);
    inputRef.current?.focus();
  };

  const jumpToMessage = (id) => {
    const el = document.getElementById(`vw-msg-${id}`);
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    setFlashId(id);
    setTimeout(() => setFlashId((cur) => (cur === id ? '' : cur)), 1600);
  };

  const send = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if ((!text && !attachId) || sending) return;
    setSending(true);
    setError('');
    try {
      await onSend(text, { item: attachId, replyTo: replyId });
      setDraft('');
      setAttachId('');
      setReplyId('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const attachItem = attachId ? itemsById[attachId] : null;
  const replyMsg = replyId ? msgById[replyId] : null;

  return (
    <>
      {compact ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Chat about ${aboutName}'s gifts`}
          style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)', color: 'var(--vw-text)', borderRadius: 'var(--vw-r-btn)' }}
          className="min-h-11 shrink-0 px-3.5 border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer active:opacity-80"
        >
          <MessageCircle style={{ color: 'var(--vw-muted)' }} className="w-4 h-4 shrink-0" />
          <span>Chat</span>
          {unread > 0 && (
            <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-600 text-white text-[11px] font-bold flex items-center justify-center">
              {unread}
            </span>
          )}
        </button>
      ) : (
      <button
        type="button"
        onClick={() => setOpen(true)}
        style={{ backgroundColor: 'var(--vw-card)', borderColor: 'var(--vw-border)', color: 'var(--vw-text)' }}
        className="shrink-0 w-full border-t px-4 py-2.5 flex items-center gap-2.5 text-left cursor-pointer active:opacity-80"
      >
        <MessageCircle style={{ color: 'var(--vw-muted)' }} className="w-4 h-4 shrink-0" />
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-medium">Chat about {aboutName}'s gifts</span>
          <span style={{ color: 'var(--vw-muted)' }} className="block text-[11px] truncate">
            {last
              ? `${last.author === currentUserId ? 'You' : memberNames[last.author] || 'Former member'}: ${msgPreview(last)}`
              : isKid
              ? 'Plan gifts together'
              : `Secret — ${aboutName} can't see this`}
          </span>
        </span>
        {unread > 0 && (
          <span className="shrink-0 min-w-5 h-5 px-1.5 rounded-full bg-rose-600 text-white text-[11px] font-bold flex items-center justify-center">
            {unread}
          </span>
        )}
        <ChevronRight className="w-4 h-4 shrink-0 opacity-60" />
      </button>
      )}

      {open && createPortal(
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Chat about ${aboutName}'s gifts`}
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--vw-card)',
              color: 'var(--vw-text)',
              height: 'min(85dvh, 640px)',
              paddingBottom: 'env(safe-area-inset-bottom)',
            }}
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden"
          >
            <div
              style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }}
              className="shrink-0 px-4 py-3 flex items-center gap-3"
            >
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-base truncate">Chat about {aboutName}</h3>
                <p className="text-[11px] text-white/80 flex items-center gap-1">
                  <EyeOff className="w-3 h-3" />
                  {isKid ? 'Everyone on the board can see this' : `${aboutName} can't see this chat`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="w-9 h-9 -mr-1 rounded-full flex items-center justify-center hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              ref={listRef}
              style={{ backgroundColor: 'var(--vw-surface)' }}
              className="flex-1 overflow-y-auto overscroll-contain px-3 py-3 space-y-2"
            >
              {messages.length === 0 && (
                <p style={{ color: 'var(--vw-muted)' }} className="text-sm text-center mt-8 px-6">
                  No messages yet. Talk about what to get {aboutName}, who's splitting what, or ideas you've spotted. Type @ to mention one of their gifts.
                </p>
              )}
              {messages.map((m) => {
                const mine = m.author === currentUserId;
                const quoted = m.replyTo ? msgById[m.replyTo] : null;
                const gift = m.item ? itemsById[m.item] : null;
                const tone = mine ? 'bg-white/15' : '';
                const replyBtn = (
                  <button
                    type="button"
                    onClick={() => startReply(m)}
                    aria-label={`Reply to ${whoIs(m.author)}`}
                    className="hit w-7 h-7 shrink-0 rounded-full flex items-center justify-center opacity-50 hover:opacity-100 cursor-pointer"
                  >
                    <Reply className="w-3.5 h-3.5" />
                  </button>
                );
                return (
                  <div key={m.id} id={`vw-msg-${m.id}`} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                    <span style={{ color: 'var(--vw-muted)' }} className="text-[10px] px-1 mb-0.5">
                      {whoIs(m.author)} · {formatChatTime(m.created)}
                    </span>
                    <div className="flex items-center gap-0.5 max-w-[88%]">
                      {mine && replyBtn}
                      {mine && (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm('Delete this message?')) {
                              onDelete(m.id).catch((err) => setError(getErrorMessage(err)));
                            }
                          }}
                          aria-label="Delete message"
                          className="hit w-7 h-7 shrink-0 rounded-full flex items-center justify-center opacity-40 hover:opacity-100 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <div
                        style={
                          mine
                            ? { backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }
                            : { backgroundColor: 'var(--vw-card)', color: 'var(--vw-text)', borderColor: 'var(--vw-border)' }
                        }
                        className={`min-w-0 px-3 py-2 rounded-2xl text-sm break-words space-y-1.5 ${mine ? 'rounded-br-md' : 'border rounded-bl-md'} ${
                          flashId === m.id ? 'vw-flash' : ''
                        }`}
                      >
                        {m.replyTo && (
                          <button
                            type="button"
                            onClick={() => quoted && jumpToMessage(quoted.id)}
                            style={{ borderColor: mine ? 'rgba(255,255,255,0.6)' : 'var(--vw-accent)' }}
                            className="block w-full text-left border-l-2 pl-2 text-xs opacity-80 cursor-pointer"
                          >
                            <span className="font-semibold block">{quoted ? whoIs(quoted.author) : 'Earlier message'}</span>
                            <span className="block line-clamp-2">{quoted ? msgPreview(quoted) : 'This message was deleted'}</span>
                          </button>
                        )}
                        {m.item && (
                          <button
                            type="button"
                            disabled={!gift}
                            onClick={() => {
                              setOpen(false);
                              onGoToItem(m.item);
                            }}
                            style={mine ? undefined : { backgroundColor: 'var(--vw-surface)' }}
                            className={`w-full flex items-center gap-2 rounded-xl p-1.5 text-left ${tone} ${gift ? 'cursor-pointer' : 'opacity-70'}`}
                          >
                            {gift && itemImage(gift) ? (
                              <img src={itemImage(gift)} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                            ) : (
                              <span className="w-10 h-10 rounded-lg shrink-0 flex items-center justify-center bg-black/10">
                                <Gift className="w-4 h-4" />
                              </span>
                            )}
                            <span className="min-w-0 flex-1">
                              <span className="block text-xs font-semibold leading-snug line-clamp-2">
                                {gift ? gift.title : 'This gift is no longer on the list'}
                              </span>
                              {gift && typeof gift.currentPrice === 'number' && gift.currentPrice > 0 && (
                                <span className="block text-[11px] opacity-80 tabular-nums">${gift.currentPrice.toFixed(2)}</span>
                              )}
                            </span>
                          </button>
                        )}
                        {m.text && <p className="whitespace-pre-wrap">{m.text}</p>}
                      </div>
                      {!mine && replyBtn}
                    </div>
                  </div>
                );
              })}
            </div>

            {error && <p className="shrink-0 px-4 pt-2 text-xs text-rose-600">{error}</p>}

            {showPicker && (
              <div
                style={{ borderColor: 'var(--vw-border)', backgroundColor: 'var(--vw-card)' }}
                className="shrink-0 border-t max-h-44 overflow-y-auto overscroll-contain"
              >
                {candidates.length === 0 ? (
                  <p style={{ color: 'var(--vw-muted)' }} className="px-4 py-3 text-xs">
                    {items.length === 0 ? `${aboutName} has no gifts yet.` : 'No gift matches that.'}
                  </p>
                ) : (
                  candidates.map((it) => (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => pickItem(it)}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-left cursor-pointer active:opacity-70"
                    >
                      {itemImage(it) ? (
                        <img src={itemImage(it)} alt="" className="w-8 h-8 rounded-md object-cover shrink-0" />
                      ) : (
                        <span style={{ backgroundColor: 'var(--vw-surface)' }} className="w-8 h-8 rounded-md shrink-0 flex items-center justify-center">
                          <Gift style={{ color: 'var(--vw-muted)' }} className="w-4 h-4" />
                        </span>
                      )}
                      <span className="min-w-0 flex-1 text-sm truncate">{it.title}</span>
                    </button>
                  ))
                )}
              </div>
            )}

            {(attachItem || replyMsg || (attachId && !attachItem)) && (
              <div style={{ borderColor: 'var(--vw-border)' }} className="shrink-0 border-t px-3 pt-2 space-y-1.5">
                {replyMsg && (
                  <div style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-accent)' }} className="flex items-center gap-2 rounded-lg border-l-2 pl-2.5 pr-1 py-1">
                    <span className="min-w-0 flex-1 text-xs">
                      <span className="font-semibold block">Replying to {whoIs(replyMsg.author)}</span>
                      <span style={{ color: 'var(--vw-muted)' }} className="block truncate">{msgPreview(replyMsg)}</span>
                    </span>
                    <button type="button" onClick={() => setReplyId('')} aria-label="Cancel reply" className="hit w-7 h-7 shrink-0 flex items-center justify-center cursor-pointer">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
                {attachItem && (
                  <div style={{ backgroundColor: 'var(--vw-surface)' }} className="flex items-center gap-2 rounded-lg pl-1.5 pr-1 py-1">
                    {itemImage(attachItem) ? (
                      <img src={itemImage(attachItem)} alt="" className="w-8 h-8 rounded-md object-cover shrink-0" />
                    ) : (
                      <Gift style={{ color: 'var(--vw-muted)' }} className="w-4 h-4 mx-2 shrink-0" />
                    )}
                    <span className="min-w-0 flex-1 text-xs font-medium truncate">{attachItem.title}</span>
                    <button type="button" onClick={() => setAttachId('')} aria-label="Remove gift" className="hit w-7 h-7 shrink-0 flex items-center justify-center cursor-pointer">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            <form
              onSubmit={send}
              style={{ borderColor: 'var(--vw-border)' }}
              className={`shrink-0 p-2.5 flex items-center gap-2 ${attachItem || replyMsg || showPicker ? '' : 'border-t'}`}
            >
              <button
                type="button"
                onClick={() => {
                  if (attachId) setAttachId('');
                  else setPickOpen((v) => !v);
                }}
                aria-label="Mention a gift"
                aria-pressed={showPicker}
                style={{ borderColor: 'var(--vw-border)', color: showPicker ? 'var(--vw-accent)' : 'var(--vw-muted)' }}
                className="hit w-10 h-10 shrink-0 rounded-full border flex items-center justify-center cursor-pointer"
              >
                <Gift className="w-4 h-4" />
              </button>
              <input
                ref={inputRef}
                type="text"
                value={draft}
                maxLength={1000}
                enterKeyHint="send"
                autoComplete="off"
                onChange={(e) => setDraft(e.target.value)}
                placeholder={attachItem ? 'Add a message (optional)' : 'Message, or @ to mention a gift'}
                style={{
                  backgroundColor: 'var(--vw-input)',
                  borderColor: 'var(--vw-border)',
                  color: 'var(--vw-text)',
                }}
                className="flex-1 min-w-0 h-10 px-4 rounded-full border text-base focus:outline-none"
              />
              <button
                type="submit"
                disabled={(!draft.trim() && !attachId) || sending}
                aria-label="Send message"
                style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }}
                className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          </div>
        </div>,
        document.getElementById('vw-portal') || document.body
      )}
    </>
  );
});

const GiftColumn = memo(function GiftColumn({
  member,
  items,
  currentUser,
  isBoardManager,
  onAddItem,
  onEditItem,
  onClaimShare,
  onReleaseShare,
  onDeleteItem,
  onBulkDeleteItems,
  messages,
  memberNames,
  onSendMessage,
  onDeleteMessage,
  easyMode,
  newIds,
  loading,
  onSaveProfile,
  onMarkBought,
  onPayBuyer,
  onMarkPaid,
  onUndoBought,
  onMarkGiven,
  onUndoGiven,
  prefill,
  onPrefillUsed,
}) {
  const isKid = Boolean(member.isKid);
  const isManagerOfKid =
    isKid &&
    (isBoardManager ||
      (Array.isArray(member.managerIds) && member.managerIds.includes(currentUser.id)));
  const isOwnList = !isKid && member.id === currentUser.id;
  const canEditColumnItems = isOwnList || isManagerOfKid;
  const isSpoilerProtectedForMe = isOwnList;

  const bdayInfo = useMemo(() => getBirthdayCountdown(member.birthday), [member.birthday]);

  // Until you pick a sort yourself, a list its owner has arranged shows in their order.
  const [pickedSort, setSortBy] = useState('');
  const arranged = items.some((i) => i.sortOrder > 0);
  const sortBy = pickedSort || (arranged ? 'custom' : 'newest');
  const [draftOrder, setDraftOrder] = useState(null); // ids, while a new order is being saved
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const [title, setTitle] = useState('');
  const [link, setLink] = useState('');
  const [notes, setNotes] = useState('');
  const [price, setPrice] = useState('');
  const [selectedDenom, setSelectedDenom] = useState(1);
  const [multiple, setMultiple] = useState(false);
  const [editMultiple, setEditMultiple] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [columnError, setColumnError] = useState('');
  const [fieldError, setFieldError] = useState({}); // { link, price }: shown under that box
  const [starNow, setStarNow] = useState({}); // stars show straight away, before the server answers
  const [busyItemId, setBusyItemId] = useState('');

  const [editingItemId, setEditingItemId] = useState('');
  const [photo, setPhoto] = useState(null);
  const [adding, setAdding] = useState(false);
  const [looking, setLooking] = useState(false);
  const [lookupMsg, setLookupMsg] = useState('');
  const [fetchedImage, setFetchedImage] = useState('');
  const [editFetchedImage, setEditFetchedImage] = useState('');
  const [fetchedOriginal, setFetchedOriginal] = useState(0);
  const lastLookedRef = useRef('');
  useEffect(() => {
    if (!prefill) return;
    const norm = normalizeUrl(prefill.link);
    setAdding(true);
    setLink(norm.valid ? norm.value : prefill.link);
    lastLookedRef.current = norm.valid ? norm.value : '';
    setTitle(prefill.title || '');
    setPrice(prefill.price ? String(prefill.price).replace(/[^0-9.]/g, '') : '');
    setFetchedImage(prefill.image || '');
    const was = parsePrice(prefill.original || '');
    setFetchedOriginal(was || 0);
    setLookupMsg('Filled in from the page you were on. Check it looks right, then add it.');
    onPrefillUsed?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill]);
  // Ask the server to read the product page, then fill in whatever is still empty.
  const lookupLink = async (rawLink, fill) => {
    const norm = normalizeUrl(rawLink);
    if (!norm.valid || !norm.value || lastLookedRef.current === norm.value) return;
    lastLookedRef.current = norm.value;
    setLooking(true);
    setLookupMsg('');
    try {
      const r = await pb.send('/api/velvet/unfurl', { method: 'POST', body: { url: norm.value } });
      if (r?.ok) {
        fill(r);
        setLookupMsg(
          r.blocked
            ? 'That shop blocks automatic reading, so only the name came from the link. Add the price yourself, or use Add from any site in the menu.'
            : 'Filled in what we could find. Check it looks right.'
        );
      } else {
        setLookupMsg(
          r?.blocked
            ? 'That shop blocks automatic reading. Add the details yourself, or use Add from any site in the menu.'
            : "Couldn't read that page. Add the details yourself."
        );
      }
    } catch {
      setLookupMsg("Couldn't read that page. Add the details yourself.");
    } finally {
      setLooking(false);
    }
  };
  const fillAdd = (r) => {
    setTitle((t) => t || r.title || '');
    setPrice((pr) => pr || (r.price ? String(r.price) : ''));
    if (r.image) setFetchedImage(r.image);
    if (r.original) setFetchedOriginal(r.original);
  };
  const fillEdit = (r) => {
    setEditTitle((t) => t || r.title || '');
    setEditPrice((pr) => pr || (r.price ? String(r.price) : ''));
    if (r.image) setEditFetchedImage(r.image);
  };
  const [splitOpenId, setSplitOpenId] = useState('');
  const addFormRef = useRef(null);
  useEffect(() => {
    if (adding) addFormRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [adding]);
  const [editPhoto, setEditPhoto] = useState(null);
  const [editPhotoRemoved, setEditPhotoRemoved] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editLink, setEditLink] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const editTitleInputRef = useRef(null);

  const allVisibleItems = useMemo(() => {
    const filtered = isSpoilerProtectedForMe ? items.filter((item) => !item.isSecret) : [...items];
    filtered.sort((a, b) => {
      if (sortBy === 'custom' && (draftOrder || arranged)) {
        // Gifts added since the list was arranged have no place yet: newest first, at the top.
        const place = (i) => (draftOrder ? draftOrder.indexOf(i.id) + 1 : i.sortOrder || 0);
        return place(a) - place(b) || new Date(b.created || 0) - new Date(a.created || 0);
      }
      if (Boolean(a.isMostWanted) !== Boolean(b.isMostWanted)) return a.isMostWanted ? -1 : 1;
      if (sortBy === 'oldest') {
        return new Date(a.created || 0) - new Date(b.created || 0);
      }
      if (sortBy === 'price-asc') {
        const pa = typeof a.currentPrice === 'number' && a.currentPrice > 0 ? a.currentPrice : Infinity;
        const pbVal = typeof b.currentPrice === 'number' && b.currentPrice > 0 ? b.currentPrice : Infinity;
        return pa - pbVal;
      }
      if (sortBy === 'price-desc') {
        const pa = typeof a.currentPrice === 'number' && a.currentPrice > 0 ? a.currentPrice : -1;
        const pbVal = typeof b.currentPrice === 'number' && b.currentPrice > 0 ? b.currentPrice : -1;
        return pbVal - pa;
      }
      return new Date(b.created || 0) - new Date(a.created || 0);
    });
    return filtered;
  }, [items, isSpoilerProtectedForMe, sortBy, arranged, draftOrder]);
  const visibleItems = useMemo(() => allVisibleItems.filter((i) => !i.givenYear), [allVisibleItems]);
  const givenItems = useMemo(
    () => allVisibleItems.filter((i) => i.givenYear).sort((a, b) => b.givenYear - a.givenYear),
    [allVisibleItems]
  );
  const [showGiven, setShowGiven] = useState(false);

  const canArrange = canEditColumnItems && sortBy === 'custom' && !selectMode && !easyMode && visibleItems.length > 1;
  const saveOrder = async (ids, movedId) => {
    setDraftOrder(ids);
    setColumnError('');
    const at = ids.indexOf(movedId);
    const placeOf = (id) => (id ? items.find((i) => i.id === id)?.sortOrder || 0 : 0);
    const before = placeOf(ids[at - 1]);
    const after = at + 1 < ids.length ? placeOf(ids[at + 1]) : before + 2;
    const between = (before + after) / 2;
    // Usually only the moved gift needs saving; the first time, every gift gets a place.
    const everyPlaced = ids.every((id) => id === movedId || placeOf(id) > 0);
    const changes =
      everyPlaced && between - before > 0.001 && after - between > 0.001
        ? [[movedId, between]]
        : ids.map((id, i) => [id, i + 1]).filter(([id, n]) => placeOf(id) !== n);
    try {
      await Promise.all(changes.map(([id, n]) => onEditItem(items.find((i) => i.id === id), { sortOrder: n })));
    } catch (err) {
      setColumnError(getErrorMessage(err));
    } finally {
      setDraftOrder(null);
      setSavingOrder(false);
    }
  };
  const [savingOrder, setSavingOrder] = useState(false);
  const gripFor = useDragOrder({
    ids: visibleItems.map((i) => i.id),
    elementFor: (id) => document.getElementById(`gift-${id}`),
    onDrop: (ids, movedId) => {
      setSavingOrder(true);
      saveOrder(ids, movedId);
    },
  });
  const [chatReq, setChatReq] = useState(null);

  // From a chat message back to the gift card: scroll to it and flash it.
  const goToItem = useCallback(
    (id) => {
      if (items.find((i) => i.id === id)?.givenYear) setShowGiven(true);
      setTimeout(() => {
        const el = document.getElementById(`gift-${id}`);
        if (!el) return;
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        el.classList.add('vw-flash');
        setTimeout(() => el.classList.remove('vw-flash'), 1700);
      }, 250);
    },
    [items]
  );
  const discussBtn = (item) =>
    isOwnList ? null : (
      <button
        type="button"
        onClick={() => setChatReq({ itemId: item.id, n: Date.now() })}
        aria-label={`Chat about ${item.title}`}
        style={{ color: 'var(--vw-muted)' }}
        className="hit w-8 h-8 shrink-0 rounded-full flex items-center justify-center cursor-pointer"
      >
        <MessageCircle className="w-4 h-4" />
      </button>
    );

  useEffect(() => {
    setEditingItemId('');
    setColumnError('');
    setSelectMode(false);
    setSelectedIds([]);
    setConfirmDeleteId('');
    setConfirmBulkDelete(false);
  }, [member.id]);

  useEffect(() => {
    if (editingItemId && !visibleItems.some((i) => i.id === editingItemId)) {
      setEditingItemId('');
    }
    setSelectedIds((prev) => prev.filter((id) => visibleItems.some((i) => i.id === id)));
  }, [editingItemId, visibleItems]);

  useEffect(() => {
    if (editingItemId && editTitleInputRef.current) {
      editTitleInputRef.current.focus();
    }
  }, [editingItemId]);

  const toggleSelectId = (id) => {
    setConfirmBulkDelete(false);
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0 || busyItemId) return;
    setBusyItemId('bulk');
    setColumnError('');
    try {
      const unfold = await foldAway(selectedIds.map((id) => document.getElementById(`gift-${id}`)));
      try {
        await onBulkDeleteItems(selectedIds);
      } catch (err) {
        unfold();
        throw err;
      }
      setSelectedIds([]);
      setSelectMode(false);
      setConfirmBulkDelete(false);
    } catch (err) {
      setColumnError(getErrorMessage(err));
    } finally {
      setBusyItemId('');
    }
  };

  const starredCount = items.filter((i) => i.isMostWanted && !i.isSecret).length;

  const toggleMostWanted = (item) => {
    if (!item.isMostWanted && starredCount >= MAX_MOST_WANTED) {
      setColumnError(`You can star up to ${MAX_MOST_WANTED} most-wanted gifts. Unstar one first.`);
      return;
    }
    setColumnError('');
    const next = !item.isMostWanted;
    if (busyItemId) return;
    setStarNow({ [item.id]: next });
    runItemAction(item.id, () => onEditItem(item, { isMostWanted: next })).finally(() => setStarNow({}));
  };

  const startEditing = (item) => {
    if (!canEditColumnItems) return;
    setColumnError('');
    setFieldError({});
    setAdding(false);
    setConfirmDeleteId('');
    setEditingItemId(item.id);
    setEditPhoto(null);
    setEditFetchedImage('');
    setLookupMsg('');
    lastLookedRef.current = '';
    setEditPhotoRemoved(false);
    setEditTitle(item.title || '');
    setEditLink(item.link || '');
    setEditNotes(item.notes || '');
    setEditMultiple(Boolean(item.allowMultiple));
    setEditPrice(
      typeof item.currentPrice === 'number' && item.currentPrice > 0
        ? String(item.currentPrice)
        : ''
    );
  };

  const cancelEditing = useCallback(() => {
    setEditPhoto(null);
    setEditPhotoRemoved(false);
    setEditingItemId('');
    setEditTitle('');
    setEditLink('');
    setEditNotes('');
    setEditPrice('');
  }, []);

  const handleSaveEdit = async (e, item) => {
    e.preventDefault();
    if (!canEditColumnItems || !editTitle.trim() || savingEdit) return;
    setColumnError('');
    setFieldError({});

    const normalizedLink = normalizeUrl(editLink);
    if (!normalizedLink.valid) {
      setFieldError({ link: "That doesn't look like a web address. Fix it or leave it blank." });
      return;
    }

    const nextPrice = parsePrice(editPrice);
    if (editPrice.trim() && nextPrice === null) {
      setFieldError({ price: 'Use numbers only, like 24.99.' });
      return;
    }

    setSavingEdit(true);
    try {
      let nextOriginalPrice = nextPrice;
      if (nextPrice !== null) {
        if (typeof item.originalPrice === 'number' && item.originalPrice > nextPrice) {
          nextOriginalPrice = item.originalPrice;
        } else if (typeof item.currentPrice === 'number' && item.currentPrice > nextPrice) {
          nextOriginalPrice = item.currentPrice;
        }
      }

      const updates = {
        title: editTitle.trim(),
        link: normalizedLink.value,
        notes: editNotes.trim(),
        currentPrice: nextPrice,
        originalPrice: nextOriginalPrice,
        allowMultiple: editMultiple,
      };
      if (editPhoto) updates.photo = editPhoto;
      else if (editFetchedImage && !item.photo && !item.imageUrl && !editPhotoRemoved) updates.imageUrl = editFetchedImage;
      else if (editPhotoRemoved && item.photo) updates.photo = null;
      await onEditItem(item, updates);
      cancelEditing();
    } catch (err) {
      setColumnError(getErrorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setColumnError('');
    setFieldError({});

    const normalizedLink = normalizeUrl(link);
    if (!normalizedLink.valid) {
      setFieldError({ link: "That doesn't look like a web address. Fix it or leave it blank." });
      return;
    }

    const parsedPrice = parsePrice(price);
    if (price.trim() && parsedPrice === null) {
      setFieldError({ price: 'Use numbers only, like 24.99.' });
      return;
    }

    const secretMode = isKid ? !isManagerOfKid : !isOwnList;

    setSubmitting(true);
    try {
      await onAddItem({
        recipientId: member.id,
        recipientType: isKid ? 'kid' : 'user',
        title: title.trim(),
        link: normalizedLink.value,
        notes: notes.trim(),
        price: parsedPrice,
        initialDenom: secretMode ? selectedDenom : null,
        isSecret: secretMode,
        photo,
        imageUrl: !photo && fetchedImage ? fetchedImage : '',
        originalPrice: fetchedOriginal || null,
        allowMultiple: !secretMode && multiple,
      });
      setMultiple(false);
      setFetchedImage('');
      setFetchedOriginal(0);
      setLookupMsg('');
      lastLookedRef.current = '';
      setPhoto(null);
      setAdding(false);
      setTitle('');
      setLink('');
      setNotes('');
      setPrice('');
      setSelectedDenom(1);
    } catch (err) {
      setColumnError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const deleteItem = async (id) => {
    const unfold = await foldAway([document.getElementById(`gift-${id}`)]);
    try {
      await onDeleteItem(id);
    } catch (err) {
      unfold();
      throw err;
    }
  };

  const runItemAction = async (itemId, actionFn) => {
    if (busyItemId) return;
    setColumnError('');
    setBusyItemId(itemId);
    try {
      await actionFn();
      setConfirmDeleteId('');
    } catch (err) {
      setColumnError(getErrorMessage(err));
    } finally {
      setBusyItemId('');
    }
  };

  const headerHighlighted = false; // calm, uniform headers: no filled colour band

  return (
    <section
      style={{
        backgroundColor: 'var(--vw-card)',
        borderColor: bdayInfo?.isToday ? '#F59E0B' : 'var(--vw-border)',
        borderRadius: 'var(--vw-r-card)',
      }}
      className={`snap-center shrink-0 w-[88vw] sm:w-[375px] border flex flex-col max-h-full overflow-hidden ${
        bdayInfo?.isToday ? 'ring-2 ring-amber-400/60' : ''
      }`}
    >
      <div data-scroller className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
      <div
        style={{ backgroundColor: 'var(--vw-card)', color: 'var(--vw-text)', borderColor: 'var(--vw-border)' }}
        className="px-5 pt-5 pb-3 border-b space-y-1.5"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-semibold text-xl flex items-center gap-2 min-w-0">
            {isKid && !member.imported && <Baby style={{ color: 'var(--vw-muted)' }} className="w-4 h-4 shrink-0" />}
            <span className="truncate">{isOwnList ? 'Your list' : member.name}</span>
          </h2>
          {(bdayInfo?.isToday || bdayInfo?.isSoon) && (
            <span className="text-xs font-medium text-amber-600 shrink-0">
              {bdayInfo.isToday ? 'Birthday today' : `Birthday in ${bdayInfo.daysUntil} ${bdayInfo.daysUntil === 1 ? 'day' : 'days'}`}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 text-xs">
          <p style={{ color: 'var(--vw-muted)' }}>
            {loading ? 'Loading...' : <><RollingNumber value={visibleItems.length} /> {visibleItems.length === 1 ? 'idea' : 'ideas'}</>}
            {(() => {
              const sale = visibleItems.filter((i) => typeof i.currentPrice === 'number' && i.currentPrice > 0 && i.originalPrice > i.currentPrice).length;
              return sale > 0 ? <span style={{ color: 'var(--vw-good)' }} className="font-medium"> · {sale} on sale</span> : null;
            })()}
            {isSpoilerProtectedForMe && <span className="block">Claims are hidden</span>}
            {member.imported ? ' · imported list' : isKid ? ` · ${isManagerOfKid ? 'child you manage' : 'child'}` : ''}
            {!isOwnList && member.birthday && !(bdayInfo?.isToday || bdayInfo?.isSoon) ? ` · ${member.birthday}` : ''}
          </p>

          <div className="flex items-center gap-1.5">
            {canEditColumnItems && visibleItems.length > 0 && !easyMode && (
              <button
                type="button"
                onClick={() => {
                  setSelectMode((prev) => !prev);
                  setSelectedIds([]);
                  setConfirmBulkDelete(false);
                }}
                style={
                  selectMode
                    ? { backgroundColor: 'var(--vw-accent)', color: 'var(--vw-on-accent)' }
                    : { color: 'var(--vw-muted)' }
                }
                className="px-3 min-h-11 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>{selectMode ? 'Done' : 'Select'}</span>
              </button>
            )}

            <div
              style={
                headerHighlighted
                  ? { backgroundColor: 'rgba(255,255,255,0.16)', color: '#FFFFFF' }
                  : { color: 'var(--vw-muted)' }
              }
              className={`relative items-center gap-1.5 pl-3 min-h-11 ${easyMode ? 'hidden' : 'inline-flex'}`}
            >
              <ArrowUpDown className="w-3.5 h-3.5 opacity-80" />
              <span className="text-xs font-medium leading-none whitespace-nowrap">
                {sortBy === 'custom' && !canEditColumnItems ? 'Their order' : (SORT_OPTIONS.find((o) => o.id === sortBy) || SORT_OPTIONS[0]).short}
              </span>
              {/* Real select laid invisibly over the label: 16px so iOS doesn't zoom, but it looks small. */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort gifts"
                className="absolute inset-0 w-full h-full opacity-0 text-base cursor-pointer"
              >
                {SORT_OPTIONS.filter((opt) => opt.id !== 'custom' || canEditColumnItems || arranged).map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-neutral-900 text-white">
                    {opt.id === 'custom' && !canEditColumnItems ? 'Their order' : opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>


        <div className="flex items-stretch gap-2 pt-1.5">
          <button
            type="button"
            onClick={() => {
              setFieldError({});
              cancelEditing();
              setAdding((v) => !v);
            }}
            aria-expanded={adding}
            style={
              adding
                ? { backgroundColor: 'var(--vw-surface)', color: 'var(--vw-text)', borderRadius: 'var(--vw-r-btn)' }
                : { backgroundColor: 'var(--vw-primary)', color: '#FFFFFF', borderRadius: 'var(--vw-r-btn)' }
            }
            className="vw-btn flex-1 min-w-0 px-3!"
          >
            <SwapIcon on={adding} off={isOwnList || (isKid && isManagerOfKid) ? Plus : Lock} onIcon={X} className="w-4 h-4" />
            <span className="truncate">
              {adding ? 'Cancel' : isOwnList ? 'Add to my wishlist' : isKid && isManagerOfKid ? `Add to ${member.name}'s list` : 'Log a secret gift'}
            </span>
          </button>
          {!isOwnList && (
            <ColumnChat
              compact
              aboutId={member.id}
              aboutName={member.name}
              isKid={isKid}
              messages={messages || []}
              currentUserId={currentUser.id}
              memberNames={memberNames}
              items={items}
              request={chatReq}
              onGoToItem={goToItem}
              onSend={(text, extra) => onSendMessage(member.id, text, extra)}
              onDelete={onDeleteMessage}
            />
          )}
        </div>
      </div>
      {adding && (
        <form
          ref={addFormRef}
          onSubmit={handleSubmit}
          style={{ backgroundColor: 'var(--vw-card)', borderColor: 'var(--vw-border)' }}
          className="vw-reveal px-5 pt-3 border-b space-y-2"
        >
          {!canEditColumnItems && (
            <p style={{ color: 'var(--vw-muted)' }} className="text-sm flex items-center gap-1.5 pb-1">
              <EyeOff className="w-4 h-4 shrink-0" />
              {member.name} won't see this.
            </p>
          )}
          <Field
            label="Link"
            error={fieldError.link}
            hint={
              (looking || lookupMsg) && (
                <>
                  {looking && <Loader2 className="w-3 h-3 animate-spin shrink-0" />}
                  {looking ? 'Looking up the details...' : lookupMsg}
                </>
              )
            }
          >
            <input
              type="text"
              inputMode="url"
              autoCapitalize="off"
              autoCorrect="off"
              placeholder="Paste one to fill in the rest"
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                lastLookedRef.current = '';
              }}
              onBlur={() => lookupLink(link, fillAdd)}
              onPaste={(e) => {
                const pasted = e.clipboardData?.getData('text') || '';
                setTimeout(() => lookupLink(pasted, fillAdd), 0);
              }}
            />
          </Field>
          <div className="flex items-start gap-2">
            <div className="flex-1 min-w-0">
              <Field label="Gift">
                <input type="text" placeholder="What is it?" value={title} onChange={(e) => setTitle(e.target.value)} />
              </Field>
            </div>
            <PhotoPicker
              file={photo}
              existingUrl={fetchedImage}
              onPick={setPhoto}
              onClear={() => {
                setPhoto(null);
                setFetchedImage('');
              }}
              onError={setColumnError}
            />
          </div>
          <Field label="Price" error={fieldError.price}>
            <input type="text" inputMode="decimal" placeholder="0.00" value={price} onChange={(e) => setPrice(sanitizePriceInput(e.target.value))} />
          </Field>
          <Field label="Size, colour or note">
            <input type="text" placeholder="Optional" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>

          {canEditColumnItems && <SwitchRow {...MULTIPLE_ROW} on={multiple} onChange={setMultiple} />}
          {!canEditColumnItems && (
            <div role="group" aria-label="How much you're getting" className="flex gap-2">
              {[[1, 'All of it'], [2, 'Half'], [3, 'Third'], [4, 'Quarter']].map(([denom, label]) => (
                <button
                  key={denom}
                  type="button"
                  aria-pressed={selectedDenom === denom}
                  onClick={() => setSelectedDenom(denom)}
                  style={
                    selectedDenom === denom
                      ? { backgroundColor: 'var(--vw-accent)', color: 'var(--vw-on-accent)', borderColor: 'var(--vw-accent)', borderRadius: 'var(--vw-r-btn)' }
                      : { backgroundColor: 'transparent', color: 'var(--vw-text)', borderColor: 'var(--vw-border)', borderRadius: 'var(--vw-r-btn)' }
                  }
                  className="flex-1 min-h-11 text-sm border whitespace-nowrap cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <div style={{ backgroundColor: 'var(--vw-card)' }} className="sticky bottom-0 pt-1 pb-4">
            <button
              type="submit"
              disabled={!title.trim() || submitting}
              aria-busy={submitting}
              style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF', borderRadius: 'var(--vw-r-btn)' }}
              className="vw-btn w-full"
            >
              {submitting ? 'Saving...' : 'Add gift'}
            </button>
          </div>
        </form>
      )}
      {selectMode && canEditColumnItems && (
      <div style={{ backgroundColor: 'var(--vw-card)' }} className="sticky top-0 z-10 px-3 py-2">
          <div style={{ backgroundColor: 'var(--vw-surface)' }} className="flex items-center justify-between gap-2 text-sm pl-3 pr-1.5 py-1 rounded-xl">
            <button
              type="button"
              onClick={() =>
                setSelectedIds(
                  selectedIds.length === visibleItems.length ? [] : visibleItems.map((i) => i.id)
                )
              }
              className="min-h-11 pr-3 underline underline-offset-2 cursor-pointer"
            >
              {selectedIds.length === visibleItems.length ? 'Clear' : 'Select all'}
            </button>

            {selectedIds.length > 0 && (
              confirmBulkDelete ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyItemId === 'bulk'}
                    onClick={handleBulkDelete}
                    className="px-3 min-h-11 rounded-lg bg-rose-600 text-white text-sm font-semibold cursor-pointer"
                  >
                    {busyItemId === 'bulk' ? 'Deleting...' : `Yes, delete ${selectedIds.length}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmBulkDelete(false)}
                    style={{ backgroundColor: 'var(--vw-card)' }}
                    className="px-3 min-h-11 rounded-lg text-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(true)}
                  className="px-3 min-h-11 rounded-lg bg-rose-600 text-white text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete ({selectedIds.length})</span>
                </button>
              )
            )}
          </div>
      </div>
      )}
      <ColumnProfile member={member} canEdit={isOwnList || isManagerOfKid} onSave={onSaveProfile} />

      {columnError && (
        <div className="mx-3 mt-3 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-600 flex items-center justify-between gap-2">
          <span>{columnError}</span>
          <button
            type="button"
            onClick={() => setColumnError('')}
            aria-label="Dismiss error"
            className="shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="p-4 space-y-3">
        {loading ? (
          <GiftSkeletons />
        ) : visibleItems.length === 0 ? (
          <div
            style={{
              borderColor: 'var(--vw-border)',
              color: 'var(--vw-muted)',
              backgroundColor: 'var(--vw-card)',
              borderRadius: 'var(--vw-r-inner)',
            }}
            className="text-center py-8 px-4 text-sm border border-dashed"
          >
            {isOwnList
              ? 'Nothing here yet. Add something you would love.'
              : isKid && isManagerOfKid
              ? `Nothing on ${member.name}'s list yet. Add the first idea.`
              : `${member.name} hasn't added anything yet. You can still log a secret gift.`}
          </div>
        ) : (
          visibleItems.map((item) => {
            const summary = !isSpoilerProtectedForMe
              ? getClaimSummary(item, currentUser.id)
              : {
                  claimedUnits: 0,
                  isFullyClaimed: false,
                  myClaim: null,
                  others: [],
                  given: [],
                  availableDenoms: [1, 2, 3, 4],
                  remainingUnits: 10000,
                };

            // Everyone gives a whole one here, so "1/1" would only confuse.
            const shareText = (c) => (item.allowMultiple && c.denom === 1 ? '' : `: ${denomLabel(c.denom)}`);
            const iGave = summary.given.filter((c) => c.userId === currentUser.id).length;
            const isEditing = canEditColumnItems && editingItemId === item.id;
            const isSelected = selectedIds.includes(item.id);
            const hasLink = Boolean(item.link);
            const hasCurrentPrice = typeof item.currentPrice === 'number' && item.currentPrice > 0;
            const hasOriginalPrice = typeof item.originalPrice === 'number' && item.originalPrice > 0;
            const hasPriceDrop = hasCurrentPrice && hasOriginalPrice && item.currentPrice < item.originalPrice;
            const savingsPercent = hasPriceDrop
              ? Math.max(1, Math.round(((item.originalPrice - item.currentPrice) / item.originalPrice) * 100))
              : 0;
            const isBusy = busyItemId === item.id;
            const starred = starNow[item.id] ?? Boolean(item.isMostWanted);

            return (
              <div
                key={item.id}
                id={`gift-${item.id}`}
                style={{
                  backgroundColor: 'var(--vw-card)',
                  borderColor: isSelected ? 'var(--vw-accent)' : starred ? '#F59E0B' : 'var(--vw-border)',
                  borderRadius: 'var(--vw-r-inner)',
                }}
                className={`border transition ${isEditing ? '' : 'overflow-hidden'} ${summary.isFullyClaimed && !summary.myClaim ? 'opacity-70' : ''} ${
                  isSelected ? 'ring-2 ring-amber-400/50' : ''
                }`}
              >
                {isEditing ? (
                  <form
                    onSubmit={(e) => handleSaveEdit(e, item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        e.preventDefault();
                        cancelEditing();
                      }
                    }}
                    className="vw-reveal p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between -mt-2">
                      <span style={{ color: 'var(--vw-text)' }} className="text-sm font-semibold">Edit gift</span>
                      <button
                        type="button"
                        onClick={cancelEditing}
                        style={{ color: 'var(--vw-muted)' }}
                        className="min-h-11 pl-4 text-sm cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="flex items-start gap-2">
                      <div className="flex-1 min-w-0">
                        <Field label="Gift">
                          <input ref={editTitleInputRef} type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                        </Field>
                      </div>
                      <PhotoPicker
                        file={editPhoto}
                        existingUrl={!editPhotoRemoved && item.photo ? itemImage(item) : ''}
                        onPick={(f) => {
                          setEditPhoto(f);
                          setEditPhotoRemoved(false);
                        }}
                        onClear={() => {
                          setEditPhoto(null);
                          setEditPhotoRemoved(true);
                        }}
                        onError={setColumnError}
                      />
                    </div>
                    <Field label="Price" error={fieldError.price}>
                      <input type="text" inputMode="decimal" value={editPrice} onChange={(e) => setEditPrice(sanitizePriceInput(e.target.value))} placeholder="0.00" />
                    </Field>
                    <Field label="Size, colour or note">
                      <input type="text" value={editNotes} onChange={(e) => setEditNotes(e.target.value)} placeholder="Optional" />
                    </Field>
                    <Field label="Link" error={fieldError.link}>
                      <input
                        type="text"
                        inputMode="url"
                        autoCapitalize="off"
                        autoCorrect="off"
                        value={editLink}
                        onChange={(e) => {
                          setEditLink(e.target.value);
                          lastLookedRef.current = '';
                        }}
                        onBlur={() => lookupLink(editLink, fillEdit)}
                        placeholder="Optional"
                      />
                    </Field>

                    {!item.isSecret && <SwitchRow {...MULTIPLE_ROW} on={editMultiple} onChange={setEditMultiple} />}

                    <div style={{ backgroundColor: 'var(--vw-card)' }} className="sticky bottom-0 py-2 -mb-2">
                      <button
                        type="submit"
                        disabled={!editTitle.trim() || savingEdit}
                        aria-busy={savingEdit}
                        style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF', borderRadius: 'var(--vw-r-btn)' }}
                        className="vw-btn w-full"
                      >
                        {savingEdit ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div
                      onClick={selectMode && canEditColumnItems ? () => toggleSelectId(item.id) : undefined}
                      className={`p-4 ${canEditColumnItems ? 'pb-1' : ''} ${selectMode && canEditColumnItems ? 'cursor-pointer' : ''}`}
                    >
                      <div className="flex items-start gap-2.5">
                        {selectMode && canEditColumnItems && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSelectId(item.id);
                            }}
                            style={{ color: 'var(--vw-accent)' }}
                            className="mt-0.5 shrink-0 cursor-pointer"
                          >
                            {isSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                          </button>
                        )}

                        {itemImage(item) && (
                          <img
                            src={itemImage(item)}
                            alt=""
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                            className="w-14 h-14 rounded-lg object-cover shrink-0 border border-black/10"
                          />
                        )}

                        <div className="flex-1 min-w-0">
                          {((item.isMostWanted && !item.isSecret && !canEditColumnItems) || newIds?.has(item.id)) && (
                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                              {item.isMostWanted && !item.isSecret && !canEditColumnItems && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600">
                                  <Star className="w-3 h-3 fill-current" />
                                  Most wanted
                                </span>
                              )}
                              {newIds?.has(item.id) && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                  New
                                </span>
                              )}
                            </div>
                          )}
                          {hasLink && !selectMode ? (
                            <a href={item.link} target="_blank" rel="noopener noreferrer" className="group block">
                              <div className="flex items-start justify-between gap-2">
                                <h3
                                  style={{ color: 'var(--vw-text)' }}
                                  className={`font-medium text-base leading-snug group-hover:underline ${
                                    summary.isFullyClaimed ? 'line-through opacity-75' : ''
                                  }`}
                                >
                                  {item.title}
                                </h3>
                                <ExternalLink style={{ color: 'var(--vw-accent)' }} className="w-4 h-4 shrink-0 mt-0.5" />
                              </div>

                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                <span
                                  style={{ backgroundColor: 'var(--vw-surface)', color: 'var(--vw-text)' }}
                                  className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md"
                                >
                                  {getDomain(item.link)}
                                </span>
                              </div>
                            </a>
                          ) : (
                            <h3
                              style={{ color: 'var(--vw-text)' }}
                              className={`font-medium text-base leading-snug ${
                                summary.isFullyClaimed ? 'line-through opacity-75' : ''
                              }`}
                            >
                              {item.title}
                            </h3>
                          )}

                          {hasCurrentPrice && (
                            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span style={{ color: 'var(--vw-text)' }} className="text-base font-bold leading-none tabular-nums">
                                <RollingNumber value={`$${item.currentPrice.toFixed(2)}`} />
                              </span>
                              {hasPriceDrop && (
                                <>
                                  <span style={{ color: 'var(--vw-muted)' }} className="text-xs line-through tabular-nums">
                                    ${item.originalPrice.toFixed(2)}
                                  </span>
                                  <span
                                    style={{ backgroundColor: '#047857', color: '#FFFFFF' }}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full"
                                  >
                                    <TrendingDown className="w-3 h-3" />
                                    Save ${(item.originalPrice - item.currentPrice).toFixed(2)} · {savingsPercent}%
                                  </span>
                                </>
                              )}
                            </div>
                          )}

                          {canEditColumnItems && item.link && ['blocked', 'no-price', 'unavailable'].includes(item.priceNote) && (
                            <p style={{ color: 'var(--vw-muted)' }} className="text-[11px] mt-1.5">
                              {item.priceNote === 'blocked'
                                ? "This shop blocks price checks. Tap Edit to set the price yourself."
                                : item.priceNote === 'unavailable'
                                ? 'This looks unavailable right now.'
                                : "No price found on that page."}
                            </p>
                          )}

                          {item.notes && (
                            <p style={{ color: 'var(--vw-muted)' }} className="text-xs mt-2 leading-relaxed">
                              {item.notes}
                            </p>
                          )}
                        </div>
                        {canArrange && (
                          <button
                            type="button"
                            disabled={savingOrder}
                            aria-label={`Move ${item.title}. Drag, or use the arrow keys`}
                            {...gripFor(item.id)}
                            style={{ color: 'var(--vw-muted)', touchAction: 'none' }}
                            className="shrink-0 w-11 h-11 -mr-3 -mt-2.5 -mb-4 flex items-center justify-center cursor-grab active:cursor-grabbing select-none"
                          >
                            <GripVertical className="w-5 h-5" />
                          </button>
                        )}
                      </div>

                      {item.allowMultiple && (
                        <p style={{ color: 'var(--vw-muted)' }} className="mt-2 text-xs flex items-center gap-1.5">
                          <Repeat className="w-3.5 h-3.5 shrink-0" />
                          More than one is welcome
                        </p>
                      )}

                      {!isSpoilerProtectedForMe && item.isSecret && (
                        <div className="mt-2">
                          <span
                            style={{ backgroundColor: 'var(--vw-surface)', color: 'var(--vw-text)' }}
                            className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full"
                          >
                            <Lock style={{ color: 'var(--vw-accent)' }} className="w-3 h-3" />
                            Hidden from {member.name}
                          </span>
                        </div>
                      )}

                      {!isSpoilerProtectedForMe && (summary.myClaim || summary.others.length > 0) && (
                        <div style={{ color: 'var(--vw-muted)' }} className="mt-3 text-xs flex items-center gap-2">
                          {summary.others.length + (summary.myClaim ? 1 : 0) > 1 && (
                            <FaceStack
                              people={[summary.myClaim, ...summary.others].filter(Boolean).map((c) => ({ id: c.userId, name: c.by || '?' }))}
                            />
                          )}
                          <p>
                          {item.allowMultiple && 'Getting one: '}
                          {[
                            summary.myClaim && `You${shareText(summary.myClaim)}${summary.myClaim.bought ? ' (bought)' : ''}`,
                            ...summary.others.map((c) => `${c.by}${shareText(c)}${c.bought ? ' (bought)' : ''}`),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                          {!summary.isFullyClaimed && !item.allowMultiple && ` · ${formatRemainingFraction(summary.remainingUnits)}`}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className={`px-4 space-y-2 ${canEditColumnItems && !(isKid && !item.isSecret) ? (selectMode ? 'pb-3' : 'pb-1.5') : 'pb-4'}`}>
                      {canEditColumnItems && !selectMode && (
                        confirmDeleteId === item.id ? (
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-sm text-rose-600">Remove it?</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => runItemAction(item.id, () => deleteItem(item.id))}
                                className="px-4 min-h-11 rounded-lg bg-rose-600 text-white text-sm font-medium cursor-pointer"
                              >
                                {isBusy ? 'Removing...' : 'Remove'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId('')}
                                style={{
                                  backgroundColor: 'var(--vw-card)',
                                  color: 'var(--vw-text)',
                                  borderColor: 'var(--vw-border)',
                                }}
                                className="px-4 min-h-11 rounded-lg border text-sm cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 -ml-2 -mr-3">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => startEditing(item)}
                              style={{ color: 'var(--vw-muted)' }}
                              className="px-2 min-h-11 text-sm hover:opacity-80 disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                              <span>Edit</span>
                            </button>
                            {!item.isSecret && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => toggleMostWanted(item)}
                                aria-pressed={starred}
                                className={`px-2 min-h-11 text-sm inline-flex items-center gap-1.5 cursor-pointer ${
                                  starred ? 'text-amber-600 font-medium' : 'text-(--vw-muted) hover:opacity-80'
                                }`}
                              >
                                <SwapIcon on={starred} off={Star} onIcon={Star} onClass="fill-current" />
                                <span>{starred ? 'Most wanted' : 'Star'}</span>
                              </button>
                            )}
                            {!(isKid && !item.isSecret) && discussBtn(item)}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label={`Remove ${item.title}`}
                              title="Remove"
                              style={{ color: 'var(--vw-muted)' }}
                              className="w-11 h-11 rounded-full disabled:opacity-40 flex items-center justify-center cursor-pointer ml-auto"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )
                      )}
                      {(!canEditColumnItems || (isKid && !item.isSecret)) && (
                        <>
                          {summary.given.length > 0 && (
                            <p style={{ color: 'var(--vw-muted)' }} className="text-xs flex items-center justify-between gap-3">
                              <span>
                                Given {summary.given.length === 1 ? 'once' : `${summary.given.length} times`}
                                {iGave ? (iGave === summary.given.length ? ', by you' : `, ${iGave} by you`) : ''}
                              </span>
                              {iGave > 0 && !summary.myClaim && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => runItemAction(item.id, () => onUndoGiven(item))}
                                  className="min-h-11 px-1 text-sm underline underline-offset-2 cursor-pointer disabled:opacity-40"
                                >
                                  Undo
                                </button>
                              )}
                            </p>
                          )}
                          {summary.myClaim ? (
                            confirmDeleteId === item.id ? (
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-medium text-sm text-rose-600">Remove it?</span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => runItemAction(item.id, () => deleteItem(item.id))}
                                    className="px-4 min-h-11 rounded-lg bg-rose-600 text-white text-sm font-medium cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId('')}
                                    style={{ backgroundColor: 'var(--vw-card)', color: 'var(--vw-text)' }}
                                    className="px-4 min-h-11 rounded-lg text-sm cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              (() => {
                                const money = getMoney(item, currentUser.id);
                                const bought = Boolean(summary.myClaim.bought);
                                const linkBtn = 'min-h-11 text-sm underline underline-offset-2 cursor-pointer disabled:opacity-40';
                                const primary = {
                                  backgroundColor: 'var(--vw-accent)',
                                  color: 'var(--vw-on-accent)',
                                  borderRadius: 'var(--vw-r-btn)',
                                };
                                return (
                                  <div className="space-y-2">
                                    {money.buyerId && (
                                      <p style={{ color: 'var(--vw-muted)' }} className="text-xs">
                                        {money.iAmBuyer ? 'You bought this.' : `${money.buyerName} bought this.`}
                                        {!money.iAmBuyer && money.iPaid && ' You have paid your share.'}
                                      </p>
                                    )}

                                    {money.iAmBuyer &&
                                      money.owing.map((o) => (
                                        <div key={o.userId} className="flex items-center justify-between gap-2 text-xs">
                                          <span style={{ color: o.paid ? 'var(--vw-muted)' : 'var(--vw-text)' }}>
                                            {o.by} {o.paid ? 'paid' : 'owes you'}
                                            {o.amount !== null ? ` ${formatMoney(o.amount)}` : ''}
                                          </span>
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => runItemAction(item.id, () => onMarkPaid(item, o.userId, !o.paid))}
                                            style={{ color: 'var(--vw-muted)' }}
                                            className={linkBtn}
                                          >
                                            {o.paid ? 'Undo' : 'Mark paid'}
                                          </button>
                                        </div>
                                      ))}

                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                      {!money.buyerId ? (
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() => runItemAction(item.id, () => onMarkBought(item))}
                                          style={primary}
                                          aria-busy={isBusy}
                                    className="vw-btn w-full"
                                        >
                                          I bought it
                                        </button>
                                      ) : !money.iAmBuyer && !money.iPaid ? (
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() => runItemAction(item.id, () => onPayBuyer(item))}
                                          style={primary}
                                          aria-busy={isBusy}
                                    className="vw-btn w-full"
                                        >
                                          I paid {money.buyerName}
                                          {money.myAmount !== null ? ` ${formatMoney(money.myAmount)}` : ''}
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() => runItemAction(item.id, () => onMarkGiven(item))}
                                          style={primary}
                                          aria-busy={isBusy}
                                    className="vw-btn w-full"
                                        >
                                          Mark as given
                                        </button>
                                      )}

                                      {bought ? (
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() => runItemAction(item.id, () => onUndoBought(item))}
                                          style={{ color: 'var(--vw-muted)' }}
                                          className={`${linkBtn} mr-auto`}
                                        >
                                          Undo
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() => runItemAction(item.id, () => onReleaseShare(item))}
                                          style={{ color: 'var(--vw-muted)' }}
                                          className={`${linkBtn} mr-auto`}
                                        >
                                          {item.allowMultiple && summary.myClaim.denom === 1 ? "I won't get it" : `Give up my ${denomLabel(summary.myClaim.denom)}`}
                                        </button>
                                      )}

                                      {discussBtn(item)}
                                      {item.isSecret && !bought && (
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() => setConfirmDeleteId(item.id)}
                                          title="Delete secret gift"
                                          aria-label={`Remove ${item.title}`}
                                          className="w-11 h-11 -mx-2 shrink-0 rounded-lg text-rose-600 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })()
                            )
                          ) : summary.isFullyClaimed ? (
                            <div className="flex items-center gap-2">
                              <div
                                style={{
                                  backgroundColor: 'var(--vw-card)',
                                  color: 'var(--vw-muted)',
                                  borderRadius: 'var(--vw-r-btn)',
                                }}
                                className="flex-1 min-h-11 text-sm font-medium flex items-center"
                              >
                                All taken
                              </div>
                              {discussBtn(item)}
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <div className="flex items-center gap-3">
                                {summary.availableDenoms.includes(1) && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => runItemAction(item.id, () => onClaimShare(item, 1))}
                                    style={{
                                      backgroundColor: 'var(--vw-accent)',
                                      color: 'var(--vw-on-accent)',
                                      borderRadius: 'var(--vw-r-btn)',
                                    }}
                                    aria-busy={isBusy}
                                    className="vw-btn flex-1 min-w-0 px-3!"
                                  >
                                    {iGave ? "I'll get another" : "I'll get this"}
                                  </button>
                                )}
                                {!item.allowMultiple && <button
                                  type="button"
                                  onClick={() => setSplitOpenId((cur) => (cur === item.id ? '' : item.id))}
                                  aria-expanded={splitOpenId === item.id}
                                  style={{ color: 'var(--vw-muted)' }}
                                  className="min-h-11 px-1 text-sm underline underline-offset-2 cursor-pointer shrink-0"
                                >
                                  {summary.availableDenoms.includes(1) ? 'Split it' : 'Take a share'}
                                </button>}
                                {discussBtn(item)}
                              </div>
                              {splitOpenId === item.id && !item.allowMultiple && (
                                <div className="vw-reveal flex items-center gap-2">
                                  {[
                                    { denom: 2, label: 'Half' },
                                    { denom: 3, label: 'A third' },
                                    { denom: 4, label: 'A quarter' },
                                  ].map((opt) => {
                                    const canTake = summary.availableDenoms.includes(opt.denom);
                                    return (
                                      <button
                                        key={opt.denom}
                                        type="button"
                                        disabled={!canTake || isBusy}
                                        onClick={() => runItemAction(item.id, () => onClaimShare(item, opt.denom))}
                                        style={{
                                          borderColor: 'var(--vw-border)',
                                          color: canTake ? 'var(--vw-text)' : 'var(--vw-muted)',
                                          borderRadius: 'var(--vw-r-btn)',
                                        }}
                                        className="flex-1 min-h-11 text-sm border disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                                      >
                                        {opt.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>

      {givenItems.length > 0 && (
        <div className="px-5 pb-4">
          <button
            type="button"
            onClick={() => setShowGiven((v) => !v)}
            aria-expanded={showGiven}
            style={{ color: 'var(--vw-muted)' }}
            className="text-xs flex items-center gap-1.5 cursor-pointer"
          >
            {showGiven ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            Given before ({givenItems.length})
          </button>
          {showGiven && (
            <ul className="mt-2 space-y-1.5">
              {givenItems.map((g) => (
                <li key={g.id} id={`gift-${g.id}`} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">{g.title}</span>
                  <span style={{ color: 'var(--vw-muted)' }} className="shrink-0 text-xs">
                    {g.givenYear}
                    {!isOwnList && (
                      <button
                        type="button"
                        onClick={() => runItemAction(g.id, () => onUndoGiven(g))}
                        className="ml-2 underline underline-offset-2 cursor-pointer"
                      >
                        Undo
                      </button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      </div>

    </section>
  );
});

const ParentChips = ({ members, selectedIds, lockedId, disabled, onToggle }) => (
  <div className="flex flex-wrap gap-1.5">
    {members.map((m) => {
      const on = selectedIds.includes(m.id) || m.id === lockedId;
      return (
        <button
          key={m.id}
          type="button"
          disabled={disabled || m.id === lockedId}
          onClick={() => onToggle(m.id)}
          aria-pressed={on}
          style={
            on
              ? { backgroundColor: 'var(--vw-primary)', color: '#FFFFFF', borderColor: 'var(--vw-primary)' }
              : { backgroundColor: 'var(--vw-card)', color: 'var(--vw-text)', borderColor: 'var(--vw-border)' }
          }
          className="px-2.5 py-1 rounded-full border text-[11px] font-medium cursor-pointer disabled:cursor-default"
        >
          {on ? '✓ ' : ''}
          {m.name}
        </button>
      );
    })}
  </div>
);

export default function App() {
  const [user, setUser] = useState(() => (pb.authStore.isValid ? pb.authStore.record : null));
  const [realBoards, setBoards] = useState([]);
  const [tourStep, setTourStep] = useState(-1);
  const tourOn = tourStep >= 0;
  const tourData = useMemo(() => (tourOn && user?.id ? makeTourData(user) : null), [tourOn, user]);
  const boards = useMemo(() => (tourData ? [tourData.board] : realBoards), [tourData, realBoards]);
  const [activeBoardId, setActiveBoardId] = useState(
    () => localStorage.getItem('velvet_active_board_id') || ''
  );
  const [realItems, setItems] = useState([]);
  const [loadedBoardId, setLoadedBoardId] = useState(''); // whose gifts are showing (maybe the saved copy)
  const [freshBoardId, setFreshBoardId] = useState(''); // whose gifts came from the server
  const [allNudges, setAllNudges] = useState(false);
  const items = tourData ? tourData.items : realItems;
  const [loadingBoards, setLoadingBoards] = useState(false);

  const [theme, setTheme] = useState(loadSavedTheme);
  const [themeCategory, setThemeCategory] = useState('classic');
  const [themeTone, setThemeTone] = useState('all');
  const [showThemeDrawer, setShowThemeDrawer] = useState(false);
  useEffect(() => {
    if (!showThemeDrawer) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setShowThemeDrawer(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [showThemeDrawer]);
  const [wallpaperError, setWallpaperError] = useState('');
  const todayKey = new Date().toDateString();
  const [dismissedNotice, setDismissedNoticeState] = useState(
    () => localStorage.getItem('velvet_bday_dismissed') === todayKey
  );
  const setDismissedNotice = (v) => {
    setDismissedNoticeState(v);
    if (v) localStorage.setItem('velvet_bday_dismissed', todayKey);
  };
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem('velvet_theme_v1', JSON.stringify(theme));
      } catch {
        // Ignore quota errors if storage is full
      }
    }, 400);
    return () => clearTimeout(t);
  }, [theme]);

  const [portrait, setPortrait] = useState(() => window.matchMedia('(max-aspect-ratio: 1/1)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-aspect-ratio: 1/1)');
    const onChange = () => setPortrait(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const themeVars = useMemo(() => {
    const fontObj = FONT_MAP[theme.font] || FONT_OPTIONS[0];
    const radiusObj = RADIUS_MAP[theme.radius] || RADIUS_OPTIONS[0];
    return {
      '--vw-primary': theme.primary,
      '--vw-accent': theme.accent,
      '--vw-bg': theme.bg,
      '--vw-surface': theme.surface,
      '--vw-card': theme.card,
      '--vw-on-accent': readableOn(theme.accent),
      '--vw-border': theme.border,
      '--vw-text': theme.dark ? '#F8FAFC' : theme.glass ? '#14171F' : '#2C221E',
      '--vw-muted': theme.dark ? '#94A3B8' : theme.glass ? '#4B5262' : '#6B5B51',
      '--vw-good': theme.dark ? '#6EE7B7' : '#047857',
      '--vw-input': theme.dark ? '#0F172A' : '#FFFFFF',
      '--vw-font': fontObj.family,
      '--vw-r-card': radiusObj.card,
      '--vw-r-inner': radiusObj.inner,
      '--vw-r-btn': radiusObj.btn,
      fontFamily: fontObj.family,
      backgroundColor: theme.bg,
      backgroundImage: theme.scene ? sceneUrl(theme.scene, portrait) : theme.bgCss || 'none',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundAttachment: 'fixed',
      color: theme.dark ? '#F8FAFC' : theme.glass ? '#14171F' : '#2C221E',
      colorScheme: theme.dark ? 'dark' : 'light',
    };
  }, [theme, portrait]);

  // The strip behind the iPhone status bar takes its colour from the page background and the
  // theme-color tag. Use the HEADER colour for both, so the top of the screen is one solid
  // colour with the header and iOS has no light-to-dark edge to fade. (The app paints its own
  // page background on top of this, so only the very edge ever shows it.)
  useEffect(() => {
    const root = document.documentElement;
    root.style.backgroundColor = theme.primary;
    root.style.colorScheme = theme.dark ? 'dark' : 'light';
    document.body.style.backgroundColor = theme.primary;
    if (theme.glass) root.setAttribute('data-glass', ''); else root.removeAttribute('data-glass');
    root.toggleAttribute('data-dark', Boolean(theme.dark));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme.primary);
  }, [theme.primary, theme.dark, theme.glass]);

  const applyPreset = useCallback((preset) => {
    setTheme((prev) => ({
      ...prev,
      presetId: preset.id,
      primary: preset.primary,
      accent: preset.accent,
      bg: preset.bg,
      bgCss: preset.bgCss || '',
      scene: preset.scene || '',
      surface: preset.surface,
      card: preset.card,
      border: preset.border,
      dark: preset.dark,
      glass: Boolean(preset.glass),
      // A font or corner style that came with the last preset goes away with it; one you picked yourself stays.
      font: preset.font || (THEME_PRESETS.find((p) => p.id === prev.presetId)?.font === prev.font ? 'sans' : prev.font),
      radius: preset.radius || (THEME_PRESETS.find((p) => p.id === prev.presetId)?.radius === prev.radius ? 'classic' : prev.radius),
    }));
  }, []);

  const resetTheme = useCallback(() => {
    setWallpaperError('');
    // Keep Easy View on: someone who relies on it shouldn't lose it by resetting colours.
    setTheme((prev) => ({ ...DEFAULT_THEME_CONFIG, easyMode: prev.easyMode }));
  }, []);

  const handlePhotoUpload = useCallback(async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setWallpaperError('');
    try {
      const compressedDataUrl = await compressWallpaper(file);
      setTheme((prev) => ({ ...prev, bgImage: compressedDataUrl }));
    } catch (err) {
      setWallpaperError(getErrorMessage(err));
    }
  }, []);

  const [authMode, setAuthMode] = useState('login'); // login | signup | guest | recover
  const [recoverCode, setRecoverCode] = useState('');
  const [recoverInfo, setRecoverInfo] = useState(null); // { name, guest } once the code checks out
  const [codeSheet, setCodeSheet] = useState(null); // { code } after making one, or { code: '' } to offer a new one
  const [codeBusy, setCodeBusy] = useState(false);
  const [codeError, setCodeError] = useState('');
  const [showClaim, setShowClaim] = useState(false);
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [claimError, setClaimError] = useState('');
  const [claimBusy, setClaimBusy] = useState(false);
  const [resetCodes, setResetCodes] = useState({}); // memberId -> { code, expires } or { error }
  const [needsCode, setNeedsCode] = useState(false); // show the one-time "make a recovery code" reminder
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userName, setUserName] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthDay, setBirthDay] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [showBoardModal, setShowBoardModal] = useState(false);
  const [modalTab, setModalTab] = useState('create');
  const [modalBoardName, setModalBoardName] = useState('');
  const [modalBoardCode, setModalBoardCode] = useState('');
  const [modalError, setModalError] = useState('');
  const [modalSubmitting, setModalSubmitting] = useState(false);

  // Kid Accounts & Board Managers state
  const [showKidModal, setShowKidModal] = useState(false);
  const [kidName, setKidName] = useState('');
  const [kidBirthMonth, setKidBirthMonth] = useState('');
  const [kidBirthDay, setKidBirthDay] = useState('');
  const [kidError, setKidError] = useState('');
  const [kidParentIds, setKidParentIds] = useState([]);
  const [confirmRemoveMemberId, setConfirmRemoveMemberId] = useState('');
  const [kidSubmitting, setKidSubmitting] = useState(false);

  const [showImport, setShowImport] = useState(false);
  const [importLists, setImportLists] = useState([]);
  const [importSkip, setImportSkip] = useState({});
  const [importError, setImportError] = useState('');
  const [importBusy, setImportBusy] = useState(false);
  const [assignPick, setAssignPick] = useState({});

  const [showManagersModal, setShowManagersModal] = useState(false);
  const [showSanta, setShowSanta] = useState(false);
  const [showShopping, setShowShopping] = useState(false);
  const [showBoardMenu, setShowBoardMenu] = useState(false);
  const [managerError, setManagerError] = useState('');
  const [managerBusy, setManagerBusy] = useState(false);

  const [copiedCode, setCopiedCode] = useState(false);
  const [activeColumnIdx, setActiveColumnIdx] = useState(0);
  const boardRef = useRef(null);
  const scrollRafRef = useRef(null);

  const openBoardModal = useCallback((defaultTab = 'create') => {
    setModalTab(defaultTab);
    setModalError('');
    setModalBoardName('');
    setModalBoardCode('');
    setShowBoardModal(true);
  }, []);

  useEffect(() => {
    const unsub = pb.authStore.onChange((_token, record) => {
      setUser(record);
    });
    // A guest's login lives on this device; use it whenever the saved session has run out.
    const signInGuest = () => {
      const g = readGuestLogin();
      if (!g) return false;
      pb.collection('users')
        .authWithPassword(g.email, g.password)
        .catch((err) => {
          if (err?.status === 400) clearGuestLogin(); // changed elsewhere, e.g. recovered on another phone
        });
      return true;
    };
    if (pb.authStore.isValid) {
      pb.collection('users')
        .authRefresh()
        .catch((err) => {
          // Only a real "not signed in" answer signs you out; being offline must not.
          if ([400, 401, 403, 404].includes(err?.status)) {
            pb.authStore.clear();
            if (!signInGuest()) setUser(null);
          }
        });
    } else {
      signInGuest();
    }
    return () => unsub();
  }, []);

  // Members who signed up before recovery codes existed get one gentle reminder.
  useEffect(() => {
    setNeedsCode(false);
    if (!user?.id || isGuestUser(user)) return;
    try {
      if (localStorage.getItem(`velvet_rc_later_${user.id}`)) return;
    } catch {
      return;
    }
    let live = true;
    pb.send('/api/velvet/recovery-status', { method: 'GET' })
      .then((r) => live && setNeedsCode(!r.hasCode))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [user?.id]);

  const loadUserBoards = useCallback(async (userId) => {
    setLoadingBoards(true);
    const filter = `members.id ?= "${userId}"`;
    let answered = false;
    savedList(userId, 'boards', filter).then((saved) => {
      if (answered || !saved?.length || pb.authStore.record?.id !== userId) return;
      const last = localStorage.getItem('velvet_active_board_id');
      if (!saved.some((b) => b.id === last)) return; // the board you want isn't in the saved copy
      setBoards((prev) => (prev.length ? prev : saved));
    });
    try {
      const records = await pb.collection('boards').getFullList({
        filter,
        expand: 'members',
        sort: 'created',
      });
      answered = true;
      setBoards(records);
      setActiveBoardId((prev) => {
        if (prev && records.some((b) => b.id === prev)) return prev;
        const firstId = records[0]?.id || '';
        if (firstId) localStorage.setItem('velvet_active_board_id', firstId);
        return firstId;
      });
    } catch (err) {
      console.error('Failed to load boards:', err);
    } finally {
      setLoadingBoards(false);
    }
  }, []);

  useEffect(() => {
    if (user?.id) {
      loadUserBoards(user.id);
    } else {
      setBoards([]);
      setItems([]);
    }
  }, [user?.id, loadUserBoards]);

  const currentBoard = useMemo(
    () => boards.find((b) => b.id === activeBoardId) || boards[0] || null,
    [boards, activeBoardId]
  );

  useEffect(() => {
    if (!currentBoard?.id || !user?.id || currentBoard.id === TOUR_BOARD_ID) return;

    let unsubscribeFn = null;
    let cancelled = false;
    pb.collection('boards')
      .subscribe(currentBoard.id, async (e) => {
        if (e.action === 'update' || e.action === 'create') {
          try {
            const refreshed = await pb.collection('boards').getOne(currentBoard.id, {
              expand: 'members',
            });
            setBoards((prev) => prev.map((b) => (b.id === refreshed.id ? refreshed : b)));
          } catch {
            // Ignore transient refresh errors
          }
        }
      })
      .then((unsub) => {
        if (cancelled) unsub();
        else unsubscribeFn = unsub;
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (typeof unsubscribeFn === 'function') unsubscribeFn();
    };
  }, [currentBoard?.id, user?.id]);

  const boardMembers = useMemo(() => {
    if (!currentBoard) return [];
    const expanded = currentBoard.expand?.members;
    if (Array.isArray(expanded) && expanded.length > 0) return expanded;
    return user ? [user] : [];
  }, [currentBoard, user]);

  // Board managers: explicit board.managers if non-empty, otherwise first member/creator
  const managerIds = useMemo(() => {
    if (!currentBoard) return [];
    if (Array.isArray(currentBoard.managers) && currentBoard.managers.length > 0) {
      return currentBoard.managers;
    }
    const firstMemberId = Array.isArray(currentBoard.members) && currentBoard.members[0];
    return firstMemberId ? [firstMemberId] : user?.id ? [user.id] : [];
  }, [currentBoard, user?.id]);

  const isCurrentUserManager = Boolean(user?.id && managerIds.includes(user.id));

  const kidProfiles = useMemo(() => {
    if (!currentBoard || !Array.isArray(currentBoard.kidProfiles)) return [];
    return currentBoard.kidProfiles.map((k) => ({
      ...k,
      isKid: true,
      managerIds: Array.isArray(k.managerIds) ? k.managerIds : [],
    }));
  }, [currentBoard]);

  // Combined columns: adult members + kid accounts
  const boardColumns = useMemo(() => {
    return [...boardMembers, ...kidProfiles];
  }, [boardMembers, kidProfiles]);

  const upcomingBirthdays = useMemo(() => {
    return boardColumns
      .map((m, idx) => ({
        member: m,
        idx,
        info: getBirthdayCountdown(m.birthday),
      }))
      .filter((entry) => entry.info && (entry.info.isToday || entry.info.isSoon))
      .sort((a, b) => a.info.daysUntil - b.info.daysUntil);
  }, [boardColumns]);

  const myColumnIdx = useMemo(
    () => boardColumns.findIndex((m) => !m.isKid && m.id === user?.id),
    [boardColumns, user?.id]
  );

  useEffect(() => {
    if (boardColumns.length === 0) {
      setActiveColumnIdx(0);
      return;
    }
    setActiveColumnIdx((prev) => Math.min(prev, boardColumns.length - 1));
  }, [boardColumns.length]);

  useEffect(() => {
    if (!currentBoard?.id || !user?.id) {
      setItems([]);
      return;
    }
    if (currentBoard.id === TOUR_BOARD_ID) return;

    let cancelled = false;
    const fetchItems = async () => {
      const filter = `board = "${currentBoard.id}"`;
      let answered = false;
      savedList(user.id, 'items', filter).then((saved) => {
        if (cancelled || answered || !saved) return;
        setItems(saved);
        setLoadedBoardId(currentBoard.id);
      });
      try {
        const list = await pb.collection('items').getFullList({ filter, sort: 'created' });
        answered = true;
        if (!cancelled) setItems(list);
      } catch (err) {
        console.error('Failed to load items:', err);
      }
      if (!cancelled) {
        setLoadedBoardId(currentBoard.id);
        setFreshBoardId(currentBoard.id);
      }
    };

    fetchItems();

    let unsubscribeFn = null;
    pb.collection('items')
      .subscribe('*', (e) => {
        if (e.record?.board !== currentBoard.id) return;
        if (e.action === 'create') {
          setItems((prev) => (prev.some((i) => i.id === e.record.id) ? prev : [...prev, e.record]));
        } else if (e.action === 'update') {
          setItems((prev) => prev.map((i) => (i.id === e.record.id ? e.record : i)));
        } else if (e.action === 'delete') {
          setItems((prev) => prev.filter((i) => i.id !== e.record.id));
        }
      })
      .then((unsub) => {
        if (cancelled) unsub();
        else unsubscribeFn = unsub;
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (typeof unsubscribeFn === 'function') unsubscribeFn();
    };
  }, [currentBoard?.id, user?.id]);

  const [realMessages, setMessages] = useState([]);
  const messages = tourOn ? EMPTY_LIST : realMessages;

  useEffect(() => {
    if (!currentBoard?.id || !user?.id) {
      setMessages([]);
      return;
    }
    if (currentBoard.id === TOUR_BOARD_ID) return;
    let cancelled = false;
    let unsubscribeFn = null;
    pb.collection('messages')
      .getFullList({ filter: pb.filter('board = {:b}', { b: currentBoard.id }), sort: 'created' })
      .then((list) => !cancelled && setMessages(list))
      .catch((err) => console.error('Failed to load chat:', err));
    pb.collection('messages')
      .subscribe('*', (e) => {
        if (e.record?.board !== currentBoard.id) return;
        if (e.action === 'create') {
          setMessages((prev) => (prev.some((m) => m.id === e.record.id) ? prev : [...prev, e.record]));
        } else if (e.action === 'delete') {
          setMessages((prev) => prev.filter((m) => m.id !== e.record.id));
        }
      })
      .then((unsub) => {
        if (cancelled) unsub();
        else unsubscribeFn = unsub;
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (typeof unsubscribeFn === 'function') unsubscribeFn();
    };
  }, [currentBoard?.id, user?.id]);

  // iPhone pauses a home-screen app in the background and its live connection drops, so
  // anything added meanwhile would be missing. Re-read everything when it comes back.
  const [resyncTick, setResyncTick] = useState(0);
  useEffect(() => {
    let hiddenAt = 0;
    const onVisible = () => {
      if (document.visibilityState === 'hidden') hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 15000) setResyncTick((t) => t + 1);
    };
    const onOnline = () => setResyncTick((t) => t + 1);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
    };
  }, []);
  useEffect(() => {
    if (!resyncTick || !currentBoard?.id || !user?.id || currentBoard.id === TOUR_BOARD_ID) return undefined;
    let cancelled = false;
    pb.collection('items')
      .getFullList({ filter: pb.filter('board = {:b}', { b: currentBoard.id }), sort: 'created', requestKey: null })
      .then((list) => !cancelled && setItems(list))
      .catch(() => {});
    pb.collection('messages')
      .getFullList({ filter: pb.filter('board = {:b}', { b: currentBoard.id }), sort: 'created', requestKey: null })
      .then((list) => !cancelled && setMessages(list))
      .catch(() => {});
    loadUserBoards(user.id);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resyncTick]);

  const messagesByAbout = useMemo(() => {
    const map = {};
    for (const m of messages) (map[m.about] ||= []).push(m);
    return map;
  }, [messages]);

  const memberNames = useMemo(
    () => Object.fromEntries(boardMembers.map((m) => [m.id, m.name])),
    [boardMembers]
  );

  const handleSendMessage = useCallback(
    async (aboutId, text, extra = {}) => {
      if (!currentBoard?.id || !user?.id) return;
      const created = await pb.collection('messages').create({
        board: currentBoard.id,
        about: aboutId,
        author: user.id,
        text,
        ...(extra.item ? { item: extra.item } : {}),
        ...(extra.replyTo ? { replyTo: extra.replyTo } : {}),
      });
      setMessages((prev) => (prev.some((m) => m.id === created.id) ? prev : [...prev, created]));
    },
    [currentBoard?.id, user?.id]
  );

  const handleDeleteMessage = useCallback(async (id) => {
    await pb.collection('messages').delete(id);
    setMessages((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const itemsByRecipient = useMemo(() => {
    const map = {};
    for (const item of items) {
      const key = item.recipientProfile || item.recipient;
      if (!map[key]) map[key] = [];
      map[key].push(item);
    }
    return map;
  }, [items]);

  // ---- "New" markers: gifts added since you last moved on from a list (this device only).
  const parseTime = (str) => new Date(String(str || '').replace(' ', 'T')).getTime() || 0;
  const [seen, setSeen] = useState({});
  const mineRef = useRef(new Set());
  useEffect(() => {
    try {
      mineRef.current = new Set(JSON.parse(localStorage.getItem('velvet_mine') || '[]'));
    } catch {
      mineRef.current = new Set();
    }
  }, []);
  const rememberMine = useCallback((id) => {
    mineRef.current.add(id);
    try {
      localStorage.setItem('velvet_mine', JSON.stringify(Array.from(mineRef.current).slice(-300)));
    } catch {
      // storage full: the worst case is one extra "New" tag
    }
  }, []);

  useEffect(() => {
    if (!currentBoard?.id) {
      setSeen({});
      return;
    }
    const key = `velvet_seen_${currentBoard.id}`;
    let map = {};
    try {
      map = JSON.parse(localStorage.getItem(key) || '{}') || {};
    } catch {
      map = {};
    }
    if (!map._init) {
      // First visit on this device: everything already there counts as seen.
      map._init = new Date().toISOString();
      try {
        localStorage.setItem(key, JSON.stringify(map));
      } catch {
        // ignore
      }
    }
    setSeen(map);
    prevActiveRef.current = '';
  }, [currentBoard?.id]);

  const newIdsByColumn = useMemo(() => {
    const out = {};
    if (!seen._init) return out;
    const baseline = parseTime(seen._init);
    for (const col of boardColumns) {
      if (!col.isKid && col.id === user?.id) continue;
      const since = seen[col.id] ? parseTime(seen[col.id]) : baseline;
      const ids = (itemsByRecipient[col.id] || [])
        .filter((it) => !mineRef.current.has(it.id) && parseTime(it.created) > since)
        .map((it) => it.id);
      if (ids.length) out[col.id] = new Set(ids);
    }
    return out;
  }, [boardColumns, itemsByRecipient, seen, user?.id]);

  // ---- Top-bar activity: new ideas and who owes whom. Nothing is pushed to anyone; it only
  // shows here, for you, when you open the app.
  const [showActivity, setShowActivity] = useState(false);
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);
  const [showAddFromSite, setShowAddFromSite] = useState(false);
  // Opened from the "Add from any site" button: ?add=<link>&t=<title>&p=<price>&o=<was>&i=<image>
  const pendingAddRef = useRef(null);
  const [prefill, setPrefill] = useState(null);
  if (pendingAddRef.current === null) {
    pendingAddRef.current = false;
    try {
      const q = new URLSearchParams(window.location.search);
      if (q.get('add')) {
        pendingAddRef.current = {
          link: q.get('add') || '',
          title: (q.get('t') || '').slice(0, 180),
          price: q.get('p') || '',
          original: q.get('o') || '',
          image: /^https:\/\//i.test(q.get('i') || '') ? q.get('i') : '',
        };
        window.history.replaceState(null, '', window.location.pathname);
      }
    } catch {
      // ignore a malformed address
    }
  }
  // Gifts I've said I'll get that I haven't bought yet.
  const shoppingCount = useMemo(
    () =>
      items.filter((it) => {
        if (it.givenYear || !Array.isArray(it.claims)) return false;
        const mine = it.claims.find(isMine(user?.id));
        return Boolean(mine) && !mine.bought && getMoney(it, user?.id).buyerId !== user?.id;
      }).length,
    [items, user?.id]
  );

  const activity = useMemo(() => {
    const rows = [];
    const colIdx = (it) => boardColumns.findIndex((c) => c.id === (it.recipientProfile || it.recipient));
    for (const col of boardColumns) {
      const ids = newIdsByColumn[col.id];
      if (!ids) continue;
      rows.push({
        key: `new-${col.id}`,
        kind: 'new',
        marks: Array.from(ids),
        text: `${ids.size} new ${ids.size === 1 ? 'idea' : 'ideas'} on ${col.name}'s list`,
        idx: boardColumns.indexOf(col),
      });
    }
    for (const it of items) {
      if (it.givenYear || !Array.isArray(it.claims) || !it.claims.length) continue;
      const m = getMoney(it, user?.id);
      if (!m.buyerId) continue;
      const idx = colIdx(it);
      if (m.iAmBuyer) {
        for (const o of m.unpaid) {
          rows.push({
            key: `owed-${it.id}-${o.userId}`,
            kind: 'money',
            marks: [`owed-${it.id}-${o.userId}`],
            quiet: true, // comes from you buying it
            text: `${o.by} owes you${o.amount !== null ? ` ${formatMoney(o.amount)}` : ''} for ${it.title}`,
            idx,
          });
        }
      } else if (m.myAmount !== null || it.claims.some(isMine(user?.id))) {
        if (it.claims.some(isMine(user?.id)) && !m.iPaid) {
          rows.push({
            key: `owe-${it.id}`,
            kind: 'money',
            marks: [`owe-${it.id}`],
            text: `You owe ${m.buyerName}${m.myAmount !== null ? ` ${formatMoney(m.myAmount)}` : ''} for ${it.title}`,
            idx,
          });
        }
      }
    }
    return rows;
  }, [boardColumns, newIdsByColumn, items, user?.id]);

  useEffect(() => {
    if (!pendingAddRef.current || !user?.id || !currentBoard || boardColumns.length === 0) return;
    const idx = boardColumns.findIndex((c) => !c.isKid && c.id === user.id);
    if (idx < 0) return;
    const pending = pendingAddRef.current;
    pendingAddRef.current = false;
    scrollToColumn(idx);
    setTimeout(() => setPrefill(pending), 250);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, currentBoard?.id, boardColumns.length]);

  const prevActiveRef = useRef('');
  const activeSinceRef = useRef(Date.now());
  const activeColumnId = boardColumns[activeColumnIdx]?.id || '';
  useEffect(() => {
    // Leaving a list marks what was new on it as seen.
    const prevId = prevActiveRef.current;
    const now = Date.now();
    // Ignore flicks past a list (the scroll animation briefly reports the old one).
    const dwelled = now - activeSinceRef.current > 1500;
    if (prevId !== activeColumnId) activeSinceRef.current = now;
    if (prevId && prevId !== activeColumnId && dwelled && currentBoard?.id && newIdsByColumn[prevId]) {
      setSeen((prev) => {
        const next = { ...prev, [prevId]: new Date().toISOString() };
        try {
          localStorage.setItem(`velvet_seen_${currentBoard.id}`, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
    prevActiveRef.current = activeColumnId;
  }, [activeColumnId]);

  // ---- Sizes & likes (own profile, or a child you're a parent of)
  const saveProfileRef = useRef(null);
  saveProfileRef.current = async (member, data) => {
    if (member.isKid) {
      await updateKids((kids) => kids.map((k) => (k.id === member.id ? { ...k, ...data } : k)));
    } else {
      await pb.collection('users').update(member.id, data);
      setBoards((prev) =>
        prev.map((b) =>
          b.id !== currentBoard?.id
            ? b
            : { ...b, expand: { ...b.expand, members: (b.expand?.members || []).map((m) => (m.id === member.id ? { ...m, ...data } : m)) } }
        )
      );
    }
  };
  const handleSaveProfile = useCallback((member, data) => saveProfileRef.current(member, data), []);

  // ---- First-run tour
  const endTour = useCallback(() => {
    setTourStep(-1);
    setShowThemeDrawer(false);
    setShowBoardMenu(false);
    setShowActivity(false);
    if (user?.id) {
      try {
        localStorage.setItem(`velvet_tour_done_${user.id}`, '1');
      } catch {
        // not critical
      }
    }
  }, [user?.id]);
  useEffect(() => {
    setTourStep(-1);
  }, [user?.id]);
  useEffect(() => {
    if (!user?.id || codeSheet) return undefined;
    let recent = false;
    try {
      const made = Date.parse(String(user.created || '').replace(' ', 'T'));
      recent = Number.isFinite(made) && Date.now() - made < 3 * 86400000;
      if (localStorage.getItem(`velvet_tour_done_${user.id}`)) recent = false;
    } catch {
      recent = false;
    }
    if (!recent) return undefined;
    const t = setTimeout(() => setTourStep((v) => (v < 0 ? 0 : v)), 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, codeSheet]);
  useEffect(() => {
    if (tourStep < 0) return;
    const st = TOUR_STEPS[tourStep];
    setShowThemeDrawer(Boolean(st?.drawer));
    if (typeof st?.col === 'number') {
      const t = setTimeout(() => scrollToColumn(st.col), 50);
      return () => clearTimeout(t);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourStep]);

  // Birthday nudges for everyone except the birthday person themselves.
  const giftsLoading = Boolean(currentBoard) && currentBoard.id !== TOUR_BOARD_ID && loadedBoardId !== currentBoard.id;
  const birthdayNudges = useMemo(() => {
    return upcomingBirthdays
      .filter((entry) => entry.member.isKid || entry.member.id !== user?.id)
      .map((entry) => ({
        ...entry,
        hasMyGift: (itemsByRecipient[entry.member.id] || []).some(
          (item) => Array.isArray(item.claims) && item.claims.some((c) => c.userId === user?.id && (!c.given || c.given === new Date().getFullYear()))
        ),
      }))
      // Soonest first, and people you have nothing for yet before the ones you do.
      .sort((a, b) => a.info.daysUntil - b.info.daysUntil || a.hasMyGift - b.hasMyGift);
  }, [upcomingBirthdays, itemsByRecipient, user?.id]);

  const formatBirthday = (m, d) => `${m} ${String(d).padStart(2, '0')}`;

  const scrollToColumn = useCallback(
    (index) => {
      if (!boardRef.current || boardColumns.length === 0) return;
      const clamped = Math.max(0, Math.min(index, boardColumns.length - 1));
      setActiveColumnIdx(clamped);
      const columnEl = boardRef.current.children[clamped];
      if (columnEl) {
        columnEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    },
    [boardColumns.length]
  );

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setAuthError('Please enter your email and password.');
      return;
    }

    setAuthSubmitting(true);
    try {
      if (authMode === 'signup') {
        const cleanName = userName.trim();
        if (!cleanName) {
          setAuthError('Please enter your display name.');
          setAuthSubmitting(false);
          return;
        }
        if (!birthMonth || !birthDay) {
          setAuthError('Please choose your birthday. It lets your family remember it.');
          setAuthSubmitting(false);
          return;
        }
        if (password.length < 8) {
          setAuthError('Password must be at least 8 characters.');
          setAuthSubmitting(false);
          return;
        }
        await pb.collection('users').create({
          email: cleanEmail,
          password,
          passwordConfirm: password,
          name: cleanName,
          birthday: formatBirthday(birthMonth, birthDay),
          emailVisibility: true,
        });
      }
      await pb.collection('users').authWithPassword(cleanEmail, password);
      setPassword('');
      if (authMode === 'signup') {
        try {
          const r = await pb.send('/api/velvet/recovery-code', { method: 'POST' });
          setCodeSheet({ code: r.recoveryCode, fresh: true });
        } catch {
          // they can make one from the menu later
        }
      }
    } catch (err) {
      setAuthError(getErrorMessage(err));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleGuestSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    const cleanName = userName.trim();
    if (!cleanName) return setAuthError('Please enter your name.');
    if (!birthMonth || !birthDay) return setAuthError('Please choose your birthday. It lets your family remember it.');
    setAuthSubmitting(true);
    try {
      const r = await pb.send('/api/velvet/guest', {
        method: 'POST',
        body: { name: cleanName, birthday: formatBirthday(birthMonth, birthDay) },
      });
      saveGuestLogin(r.email, r.password);
      await pb.collection('users').authWithPassword(r.email, r.password);
      setCodeSheet({ code: r.recoveryCode, fresh: true });
    } catch (err) {
      setAuthError(getErrorMessage(err));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleRecoverSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!recoverCode.trim()) return setAuthError('Enter your recovery code, or the reset code a manager gave you.');
    if (recoverInfo && !recoverInfo.guest && password.length < 8) {
      return setAuthError('Password must be at least 8 characters.');
    }
    setAuthSubmitting(true);
    try {
      let info = recoverInfo;
      if (!info) {
        info = await pb.send('/api/velvet/recover', { method: 'POST', body: { code: recoverCode, check: true } });
        if (!info.guest) {
          setRecoverInfo(info); // ask for a new password next
          return;
        }
      }
      const r = await pb.send('/api/velvet/recover', {
        method: 'POST',
        body: { code: recoverCode, password: info.guest ? '' : password },
      });
      if (info.guest) saveGuestLogin(r.email, r.password);
      await pb.collection('users').authWithPassword(r.email, info.guest ? r.password : password);
      setPassword('');
      setRecoverCode('');
      setRecoverInfo(null);
      setAuthMode('login');
      setCodeSheet({ code: r.recoveryCode, fresh: true, recovered: true });
    } catch (err) {
      setAuthError(getErrorMessage(err));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const switchAuthMode = (mode) => {
    setAuthMode(mode);
    setAuthError('');
    setRecoverInfo(null);
    setPassword('');
  };

  const makeRecoveryCode = async () => {
    setCodeBusy(true);
    setCodeError('');
    try {
      const r = await pb.send('/api/velvet/recovery-code', { method: 'POST' });
      setCodeSheet({ code: r.recoveryCode });
      setNeedsCode(false);
    } catch (err) {
      setCodeError(getErrorMessage(err));
    } finally {
      setCodeBusy(false);
    }
  };

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    setClaimError('');
    const cleanEmail = claimEmail.trim().toLowerCase();
    if (!cleanEmail) return setClaimError('Please enter your email.');
    if (claimPassword.length < 8) return setClaimError('Password must be at least 8 characters.');
    setClaimBusy(true);
    try {
      await pb.send('/api/velvet/claim', { method: 'POST', body: { email: cleanEmail, password: claimPassword } });
      await pb.collection('users').authWithPassword(cleanEmail, claimPassword);
      clearGuestLogin();
      setShowClaim(false);
      setClaimPassword('');
    } catch (err) {
      setClaimError(getErrorMessage(err));
    } finally {
      setClaimBusy(false);
    }
  };

  const makeResetCode = async (memberId) => {
    if (!currentBoard) return;
    try {
      const r = await pb.send('/api/velvet/reset-code', {
        method: 'POST',
        body: { board: currentBoard.id, member: memberId },
      });
      setResetCodes((prev) => ({ ...prev, [memberId]: r }));
    } catch (err) {
      setResetCodes((prev) => ({ ...prev, [memberId]: { error: getErrorMessage(err) } }));
    }
  };

  const handleCreateOrJoinBoard = async (e) => {
    e.preventDefault();
    if (!user?.id || modalSubmitting) return;
    setModalError('');
    setModalSubmitting(true);

    try {
      if (modalTab === 'create') {
        const cleanName = modalBoardName.trim();
        if (!cleanName) {
          setModalError('Enter a name for the board (e.g., Family Christmas 2026).');
          setModalSubmitting(false);
          return;
        }

        const customCode = sanitizeCode(modalBoardCode);
        if (modalBoardCode.trim() && !customCode) {
          setModalError('Invite code must contain letters or numbers.');
          setModalSubmitting(false);
          return;
        }

        let created = null;
        let lastErr = null;
        const maxAttempts = customCode ? 1 : 5;

        for (let i = 0; i < maxAttempts; i += 1) {
          const code = customCode || generateCandidateCode(cleanName);
          try {
            created = await pb.collection('boards').create(
              {
                name: cleanName,
                code,
                members: [user.id],
                managers: [user.id],
                kidProfiles: [],
              },
              { expand: 'members' }
            );
            break;
          } catch (err) {
            lastErr = err;
          }
        }

        if (!created) {
          setModalError(
            customCode
              ? 'That invite code is already taken. Try a different code.'
              : getErrorMessage(lastErr)
          );
          setModalSubmitting(false);
          return;
        }

        setBoards((prev) => [...prev, created]);
        setActiveBoardId(created.id);
        localStorage.setItem('velvet_active_board_id', created.id);
        setModalBoardName('');
        setModalBoardCode('');
        setShowBoardModal(false);
        requestAnimationFrame(() => scrollToColumn(0));
      } else {
        const code = sanitizeCode(modalBoardCode);
        if (!code) {
          setModalError('Enter a board invite code.');
          setModalSubmitting(false);
          return;
        }

        let joined = null;
        try {
          joined = await pb.send('/api/velvet/join', { method: 'POST', body: { code } });
        } catch (err) {
          setModalError(err?.status === 404 ? `No board found with code "${code}".` : getErrorMessage(err));
          setModalSubmitting(false);
          return;
        }

        const updatedBoard = await pb.collection('boards').getOne(joined.id, { expand: 'members' });

        setBoards((prev) =>
          prev.some((b) => b.id === updatedBoard.id)
            ? prev.map((b) => (b.id === updatedBoard.id ? updatedBoard : b))
            : [...prev, updatedBoard]
        );
        setActiveBoardId(updatedBoard.id);
        localStorage.setItem('velvet_active_board_id', updatedBoard.id);
        setModalBoardCode('');
        setShowBoardModal(false);
        requestAnimationFrame(() => scrollToColumn(0));
      }
    } catch (err) {
      setModalError(getErrorMessage(err));
    } finally {
      setModalSubmitting(false);
    }
  };

  const handleAddKidAccount = async (e) => {
    e.preventDefault();
    if (!currentBoard?.id || !user?.id || kidSubmitting) return;
    const cleanName = kidName.trim();
    if (!cleanName) {
      setKidError("Enter the child's name.");
      return;
    }
    if (!kidBirthMonth || !kidBirthDay) {
      setKidError("Choose the child's birthday.");
      return;
    }

    setKidError('');
    setKidSubmitting(true);
    try {
      const existingKids = Array.isArray(currentBoard.kidProfiles) ? currentBoard.kidProfiles : [];
      const nextKids = [
        ...existingKids,
        {
          id: `kid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: cleanName,
          birthday: formatBirthday(kidBirthMonth, kidBirthDay),
          managerIds: Array.from(new Set([user.id, ...kidParentIds])),
        },
      ];

      const updated = await pb.collection('boards').update(
        currentBoard.id,
        { kidProfiles: nextKids },
        { expand: 'members' }
      );
      setBoards((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      setKidName('');
      setKidBirthMonth('');
      setKidBirthDay('');
      setKidError('');
      setKidParentIds([]);
      setShowKidModal(false);
      requestAnimationFrame(() => scrollToColumn(boardMembers.length + nextKids.length - 1));
    } catch (err) {
      setKidError(getErrorMessage(err));
    } finally {
      setKidSubmitting(false);
    }
  };

  const canManageKid = (kid) =>
    isCurrentUserManager || (Array.isArray(kid?.managerIds) && kid.managerIds.includes(user?.id));

  const updateKids = async (makeNextKids) => {
    const existingKids = Array.isArray(currentBoard.kidProfiles) ? currentBoard.kidProfiles : [];
    const updated = await pb.collection('boards').update(
      currentBoard.id,
      { kidProfiles: makeNextKids(existingKids) },
      { expand: 'members' }
    );
    setBoards((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
  };

  const handleToggleKidParent = async (kid, parentId) => {
    if (!currentBoard?.id || !canManageKid(kid) || managerBusy) return;
    const current = Array.isArray(kid.managerIds) ? kid.managerIds : [];
    const isParent = current.includes(parentId);
    if (isParent && current.length <= 1) {
      setKidError(`${kid.name} needs at least one parent.`);
      return;
    }
    setKidError('');
    setManagerBusy(true);
    try {
      const nextIds = isParent ? current.filter((id) => id !== parentId) : [...current, parentId];
      await updateKids((kids) => kids.map((k) => (k.id === kid.id ? { ...k, managerIds: nextIds } : k)));
    } catch (err) {
      setKidError(getErrorMessage(err));
    } finally {
      setManagerBusy(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!currentBoard?.id || !isCurrentUserManager || managerBusy || memberId === user.id) return;
    setManagerError('');
    setManagerBusy(true);
    try {
      const members = (currentBoard.members || []).filter((id) => id !== memberId);
      const managers = managerIds.filter((id) => id !== memberId);
      const kids = (currentBoard.kidProfiles || []).map((k) => {
        const ids = (k.managerIds || []).filter((id) => id !== memberId);
        // never leave a child without a parent: fall back to the remover
        return { ...k, managerIds: ids.length ? ids : [user.id] };
      });
      const updated = await pb.collection('boards').update(
        currentBoard.id,
        { members, managers, kidProfiles: kids },
        { expand: 'members' }
      );
      setBoards((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      setConfirmRemoveMemberId('');
    } catch (err) {
      setManagerError(getErrorMessage(err));
    } finally {
      setManagerBusy(false);
    }
  };

  const handleRemoveKidAccount = async (kidId) => {
    const kid = kidProfiles.find((k) => k.id === kidId);
    if (!currentBoard?.id || !canManageKid(kid) || managerBusy) return;
    if (!window.confirm(`Remove ${kid.name} from this board? Their wishlist column will disappear.`)) return;
    setKidError('');
    setManagerBusy(true);
    try {
      await updateKids((kids) => kids.filter((k) => k.id !== kidId));
    } catch (err) {
      setKidError(getErrorMessage(err));
    } finally {
      setManagerBusy(false);
    }
  };

  const handleImportFile = async (file) => {
    setImportError('');
    setImportLists([]);
    setImportSkip({});
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      setImportError('That file is too big.');
      return;
    }
    try {
      const lists = parseTrelloExport(await file.text());
      if (!lists.length) throw new Error('No open lists found in that file.');
      setImportLists(lists);
    } catch (err) {
      setImportError(err.message || 'Could not read that file.');
    }
  };

  const handleImportLists = async () => {
    if (!currentBoard?.id || !isCurrentUserManager || importBusy) return;
    const chosen = importLists.filter((l) => !importSkip[l.id]);
    if (!chosen.length) {
      setImportError('Pick at least one list.');
      return;
    }
    setImportError('');
    setImportBusy(true);
    try {
      await pb.send('/api/velvet/import-lists', {
        method: 'POST',
        body: { board: currentBoard.id, lists: chosen.map((l) => ({ name: l.name, cards: l.cards })) },
      });
      const fresh = await pb.collection('boards').getOne(currentBoard.id, { expand: 'members' });
      setBoards((prev) => prev.map((b) => (b.id === fresh.id ? fresh : b)));
      const refreshed = await pb.collection('items').getFullList({ filter: `board = "${currentBoard.id}"`, sort: 'created' }).catch(() => null);
      if (refreshed) setItems(refreshed);
      setShowImport(false);
      setImportLists([]);
      setManagerError('');
      setShowManagersModal(true);
    } catch (err) {
      setImportError(getErrorMessage(err));
    } finally {
      setImportBusy(false);
    }
  };

  const handleAssignList = async (kid) => {
    const memberId = assignPick[kid.id];
    if (!currentBoard?.id || !memberId || managerBusy) return;
    const person = boardMembers.find((m) => m.id === memberId) || kidProfiles.find((k) => k.id === memberId);
    if (!window.confirm(`Move everything in "${kid.name}" onto ${person?.name || 'that person'}'s list? The "${kid.name}" column goes away.`)) return;
    setManagerError('');
    setManagerBusy(true);
    try {
      await pb.send('/api/velvet/assign-list', {
        method: 'POST',
        body: { board: currentBoard.id, list: kid.id, member: memberId },
      });
      const fresh = await pb.collection('boards').getOne(currentBoard.id, { expand: 'members' });
      setBoards((prev) => prev.map((b) => (b.id === fresh.id ? fresh : b)));
      const refreshed = await pb.collection('items').getFullList({ filter: `board = "${currentBoard.id}"`, sort: 'created' }).catch(() => null);
      if (refreshed) setItems(refreshed);
    } catch (err) {
      setManagerError(getErrorMessage(err));
    } finally {
      setManagerBusy(false);
    }
  };

  const handleToggleManager = async (targetUserId) => {
    if (!currentBoard?.id || !isCurrentUserManager || managerBusy) return;
    setManagerError('');
    setManagerBusy(true);
    try {
      const currentSet = new Set(managerIds);
      if (currentSet.has(targetUserId)) {
        if (currentSet.size <= 1) {
          setManagerError('A board must have at least one manager.');
          setManagerBusy(false);
          return;
        }
        currentSet.delete(targetUserId);
      } else {
        currentSet.add(targetUserId);
      }

      const updated = await pb.collection('boards').update(
        currentBoard.id,
        { managers: Array.from(currentSet) },
        { expand: 'members' }
      );
      setBoards((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    } catch (err) {
      setManagerError(getErrorMessage(err));
    } finally {
      setManagerBusy(false);
    }
  };

  const handleAddItem = useCallback(
    async ({ recipientId, recipientType, title, link, notes, price, initialDenom, isSecret, photo, imageUrl, originalPrice, allowMultiple }) => {
      if (!currentBoard?.id || !user?.id) return;
      const payload = {
        board: currentBoard.id,
        recipient: recipientType === 'kid' ? '' : recipientId,
        recipientProfile: recipientType === 'kid' ? recipientId : '',
        title,
        link,
        notes,
        currentPrice: price,
        originalPrice: price && originalPrice && originalPrice > price ? originalPrice : price,
        claims:
          isSecret && initialDenom
            ? [{ userId: user.id, by: user.name, denom: initialDenom }]
            : [],
        isSecret,
        allowMultiple: Boolean(allowMultiple),
        ...(imageUrl ? { imageUrl } : {}),
      };
      const created = await pb.collection('items').create(photo ? toFormData({ ...payload, photo }) : payload);
      rememberMine(created.id);
      // Always a new list, so the "new" markers notice this one is yours even if the live update came first.
      setItems((prev) => [...prev.filter((i) => i.id !== created.id), created]);
      toast(`Added ${created.title}`);
    },
    [currentBoard?.id, user]
  );

  const handleEditItem = useCallback(
    async (item, updates) => {
      if (!user?.id) throw new Error('Not signed in.');
      const isOwn = item.recipient === user.id;
      const isKidItem = Boolean(item.recipientProfile);
      const canManageKid =
        isKidItem &&
        (isCurrentUserManager ||
          kidProfiles.some(
            (k) => k.id === item.recipientProfile && Array.isArray(k.managerIds) && k.managerIds.includes(user.id)
          ));

      if (!isOwn && !canManageKid) {
        throw new Error('You do not have permission to edit this gift.');
      }
      const body = updates.photo instanceof Blob ? toFormData(updates) : updates;
      const updated = await pb.collection('items').update(item.id, body);
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    },
    [user?.id, isCurrentUserManager, kidProfiles]
  );

  const handleClaimShare = useCallback(
    async (item, denom) => {
      if (!user?.id) return;
      const latestItem = await pb.collection('items').getOne(item.id).catch(() => item);
      const existingClaims = allClaims(latestItem);
      if (existingClaims.some(isMine(user.id))) {
        setItems((prev) => prev.map((i) => (i.id === latestItem.id ? latestItem : i)));
        return;
      }

      const usedUnits = latestItem.allowMultiple ? 0 : activeClaims(latestItem).reduce((acc, c) => acc + denomToUnits(c.denom), 0);
      const requestedUnits = denomToUnits(denom);
      if (requestedUnits <= 0 || usedUnits + requestedUnits > 10005) {
        setItems((prev) => prev.map((i) => (i.id === latestItem.id ? latestItem : i)));
        throw new Error('Not enough remaining share left on this gift.');
      }

      const nextClaims = [...existingClaims, { userId: user.id, by: user.name, denom }];
      const updated = await pb.collection('items').update(item.id, { claims: nextClaims });
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      toast(denom > 1 ? `You're sharing ${item.title}` : `You're getting ${item.title}`);
    },
    [user]
  );

  const handleReleaseShare = useCallback(
    async (item) => {
      if (!user?.id) return;
      const latestItem = await pb.collection('items').getOne(item.id).catch(() => item);
      const nextClaims = allClaims(latestItem).filter((c) => !isMine(user.id)(c));
      const stillGetting = nextClaims.filter((c) => !c.given).length;
      const ps = latestItem.paidSplits && !Array.isArray(latestItem.paidSplits) ? latestItem.paidSplits : null;
      if (ps?.buyer === user.id && stillGetting > 0) {
        throw new Error("You bought this, so tap Undo first.");
      }
      const update = { claims: nextClaims };
      if (ps) {
        const paid = { ...(ps.paid || {}) };
        delete paid[user.id];
        update.paidSplits = stillGetting === 0 || ps.buyer === user.id ? null : { ...ps, paid };
      }
      const updated = await pb.collection('items').update(item.id, update);
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      toast(`You gave up ${item.title}`);
    },
    [user]
  );

  // Bought / paid / given. Always works from the latest copy of the gift so two people
  // tapping at once don't overwrite each other.
  const saveItemChange = useCallback(
    async (item, change) => {
      if (!user?.id) return;
      const latest = await pb.collection('items').getOne(item.id).catch(() => item);
      const claims = (Array.isArray(latest.claims) ? latest.claims : []).map((c) => ({ ...c }));
      const ps =
        latest.paidSplits && !Array.isArray(latest.paidSplits) && typeof latest.paidSplits === 'object'
          ? { ...latest.paidSplits, paid: { ...(latest.paidSplits.paid || {}) } }
          : null;
      const next = change({ claims, ps, latest });
      const updated = await pb.collection('items').update(item.id, next);
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    },
    [user?.id]
  );

  const handleMarkBought = useCallback(
    (item) =>
      saveItemChange(item, ({ claims, ps, latest }) => {
        const mine = claims.find(isMine(user.id));
        if (!mine) throw new Error('Claim this gift first.');
        if (givesOwn(latest, mine)) {
          mine.bought = true;
          return { claims };
        }
        if (ps?.buyer && ps.buyer !== user.id) throw new Error(`${ps.buyerName || 'Someone'} already bought this.`);
        mine.bought = true;
        return { claims, paidSplits: { buyer: user.id, buyerName: user.name, paid: ps?.paid || {} } };
      }).then(() => toast(`Bought ${item.title}`)),
    [saveItemChange, user]
  );

  const handlePayBuyer = useCallback(
    (item) =>
      saveItemChange(item, ({ claims, ps }) => {
        const mine = claims.find(isMine(user.id));
        if (!mine || !ps?.buyer) throw new Error('Nobody has bought this yet.');
        mine.bought = true;
        ps.paid[user.id] = true;
        return { claims, paidSplits: ps };
      }).then(() => toast(`Paid your share of ${item.title}`)),
    [saveItemChange, user]
  );

  const handleMarkPaid = useCallback(
    (item, userId, value) =>
      saveItemChange(item, ({ claims, ps }) => {
        if (ps?.buyer !== user.id) throw new Error('Only the person who bought it can do that.');
        ps.paid[userId] = Boolean(value);
        const them = claims.find(isMine(userId));
        if (them) them.bought = Boolean(value);
        return { claims, paidSplits: ps };
      }),
    [saveItemChange, user]
  );

  const handleUndoBought = useCallback(
    (item) =>
      saveItemChange(item, ({ claims, ps, latest }) => {
        const mine = claims.find(isMine(user.id));
        if (ps?.buyer === user.id) {
          claims.forEach((c) => {
            if (!c.given && (c === mine || c.denom > 1)) c.bought = false;
          });
          return { claims, paidSplits: null };
        }
        if (mine) mine.bought = false;
        if (givesOwn(latest, mine)) return { claims };
        if (ps) ps.paid[user.id] = false;
        return { claims, paidSplits: ps };
      }),
    [saveItemChange, user]
  );

  const handleMarkGiven = useCallback(
    (item) =>
      saveItemChange(item, ({ claims, ps, latest }) => {
        const year = new Date().getFullYear();
        const mine = claims.find(isMine(user.id));
        if (!mine || !(latest.allowMultiple || givesOwn(latest, mine))) return { givenYear: year };
        // Only mine is finished (with anyone who split it with me); the gift stays on the list.
        const shared = mine.denom > 1;
        claims.forEach((c) => {
          if (c === mine || (shared && !c.given && c.denom > 1)) c.given = year;
        });
        return shared || ps?.buyer === user.id ? { claims, paidSplits: null } : { claims };
      }).then(() => toast(`${item.title} is given`)),
    [saveItemChange, user]
  );
  const handleUndoGiven = useCallback(
    (item) =>
      saveItemChange(item, ({ claims, latest }) => {
        if (latest.givenYear) return { givenYear: 0 };
        const last = claims.findLast((c) => c.userId === user.id && c.given);
        if (last && !claims.some(isMine(user.id))) {
          last.given = 0;
          last.bought = true;
        }
        return { claims };
      }),
    [saveItemChange, user]
  );

  const handleDeleteItem = useCallback(async (itemId) => {
    await pb.collection('items').delete(itemId);
    setItems((prev) => prev.filter((i) => i.id !== itemId));
    toast('Gift removed');
  }, []);

  const handleBulkDeleteItems = useCallback(async (itemIds) => {
    await Promise.all(itemIds.map((id) => pb.collection('items').delete(id)));
    const idSet = new Set(itemIds);
    setItems((prev) => prev.filter((i) => !idSet.has(i.id)));
    toast(itemIds.length === 1 ? 'Gift removed' : `${itemIds.length} gifts removed`);
  }, []);

  const handleSignOut = () => {
    if (isGuestUser(user)) {
      const ok = window.confirm(
        "You're using a guest account. After signing out, the only way back in is your recovery code. Sign out anyway?"
      );
      if (!ok) return;
      clearGuestLogin();
    }
    try {
      window.caches?.delete('vw-api-v1');
      navigator.serviceWorker?.controller?.postMessage({ type: 'clear-api' });
    } catch {
      // not critical
    }
    pb.authStore.clear();
    localStorage.removeItem('velvet_active_board_id');
    setUser(null);
    setBoards([]);
    setItems([]);
  };

  const handleBoardScroll = () => {
    if (scrollRafRef.current) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const container = boardRef.current;
      if (!container) return;
      applyDepth(container, !theme.easyMode);
      const center = container.scrollLeft + container.clientWidth / 2;
      let closestIdx = 0;
      let closestDist = Infinity;
      const children = container.children;
      for (let i = 0; i < children.length; i += 1) {
        const child = children[i];
        const childCenter = child.offsetLeft + child.offsetWidth / 2;
        const dist = Math.abs(center - childCenter);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = i;
        }
      }
      setActiveColumnIdx((prev) => (prev === closestIdx ? prev : closestIdx));
    });
  };

  useEffect(() => {
    return () => {
      if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
    };
  }, []);
  useEffect(() => {
    const refresh = () => applyDepth(boardRef.current, !theme.easyMode);
    refresh();
    window.addEventListener('resize', refresh);
    return () => window.removeEventListener('resize', refresh);
  }, [boardColumns, theme.easyMode, loadingBoards]);

  const copyBoardCode = () => {
    if (!currentBoard) return;
    navigator.clipboard?.writeText(currentBoard.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  if (!user) {
    return (
      <div style={themeVars} className="min-h-screen flex flex-col justify-center items-center p-4">
        <div
          style={{
            backgroundColor: 'var(--vw-card)',
            borderColor: 'var(--vw-border)',
            borderRadius: 'var(--vw-r-card)',
          }}
          className="w-full max-w-md border shadow-lg overflow-hidden"
        >
          <div style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }} className="px-6 py-7 text-center">
            <div
              style={{ backgroundColor: 'var(--vw-accent)' }}
              className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-3 p-2 shadow-inner"
            >
              <WishlistIcon className="w-full h-full" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">Velvet Wishlist</h1>
            <p className="text-sm text-white/80 mt-1">
              Sign in once to stay connected across all your family gift boards.
            </p>
          </div>

          <div className="p-6">
            {(authMode === 'login' || authMode === 'signup') ? (
              <>
            <div
              style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)' }}
              className="grid grid-cols-2 gap-1 p-1 rounded-xl mb-5 border"
            >
              <button
                type="button"
                onClick={() => switchAuthMode('login')}
                style={authMode === 'login' ? { backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' } : {}}
                className="py-2 text-sm font-medium rounded-lg transition cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchAuthMode('signup')}
                style={authMode === 'signup' ? { backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' } : {}}
                className="py-2 text-sm font-medium rounded-lg transition cursor-pointer"
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'signup' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label style={{ color: 'var(--vw-muted)' }} className="block text-xs font-medium mb-1.5">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Matthew"
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      style={{
                        backgroundColor: 'var(--vw-input)',
                        borderColor: 'var(--vw-border)',
                        color: 'var(--vw-text)',
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border text-base sm:text-sm focus:outline-none"
                    />
                  </div>

                  <div>
                    <label style={{ color: 'var(--vw-muted)' }} className="block text-xs font-medium mb-1.5">
                      Your Birthday *
                    </label>
                    <BirthdayPicker month={birthMonth} day={birthDay} onMonth={setBirthMonth} onDay={setBirthDay} />
                  </div>
                </div>
              )}

              <div>
                <label style={{ color: 'var(--vw-muted)' }} className="block text-xs font-medium mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{
                    backgroundColor: 'var(--vw-input)',
                    borderColor: 'var(--vw-border)',
                    color: 'var(--vw-text)',
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-base sm:text-sm focus:outline-none"
                />
              </div>

              <div>
                <label style={{ color: 'var(--vw-muted)' }} className="block text-xs font-medium mb-1.5">
                  Password *
                </label>
                <input
                  type="password"
                  autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                  placeholder={authMode === 'signup' ? 'At least 8 characters' : '••••••••'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{
                    backgroundColor: 'var(--vw-input)',
                    borderColor: 'var(--vw-border)',
                    color: 'var(--vw-text)',
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-base sm:text-sm focus:outline-none"
                />
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-600">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }}
                className="w-full py-3 px-4 rounded-xl disabled:opacity-50 font-medium flex items-center justify-center gap-2 transition shadow-sm cursor-pointer"
              >
                <span>
                  {authSubmitting ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Create Account'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-4 space-y-3">
              {authMode === 'login' && (
                <button
                  type="button"
                  onClick={() => switchAuthMode('recover')}
                  style={{ color: 'var(--vw-muted)' }}
                  className="hit block mx-auto text-xs hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
              <div style={{ color: 'var(--vw-muted)' }} className="flex items-center gap-3 text-[11px]">
                <span style={{ backgroundColor: 'var(--vw-border)' }} className="h-px flex-1" />
                or
                <span style={{ backgroundColor: 'var(--vw-border)' }} className="h-px flex-1" />
              </div>
              <button
                type="button"
                onClick={() => switchAuthMode('guest')}
                style={{ borderColor: 'var(--vw-border)', color: 'var(--vw-text)' }}
                className="w-full py-2.5 rounded-xl border text-sm font-medium cursor-pointer hover:bg-black/5"
              >
                Continue as guest
              </button>
            </div>
              </>
            ) : authMode === 'guest' ? (
              <form onSubmit={handleGuestSubmit} className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold">Continue as guest</h2>
                  <p style={{ color: 'var(--vw-muted)' }} className="text-xs mt-1 leading-relaxed">
                    Just your name and birthday for now. You can add an email and password later from the menu.
                  </p>
                </div>
                <div>
                  <label style={{ color: 'var(--vw-muted)' }} className="block text-xs font-medium mb-1.5">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    autoComplete="given-name"
                    placeholder="e.g., Grandma"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    style={{ backgroundColor: 'var(--vw-input)', borderColor: 'var(--vw-border)', color: 'var(--vw-text)' }}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-base sm:text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label style={{ color: 'var(--vw-muted)' }} className="block text-xs font-medium mb-1.5">
                    Your Birthday *
                  </label>
                  <BirthdayPicker month={birthMonth} day={birthDay} onMonth={setBirthMonth} onDay={setBirthDay} />
                </div>
                {authError && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-600">
                    {authError}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={authSubmitting}
                  style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }}
                  className="w-full py-3 px-4 rounded-xl disabled:opacity-50 font-medium flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <span>{authSubmitting ? 'Please wait...' : 'Continue'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => switchAuthMode('login')}
                  style={{ color: 'var(--vw-muted)' }}
                  className="hit block mx-auto text-xs hover:underline cursor-pointer"
                >
                  Back to sign in
                </button>
              </form>
            ) : (
              <form onSubmit={handleRecoverSubmit} className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold">
                    {recoverInfo ? `Hi ${recoverInfo.name}` : 'Get back into your account'}
                  </h2>
                  <p style={{ color: 'var(--vw-muted)' }} className="text-xs mt-1 leading-relaxed">
                    {recoverInfo
                      ? 'Choose a new password. Your email stays the same.'
                      : 'Enter your recovery code, or a reset code a board manager gave you.'}
                  </p>
                </div>
                {!recoverInfo ? (
                  <div>
                    <label style={{ color: 'var(--vw-muted)' }} className="block text-xs font-medium mb-1.5">
                      Code
                    </label>
                    <input
                      type="text"
                      autoCapitalize="characters"
                      autoComplete="one-time-code"
                      spellCheck={false}
                      placeholder="XXXX-XXXX-XXXX"
                      value={recoverCode}
                      onChange={(e) => setRecoverCode(e.target.value.toUpperCase())}
                      style={{ backgroundColor: 'var(--vw-input)', borderColor: 'var(--vw-border)', color: 'var(--vw-text)' }}
                      className="w-full px-3.5 py-2.5 rounded-xl border text-base font-mono tracking-wider focus:outline-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label style={{ color: 'var(--vw-muted)' }} className="block text-xs font-medium mb-1.5">
                      New password
                    </label>
                    <input
                      type="password"
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      style={{ backgroundColor: 'var(--vw-input)', borderColor: 'var(--vw-border)', color: 'var(--vw-text)' }}
                      className="w-full px-3.5 py-2.5 rounded-xl border text-base sm:text-sm focus:outline-none"
                    />
                  </div>
                )}
                {authError && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-600">
                    {authError}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={authSubmitting}
                  style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }}
                  className="w-full py-3 px-4 rounded-xl disabled:opacity-50 font-medium flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <span>{authSubmitting ? 'Please wait...' : recoverInfo ? 'Save and sign in' : 'Next'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => switchAuthMode('login')}
                  style={{ color: 'var(--vw-muted)' }}
                  className="hit block mx-auto text-xs hover:underline cursor-pointer"
                >
                  Back to sign in
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  const recoverySheetEl = codeSheet && (
    <RecoveryCodeSheet
      sheet={codeSheet}
      isGuest={isGuestUser(user)}
      busy={codeBusy}
      error={codeError}
      onMake={makeRecoveryCode}
      onClose={() => {
        setCodeSheet(null);
        setCodeError('');
      }}
    />
  );

  if (!loadingBoards && boards.length === 0) {
    return (
      <div style={themeVars} className="min-h-screen flex flex-col justify-center items-center p-4">
        <div
          style={{
            backgroundColor: 'var(--vw-card)',
            borderColor: 'var(--vw-border)',
            borderRadius: 'var(--vw-r-card)',
          }}
          className="w-full max-w-md border shadow-lg overflow-hidden"
        >
          <div style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }} className="px-6 py-6 flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold">Welcome, {user.name}!</h1>
              <p className="text-xs text-white/80 mt-0.5">
                Create a named gift board or join one with an invite code.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              style={{ backgroundColor: 'var(--vw-accent)', color: 'var(--vw-on-accent)' }}
              className="text-xs px-2.5 py-1.5 rounded-lg cursor-pointer"
            >
              Sign Out
            </button>
          </div>

          <div className="p-6">
            <div
              style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)' }}
              className="grid grid-cols-2 gap-1 p-1 rounded-xl mb-5 border"
            >
              <button
                type="button"
                onClick={() => {
                  setModalTab('create');
                  setModalError('');
                }}
                style={modalTab === 'create' ? { backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' } : {}}
                className="py-2 text-sm font-medium rounded-lg transition cursor-pointer"
              >
                Create Named Board
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalTab('join');
                  setModalError('');
                }}
                style={modalTab === 'join' ? { backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' } : {}}
                className="py-2 text-sm font-medium rounded-lg transition cursor-pointer"
              >
                Join with Code
              </button>
            </div>

            <form onSubmit={handleCreateOrJoinBoard} className="space-y-4">
              {modalTab === 'create' && (
                <div>
                  <label style={{ color: 'var(--vw-muted)' }} className="block text-xs font-medium mb-1.5">
                    Board Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Family Christmas 2026"
                    value={modalBoardName}
                    onChange={(e) => setModalBoardName(e.target.value)}
                    style={{
                      backgroundColor: 'var(--vw-input)',
                      borderColor: 'var(--vw-border)',
                      color: 'var(--vw-text)',
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-base sm:text-sm"
                  />
                </div>
              )}

              <div>
                <label style={{ color: 'var(--vw-muted)' }} className="block text-xs font-medium mb-1.5">
                  {modalTab === 'create' ? 'Custom Invite Code (Optional)' : 'Board Invite Code *'}
                </label>
                <input
                  type="text"
                  placeholder={modalTab === 'create' ? 'Leave blank to auto-generate' : 'e.g., FAMILY-XMAS'}
                  value={modalBoardCode}
                  onChange={(e) => setModalBoardCode(e.target.value)}
                  style={{
                    backgroundColor: 'var(--vw-input)',
                    borderColor: 'var(--vw-border)',
                    color: 'var(--vw-text)',
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border uppercase text-base sm:text-sm"
                />
              </div>

              {modalError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-600">
                  {modalError}
                </div>
              )}

              <button
                type="submit"
                disabled={modalSubmitting}
                style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }}
                className="w-full py-3 px-4 rounded-xl disabled:opacity-50 font-medium flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{modalTab === 'create' ? 'Create Board' : 'Join Board'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
        {recoverySheetEl}
      </div>
    );
  }

  const filteredPresets = SORTED_PRESETS.filter(
    (p) => p.category === themeCategory && (themeTone === 'all' || (themeTone === 'dark') === p.dark)
  );

  return (
    <div style={themeVars} className={`h-[100dvh] flex flex-col relative overflow-hidden ${theme.easyMode ? 'vw-easy' : ''}`}>
      <div id="vw-portal" />
      <Toaster />
      {recoverySheetEl}
      {tourOn && TOUR_STEPS[tourStep] && (
        <TourOverlay
          step={TOUR_STEPS[tourStep]}
          index={tourStep}
          total={TOUR_STEPS.length}
          onNext={() => setTourStep((i) => Math.min(i + 1, TOUR_STEPS.length - 1))}
          onBack={() => setTourStep((i) => Math.max(i - 1, 0))}
          onClose={endTour}
        />
      )}
      {showClaim && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center p-4 z-[60]">
          <form
            onSubmit={handleClaimSubmit}
            role="dialog"
            aria-label="Save your account"
            style={{ backgroundColor: 'var(--vw-card)', borderColor: 'var(--vw-border)', color: 'var(--vw-text)', borderRadius: 'var(--vw-r-card)' }}
            className="w-full max-w-md border shadow-xl p-5 space-y-4"
          >
            <div className="flex items-center gap-2">
              <UserCheck style={{ color: 'var(--vw-accent)' }} className="w-5 h-5" />
              <h3 className="font-semibold text-base">Save your account</h3>
            </div>
            <p style={{ color: 'var(--vw-muted)' }} className="text-sm leading-relaxed">
              Add an email and password so you can sign in on any device. Your lists, claims and chats all stay.
            </p>
            <input
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-label="Email"
              value={claimEmail}
              onChange={(e) => setClaimEmail(e.target.value)}
              style={{ backgroundColor: 'var(--vw-input)', borderColor: 'var(--vw-border)', color: 'var(--vw-text)' }}
              className="w-full px-3.5 py-2.5 rounded-xl border text-base focus:outline-none"
            />
            <input
              type="password"
              autoComplete="new-password"
              placeholder="Password, at least 8 characters"
              aria-label="Password"
              value={claimPassword}
              onChange={(e) => setClaimPassword(e.target.value)}
              style={{ backgroundColor: 'var(--vw-input)', borderColor: 'var(--vw-border)', color: 'var(--vw-text)' }}
              className="w-full px-3.5 py-2.5 rounded-xl border text-base focus:outline-none"
            />
            {claimError && <p className="text-xs text-rose-600">{claimError}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowClaim(false)}
                style={{ borderColor: 'var(--vw-border)' }}
                className="flex-1 py-3 rounded-xl border font-medium cursor-pointer"
              >
                Not now
              </button>
              <button
                type="submit"
                disabled={claimBusy}
                style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }}
                className="flex-1 py-3 rounded-xl font-medium disabled:opacity-50 cursor-pointer"
              >
                {claimBusy ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
      {theme.bgImage && (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <img
            src={theme.bgImage}
            alt=""
            style={{ filter: `blur(${theme.bgBlur}px)`, transform: 'scale(1.06)' }}
            className="w-full h-full object-cover"
          />
          <div
            style={{ backgroundColor: `rgba(0, 0, 0, ${theme.bgDim / 100})` }}
            className="absolute inset-0"
          />
        </div>
      )}

      <header
        style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF', paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
        className="px-4 pb-3 sticky top-0 z-20"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div data-tour="board" className="relative flex items-center gap-1.5 min-w-0">
            <span className="text-lg font-semibold truncate max-w-[60vw] sm:max-w-sm">{currentBoard?.name || 'Boards'}</span>
            <ChevronDown className="w-4 h-4 opacity-70 shrink-0" />
            <select
              value={currentBoard?.id || ''}
              onChange={(e) => {
                if (e.target.value === '__NEW__') {
                  openBoardModal('create');
                  return;
                }
                setActiveBoardId(e.target.value);
                localStorage.setItem('velvet_active_board_id', e.target.value);
                requestAnimationFrame(() => scrollToColumn(0));
              }}
              aria-label="Switch board"
              className="absolute inset-0 w-full h-full opacity-0 text-base cursor-pointer"
            >
              {boards.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
              <option value="__NEW__">Create or join another board...</option>
            </select>
          </div>

          <div className="flex items-center shrink-0 -mr-2">
            <div className="relative">
              <BellButton
                rows={activity}
                ready={Boolean(currentBoard) && (tourOn || freshBoardId === currentBoard.id)}
                storeKey={`velvet_bell_${currentBoard?.id || ''}_${user?.id || ''}`}
                open={showActivity}
                onToggle={() => setShowActivity((v) => !v)}
              />
              {showActivity && (
                <>
                  {createPortal(<div className="vw-dim fixed inset-0 z-[15] bg-black/30" onClick={() => setShowActivity(false)} />, document.body)}
                  <div
                    role="dialog"
                    aria-label="Activity"
                    style={{ backgroundColor: 'var(--vw-card)', color: 'var(--vw-text)', borderColor: 'var(--vw-border)', borderRadius: 'var(--vw-r-inner)' }}
                    className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-16 sm:top-full sm:mt-2 z-50 sm:w-80 border shadow-xl py-2 text-sm max-h-[60dvh] overflow-y-auto"
                  >
                    {activity.length === 0 ? (
                      <p style={{ color: 'var(--vw-muted)' }} className="px-4 py-3">
                        Nothing new. You're all caught up.
                      </p>
                    ) : (
                      activity.map((a) => (
                        <button
                          key={a.key}
                          type="button"
                          onClick={() => {
                            setShowActivity(false);
                            if (a.idx >= 0) scrollToColumn(a.idx);
                          }}
                          className="w-full flex items-start gap-3 px-4 py-2.5 text-left hover:bg-black/5 cursor-pointer"
                        >
                          {a.kind === 'money' ? (
                            <DollarSign style={{ color: 'var(--vw-accent)' }} className="w-4 h-4 mt-0.5 shrink-0" />
                          ) : (
                            <Gift style={{ color: 'var(--vw-accent)' }} className="w-4 h-4 mt-0.5 shrink-0" />
                          )}
                          <span>{a.text}</span>
                        </button>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
            {currentBoard && (
              <button
                type="button"
                onClick={() => setShowShopping(true)}
                aria-label={shoppingCount > 0 ? `Shopping list, ${shoppingCount} to buy` : 'Shopping list'}
                data-tour="shop"
                className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/10 cursor-pointer relative"
              >
                <ShoppingBag className="w-5 h-5" />
                {shoppingCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    <RollingNumber value={shoppingCount} />
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowThemeDrawer(true)}
              aria-label="Change theme"
              className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/10 cursor-pointer"
            >
              <Palette className="w-5 h-5" />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowBoardMenu((v) => !v)}
                aria-expanded={showBoardMenu}
                aria-haspopup="menu"
                aria-label="Menu"
                data-tour="menu"
                className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/10 cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              {showBoardMenu && (
                <>
                  {createPortal(<div className="vw-dim fixed inset-0 z-[15] bg-black/30" onClick={() => setShowBoardMenu(false)} />, document.body)}
                  <div
                    role="menu"
                    style={{ backgroundColor: 'var(--vw-card)', color: 'var(--vw-text)', borderColor: 'var(--vw-border)', borderRadius: 'var(--vw-r-inner)' }}
                    className="absolute right-0 top-full mt-2 z-50 w-64 border shadow-xl py-2 text-sm"
                  >
                    <p style={{ color: 'var(--vw-muted)' }} className="px-4 pb-2 text-xs">
                      {user.name}
                      {isGuestUser(user) ? ' · guest' : ''}
                      {isCurrentUserManager ? ' · manager' : ''}
                      {user.birthday ? ` · ${user.birthday}` : ''}
                    </p>
                    {[
                      isGuestUser(user) && { icon: UserCheck, label: 'Save your account', run: () => { setClaimError(''); setShowClaim(true); } },
                      currentBoard && { icon: UserPlus, label: 'Add a child', run: () => { setKidError(''); setKidName(''); setShowKidModal(true); } },
                      currentBoard && { icon: Gift, label: 'Secret Santa', run: () => setShowSanta(true) },
                      currentBoard && isCurrentUserManager && { icon: FileUp, label: 'Import lists from Trello', run: () => { setImportError(''); setImportLists([]); setImportSkip({}); setShowImport(true); } },
                      currentBoard && { icon: ShieldCheck, label: `Managers (${managerIds.length})`, run: () => { setManagerError(''); setShowManagersModal(true); } },
                      currentBoard && { icon: copiedCode ? Check : Copy, label: copiedCode ? 'Code copied' : `Invite code ${currentBoard.code}`, keepOpen: true, run: copyBoardCode },
                      currentBoard && { icon: ExternalLink, label: 'Add from any site', run: () => setShowAddFromSite(true) },
                      { icon: Plus, label: 'Join or create a board', run: () => openBoardModal('create') },
                      currentBoard && { icon: Compass, label: 'Take the tour', run: () => setTourStep(0) },
                      { icon: KeyRound, label: 'Recovery code', run: () => { setCodeError(''); setCodeSheet({ code: '' }); } },
                      { icon: LogOut, label: 'Sign out', run: handleSignOut },
                    ]
                      .filter(Boolean)
                      .map(({ icon: Icon, label, run, keepOpen }) => (
                        <button
                          key={label}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            if (!keepOpen) setShowBoardMenu(false);
                            run();
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-black/5 cursor-pointer"
                        >
                          <Icon style={{ color: 'var(--vw-muted)' }} className="w-4 h-4" />
                          {label}
                        </button>
                      ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {!online && (
        <div
          role="status"
          style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)', color: 'var(--vw-muted)' }}
          className="px-4 py-2 text-xs border-b relative z-10"
        >
          You're offline. Showing what was saved last time. Changes will work again once you're back online.
        </div>
      )}

      {needsCode && (
        <div
          style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)', color: 'var(--vw-text)' }}
          className="px-4 py-2 text-sm relative z-10 border-b"
        >
          <div className="max-w-7xl mx-auto flex items-center gap-2">
            <KeyRound style={{ color: 'var(--vw-accent)' }} className="w-4 h-4 shrink-0" />
            <button
              type="button"
              onClick={() => {
                setCodeError('');
                setCodeSheet({ code: '' });
              }}
              className="flex-1 min-w-0 py-1 text-left cursor-pointer"
            >
              <span className="font-medium">Make a recovery code</span>{' '}
              <span style={{ color: 'var(--vw-muted)' }}>so you can get back in if you forget your password.</span>
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.setItem(`velvet_rc_later_${user.id}`, '1');
                } catch {
                  // ignore
                }
                setNeedsCode(false);
              }}
              aria-label="Hide recovery code reminder"
              style={{ color: 'var(--vw-muted)' }}
              className="p-1.5 -mr-1.5 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {!dismissedNotice && birthdayNudges.length > 0 && (
        <div
          style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)', color: 'var(--vw-text)' }}
          className="px-4 py-1 text-sm relative z-10 border-b"
        >
          <div className={`max-w-7xl mx-auto flex justify-between ${allNudges ? 'items-start' : 'items-center'}`}>
            <div className="flex-1 min-w-0">
              {giftsLoading ? (
                <div className="min-h-11 flex items-center"><div className="vw-skel h-4 w-3/5" /></div>
              ) : (allNudges ? birthdayNudges : birthdayNudges.slice(0, 1)).map((entry) => {
                const when = entry.info.isToday
                  ? 'is today'
                  : entry.info.daysUntil === 1
                  ? 'is tomorrow'
                  : `is in ${entry.info.daysUntil} days`;
                return (
                  <button
                    key={entry.member.id}
                    type="button"
                    onClick={() => scrollToColumn(entry.idx)}
                    className="w-full min-h-11 flex items-center gap-2 text-left leading-snug cursor-pointer"
                  >
                    <Cake style={{ color: 'var(--vw-accent)' }} className="w-4 h-4 shrink-0" />
                    <span className="flex-1 min-w-0">
                      <span className="font-medium">{entry.member.name}'s birthday {when}.</span>{' '}
                      <span style={{ color: 'var(--vw-muted)' }}>
                        {entry.hasMyGift
                          ? "You've got something sorted."
                          : entry.info.isToday
                          ? 'Send them some love.'
                          : 'Nothing from you yet.'}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            {birthdayNudges.length > 1 && (
              <button
                type="button"
                onClick={() => setAllNudges((v) => !v)}
                aria-expanded={allNudges}
                style={{ color: 'var(--vw-muted)' }}
                className="min-h-11 px-2 shrink-0 whitespace-nowrap underline underline-offset-2 cursor-pointer"
              >
                {allNudges ? 'Less' : `${birthdayNudges.length - 1} more`}
              </button>
            )}
            <button
              type="button"
              onClick={() => setDismissedNotice(true)}
              aria-label="Hide birthday reminders for today"
              style={{ color: 'var(--vw-muted)' }}
              className="w-11 h-11 -mr-3 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div
        style={{ borderColor: 'var(--vw-border)' }}
        className="border-b px-4 relative z-10"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div role="tablist" className="vw-tabs flex items-center gap-6 overflow-x-auto">
            {boardColumns.map((member, idx) => {
              const isMe = !member.isKid && member.id === user.id;
              const isActive = idx === activeColumnIdx;
              const bday = getBirthdayCountdown(member.birthday);
              return (
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  key={member.id}
                  onClick={() => scrollToColumn(idx)}
                  style={{
                    color: isActive ? 'var(--vw-text)' : 'var(--vw-muted)',
                    borderBottomColor: isActive ? 'var(--vw-accent)' : 'transparent',
                  }}
                  className={`shrink-0 py-3 text-[15px] border-b-2 flex items-center gap-1.5 cursor-pointer ${
                    isActive ? 'font-semibold' : 'font-normal'
                  }`}
                >
                  <span>{isMe ? 'You' : member.name}</span>
                  {(bday?.isToday || bday?.isSoon) && (
                    <span aria-label="Birthday soon" className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                  )}
                  {!isActive && newIdsByColumn[member.id] && (
                    <span aria-label="New gifts" className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="hidden md:flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => scrollToColumn(activeColumnIdx - 1)}
              disabled={activeColumnIdx === 0}
              style={{
                backgroundColor: 'var(--vw-card)',
                borderColor: 'var(--vw-border)',
                color: 'var(--vw-text)',
              }}
              className="p-1.5 rounded-lg border disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollToColumn(activeColumnIdx + 1)}
              disabled={activeColumnIdx >= boardColumns.length - 1}
              style={{
                backgroundColor: 'var(--vw-card)',
                borderColor: 'var(--vw-border)',
                color: 'var(--vw-text)',
              }}
              className="p-1.5 rounded-lg border disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {loadingBoards && !currentBoard ? (
        <div className="flex-1 min-h-0 overflow-hidden flex gap-4 px-4 py-5 max-w-7xl w-full mx-auto relative z-10">
          {[0, 1, 2].map((n) => (
            <div
              key={n}
              style={{ backgroundColor: 'var(--vw-card)', borderColor: 'var(--vw-border)', borderRadius: 'var(--vw-r-card)' }}
              className="shrink-0 w-[88vw] sm:w-[375px] h-fit border p-4 space-y-4"
            >
              <div className="vw-skel h-6 w-2/5" />
              <div className="vw-skel h-12" />
              <GiftSkeletons />
            </div>
          ))}
        </div>
      ) : (
        <main
          ref={boardRef}
          onScroll={handleBoardScroll}
          className="flex-1 min-h-0 flex gap-4 overflow-x-auto snap-x snap-mandatory px-4 py-5 items-start max-w-7xl w-full mx-auto relative z-10"
        >
          {boardColumns.map((member) => (
            <GiftColumn
              key={member.id}
              member={member}
              items={itemsByRecipient[member.id] || []}
              currentUser={user}
              isBoardManager={isCurrentUserManager}
              onAddItem={handleAddItem}
              onEditItem={handleEditItem}
              onClaimShare={handleClaimShare}
              onReleaseShare={handleReleaseShare}
              onMarkBought={handleMarkBought}
              onPayBuyer={handlePayBuyer}
              onMarkPaid={handleMarkPaid}
              onUndoBought={handleUndoBought}
              onMarkGiven={handleMarkGiven}
              onUndoGiven={handleUndoGiven}
              prefill={!member.isKid && member.id === user.id ? prefill : null}
              onPrefillUsed={() => setPrefill(null)}
              onDeleteItem={handleDeleteItem}
              onBulkDeleteItems={handleBulkDeleteItems}
              messages={messagesByAbout[member.id]}
              memberNames={memberNames}
              onSendMessage={handleSendMessage}
              onDeleteMessage={handleDeleteMessage}
              easyMode={Boolean(theme.easyMode)}
              newIds={newIdsByColumn[member.id]}
              loading={giftsLoading}
              onSaveProfile={handleSaveProfile}
            />
          ))}
        </main>
      )}

      {showKidModal && currentBoard && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div
            style={{
              backgroundColor: 'var(--vw-card)',
              borderColor: 'var(--vw-border)',
              color: 'var(--vw-text)',
              borderRadius: 'var(--vw-r-card)',
            }}
            className="w-full max-w-md border shadow-xl overflow-hidden"
          >
            <div style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }} className="px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Baby className="w-4 h-4" />
                <h3 className="font-semibold text-base">Kid Accounts · {currentBoard.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowKidModal(false)}
                className="hit text-xs text-white/80 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="p-5 space-y-4">
              <form onSubmit={handleAddKidAccount} className="space-y-3">
                <div>
                  <label style={{ color: 'var(--vw-muted)' }} className="block text-xs font-medium mb-1">
                    Child's Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Chloe"
                    value={kidName}
                    onChange={(e) => setKidName(e.target.value)}
                    style={{
                      backgroundColor: 'var(--vw-input)',
                      borderColor: 'var(--vw-border)',
                      color: 'var(--vw-text)',
                    }}
                    className="w-full px-3 py-2 rounded-xl border text-base sm:text-sm"
                  />
                </div>

                <div>
                  <label style={{ color: 'var(--vw-muted)' }} className="block text-xs font-medium mb-1">
                    Child's Birthday *
                  </label>
                  <BirthdayPicker month={kidBirthMonth} day={kidBirthDay} onMonth={setKidBirthMonth} onDay={setKidBirthDay} pad="py-2" />
                </div>

                {boardMembers.length > 1 && (
                  <div>
                    <label style={{ color: 'var(--vw-muted)' }} className="block text-xs font-medium mb-1">
                      Parents
                    </label>
                    <p style={{ color: 'var(--vw-muted)' }} className="text-[11px] mb-1.5">
                      Parents can edit this child's list and remove them. You're included.
                    </p>
                    <ParentChips
                      members={boardMembers}
                      selectedIds={kidParentIds}
                      lockedId={user.id}
                      onToggle={(id) =>
                        setKidParentIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
                      }
                    />
                  </div>
                )}

                {kidError && <p className="text-xs text-rose-600">{kidError}</p>}

                <button
                  type="submit"
                  disabled={kidSubmitting || !kidName.trim()}
                  style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }}
                  className="w-full min-h-12 rounded-xl disabled:opacity-50 text-sm font-semibold cursor-pointer"
                >
                  {kidSubmitting ? 'Adding Kid...' : '+ Add Kid Account Column'}
                </button>
              </form>

              {kidProfiles.length > 0 && (
                <div style={{ borderColor: 'var(--vw-border)' }} className="border-t pt-3 space-y-2">
                  <p style={{ color: 'var(--vw-muted)' }} className="text-xs font-medium">
                    Kids on This Board ({kidProfiles.length})
                  </p>
                  <div className="space-y-1.5 max-h-72 overflow-y-auto">
                    {kidProfiles.map((kid) => (
                      <div
                        key={kid.id}
                        style={{
                          backgroundColor: 'var(--vw-surface)',
                          borderColor: 'var(--vw-border)',
                        }}
                        className="px-3 py-2 rounded-xl border text-xs space-y-2"
                      >
                       <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="font-semibold">{kid.name}</span>
                          {kid.birthday && <span className="opacity-70 ml-2">· {kid.birthday}</span>}
                        </div>
                        {canManageKid(kid) && (
                          <button
                            type="button"
                            disabled={managerBusy}
                            onClick={() => handleRemoveKidAccount(kid.id)}
                            className="hit-tight text-rose-600 hover:underline text-[11px] font-medium cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                       </div>
                        {canManageKid(kid) ? (
                          <ParentChips
                            members={boardMembers}
                            selectedIds={kid.managerIds}
                            disabled={managerBusy}
                            onToggle={(id) => handleToggleKidParent(kid, id)}
                          />
                        ) : (
                          <p className="opacity-70 text-[11px]">
                            Parents:{' '}
                            {boardMembers.filter((m) => kid.managerIds.includes(m.id)).map((m) => m.name).join(', ') || '—'}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showAddFromSite && <AddFromSiteSheet onClose={() => setShowAddFromSite(false)} />}

      {showShopping && currentBoard && (
        <ShoppingListSheet
          items={items}
          columns={boardColumns}
          me={user.id}
          onClose={() => setShowShopping(false)}
          onOpenList={(idx) => {
            setShowShopping(false);
            scrollToColumn(idx);
          }}
          onBought={handleMarkBought}
          onPaid={handlePayBuyer}
          onGiven={handleMarkGiven}
          onUndo={handleUndoBought}
        />
      )}

      {showSanta && currentBoard && (
        <SantaSheet
          board={currentBoard}
          members={boardMembers}
          me={user.id}
          isManager={isCurrentUserManager}
          onClose={() => setShowSanta(false)}
          onOpenList={(id) => {
            setShowSanta(false);
            const idx = boardColumns.findIndex((c) => !c.isKid && c.id === id);
            if (idx >= 0) scrollToColumn(idx);
          }}
        />
      )}

      {showImport && currentBoard && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div
            role="dialog"
            aria-label="Import lists from Trello"
            style={{ backgroundColor: 'var(--vw-card)', borderColor: 'var(--vw-border)', color: 'var(--vw-text)', borderRadius: 'var(--vw-r-card)' }}
            className="w-full max-w-md border shadow-xl overflow-hidden"
          >
            <div style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }} className="px-5 py-4 flex items-center justify-between">
              <h3 className="font-semibold text-base">Import from Trello</h3>
              <button type="button" onClick={() => setShowImport(false)} className="hit text-xs text-white/80 hover:text-white cursor-pointer">
                Close
              </button>
            </div>
            <div className="p-5 space-y-3">
              <p style={{ color: 'var(--vw-muted)' }} className="text-xs leading-relaxed">
                In Trello, open your board, then Menu → Print, export and share → Export as JSON. Pick that file here. Each list becomes a column you can move onto a real person once they join.
              </p>
              <input
                type="file"
                accept=".json,application/json"
                aria-label="Trello .json file"
                onChange={(e) => handleImportFile(e.target.files?.[0])}
                style={{ borderColor: 'var(--vw-border)' }}
                className="block w-full text-xs border rounded-xl p-2"
              />
              {importError && <p className="text-xs text-rose-600">{importError}</p>}
              {importLists.length > 0 && (
                <div className="space-y-1.5 max-h-60 overflow-y-auto">
                  {importLists.map((l) => (
                    <label
                      key={l.id}
                      style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)' }}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl border text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={!importSkip[l.id]}
                        onChange={(e) => setImportSkip((prev) => ({ ...prev, [l.id]: !e.target.checked }))}
                        className="w-4 h-4"
                      />
                      <span className="font-semibold min-w-0 truncate">{l.name}</span>
                      <span className="opacity-70 ml-auto shrink-0">
                        {l.cards.length} {l.cards.length === 1 ? 'idea' : 'ideas'}
                      </span>
                    </label>
                  ))}
                </div>
              )}
              {importLists.length > 0 && (
                <button
                  type="button"
                  disabled={importBusy}
                  onClick={handleImportLists}
                  style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }}
                  className="w-full min-h-12 rounded-xl disabled:opacity-50 text-sm font-semibold cursor-pointer"
                >
                  {importBusy ? 'Importing…' : `Import ${importLists.filter((l) => !importSkip[l.id]).length} lists`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {showManagersModal && currentBoard && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div
            style={{
              backgroundColor: 'var(--vw-card)',
              borderColor: 'var(--vw-border)',
              color: 'var(--vw-text)',
              borderRadius: 'var(--vw-r-card)',
            }}
            className="w-full max-w-md border shadow-xl overflow-hidden"
          >
            <div style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }} className="px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" />
                <h3 className="font-semibold text-base">Board Managers · {currentBoard.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowManagersModal(false)}
                className="hit text-xs text-white/80 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="p-5 space-y-3 max-h-[75dvh] overflow-y-auto">
              <p style={{ color: 'var(--vw-muted)' }} className="text-xs leading-relaxed">
                Managers can remove people from the board, manage any kid account, and promote or demote other managers. Removing someone takes them off this board; their account and gifts are kept.
              </p>

              {managerError && <p className="text-xs text-rose-600">{managerError}</p>}

              <div className="space-y-2">
                {boardMembers.map((member) => {
                  const isMgr = managerIds.includes(member.id);
                  return (
                    <div
                      key={member.id}
                      style={{
                        backgroundColor: 'var(--vw-surface)',
                        borderColor: 'var(--vw-border)',
                      }}
                      className="px-3.5 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold">
                          {member.name} {member.id === user.id ? '(You)' : ''}
                        </span>
                        <span className="opacity-70 ml-2">· {member.birthday}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                      {isCurrentUserManager && member.id !== user.id && (
                        confirmRemoveMemberId === member.id ? (
                          <>
                            <button
                              type="button"
                              disabled={managerBusy}
                              onClick={() => handleRemoveMember(member.id)}
                              className="hit-tight px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Confirm remove
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveMemberId('')}
                              className="hit-tight text-[11px] opacity-75 hover:underline cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={managerBusy}
                            onClick={() => setConfirmRemoveMemberId(member.id)}
                            className="hit-tight text-rose-600 hover:underline text-[11px] font-medium cursor-pointer"
                          >
                            Remove
                          </button>
                        )
                      )}
                      {isCurrentUserManager ? (
                        <button
                          type="button"
                          disabled={managerBusy}
                          onClick={() => handleToggleManager(member.id)}
                          style={
                            isMgr
                              ? { backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }
                              : {
                                  backgroundColor: 'var(--vw-card)',
                                  color: 'var(--vw-text)',
                                  borderColor: 'var(--vw-border)',
                                }
                          }
                          className="hit-tight px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer"
                        >
                          {isMgr ? 'Manager' : 'Make Manager'}
                        </button>
                      ) : (
                        <span className="text-[11px] font-medium opacity-75">
                          {isMgr ? 'Manager' : 'Member'}
                        </span>
                      )}
                      </div>
                      <div className="w-full">
                        {isCurrentUserManager && member.id !== user.id && (
                          resetCodes[member.id]?.code ? (
                            <p className="leading-relaxed">
                              Reset code{' '}
                              <span className="font-mono font-semibold tracking-wider select-all">{resetCodes[member.id].code}</span>
                              <span className="opacity-70 block">
                                Works for 24 hours. {member.name} taps "Forgot password?" on the sign-in screen and enters it.
                              </span>
                            </p>
                          ) : (
                            <button
                              type="button"
                              onClick={() => makeResetCode(member.id)}
                              className="hit-tight text-[11px] underline opacity-75 hover:opacity-100 cursor-pointer"
                            >
                              Reset password
                            </button>
                          )
                        )}
                        {resetCodes[member.id]?.error && (
                          <p className="text-rose-600">{resetCodes[member.id].error}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {isCurrentUserManager && kidProfiles.some((k) => k.imported) && (
                <div style={{ borderColor: 'var(--vw-border)' }} className="border-t pt-3 space-y-2">
                  <p style={{ color: 'var(--vw-muted)' }} className="text-xs leading-relaxed">
                    Imported lists. Move each onto a person who has joined, or onto a child.
                  </p>
                  <div className="space-y-2">
                    {kidProfiles.filter((k) => k.imported).map((kid) => {
                      const count = items.filter((i) => i.recipientProfile === kid.id).length;
                      return (
                        <div
                          key={kid.id}
                          style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)' }}
                          className="px-3.5 py-2.5 rounded-xl border text-xs space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold min-w-0 truncate">{kid.name}</span>
                            <span className="opacity-70 shrink-0">{count} {count === 1 ? 'idea' : 'ideas'}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <select
                              aria-label={`Move ${kid.name} onto`}
                              value={assignPick[kid.id] || ''}
                              onChange={(e) => setAssignPick((prev) => ({ ...prev, [kid.id]: e.target.value }))}
                              style={{ backgroundColor: 'var(--vw-input)', borderColor: 'var(--vw-border)', color: 'var(--vw-text)' }}
                              className="flex-1 min-w-0 border rounded-lg px-2 py-2 text-base sm:text-xs"
                            >
                              <option value="">Move onto…</option>
                              {boardMembers.map((m) => (
                                <option key={m.id} value={m.id}>{m.name}</option>
                              ))}
                              {kidProfiles.some((k) => !k.imported) && (
                                <optgroup label="Children">
                                  {kidProfiles.filter((k) => !k.imported).map((k) => (
                                    <option key={k.id} value={k.id}>{k.name}</option>
                                  ))}
                                </optgroup>
                              )}
                            </select>
                            <button
                              type="button"
                              disabled={managerBusy || !assignPick[kid.id]}
                              onClick={() => handleAssignList(kid)}
                              style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }}
                              className="hit-tight px-3 py-2 rounded-lg disabled:opacity-40 text-[11px] font-semibold cursor-pointer"
                            >
                              Move
                            </button>
                          </div>
                          <button
                            type="button"
                            disabled={managerBusy}
                            onClick={() => handleRemoveKidAccount(kid.id)}
                            className="hit-tight text-rose-600 hover:underline text-[11px] cursor-pointer"
                          >
                            Remove list
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showThemeDrawer && (
        <div
          className="fixed inset-0 bg-black/50 flex justify-end z-50"
          onClick={() => setShowThemeDrawer(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Appearance"
            style={{
              backgroundColor: 'var(--vw-card)',
              borderColor: 'var(--vw-border)',
              color: 'var(--vw-text)',
            }}
            className="w-full max-w-md h-[100dvh] border-l shadow-2xl flex flex-col overflow-hidden"
          >
            <div
              style={{
                backgroundColor: 'var(--vw-primary)',
                color: '#FFFFFF',
                paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
              }}
              className="px-4 pb-3 flex items-center justify-between shrink-0"
            >
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4" />
                <h3 className="font-semibold text-base">Customize Appearance</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => wipeFrom(e, resetTheme)}
                  className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowThemeDrawer(false)}
                  aria-label="Close appearance drawer"
                  className="min-h-11 px-3 rounded-lg bg-white/15 hover:bg-white/25 text-sm font-semibold cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>

            <div className="p-5 space-y-6 overflow-y-auto overscroll-contain flex-1 min-h-0">
              <button
                type="button"
                role="switch"
                data-tour="easy"
                aria-checked={Boolean(theme.easyMode)}
                onClick={() => setTheme((prev) => ({ ...prev, easyMode: !prev.easyMode }))}
                style={{
                  backgroundColor: theme.easyMode ? 'var(--vw-primary)' : 'var(--vw-surface)',
                  color: theme.easyMode ? '#FFFFFF' : 'var(--vw-text)',
                  borderColor: 'var(--vw-border)',
                }}
                className="w-full flex items-center gap-3 p-4 rounded-2xl border text-left cursor-pointer"
              >
                <Eye className="w-6 h-6 shrink-0" />
                <span className="flex-1">
                  <span className="block text-base font-semibold">Easy View</span>
                  <span className="block text-xs opacity-80">
                    Bigger text and buttons, fewer menus. Great for grandparents. Only changes this device.
                  </span>
                </span>
                <span
                  className={`w-12 h-7 rounded-full p-1 flex shrink-0 transition ${
                    theme.easyMode ? 'bg-white/30 justify-end' : 'bg-black/15 justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow" />
                </span>
              </button>

              <div>
                <p style={{ color: 'var(--vw-muted)' }} className="text-xs font-medium mb-2">
                  Theme Collections
                </p>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {THEME_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setThemeCategory(cat.id)}
                      style={
                        themeCategory === cat.id
                          ? { backgroundColor: 'var(--vw-accent)', color: 'var(--vw-on-accent)' }
                          : {
                              backgroundColor: 'var(--vw-surface)',
                              color: 'var(--vw-text)',
                              borderColor: 'var(--vw-border)',
                            }
                      }
                      className="px-2.5 py-1 rounded-full text-xs font-medium border cursor-pointer"
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="flex gap-1 mb-3 p-0.5 rounded-full border" style={{ borderColor: 'var(--vw-border)', backgroundColor: 'var(--vw-surface)' }}>
                  {[['all', 'All'], ['light', 'Light'], ['dark', 'Dark']].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setThemeTone(id)}
                      aria-pressed={themeTone === id}
                      style={themeTone === id ? { backgroundColor: 'var(--vw-accent)', color: 'var(--vw-on-accent)' } : { color: 'var(--vw-text)' }}
                      className="flex-1 py-1 rounded-full text-xs font-medium cursor-pointer"
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {filteredPresets.map((preset) => {
                    const selected = theme.presetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={(e) => wipeFrom(e, () => applyPreset(preset))}
                        style={{
                          backgroundColor: preset.bg,
                          backgroundImage: preset.scene ? sceneUrl(preset.scene, false) : preset.bgCss || 'none',
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                          borderColor: selected ? preset.accent : preset.border,
                          color: preset.dark ? '#F8FAFC' : '#2C221E',
                        }}
                        className={`p-2.5 rounded-xl border-2 text-left flex items-center justify-between transition cursor-pointer overflow-hidden ${
                          selected ? 'ring-2 ring-offset-1' : ''
                        }`}
                      >
                        <span
                          style={{ backgroundColor: preset.card }}
                          className="text-xs font-semibold truncate px-2 py-0.5 rounded-md shadow-2xs"
                        >
                          {preset.name}
                        </span>
                        <span className="flex items-center -space-x-1 shrink-0 ml-1">
                          <span style={{ backgroundColor: preset.primary }} className="w-3.5 h-3.5 rounded-full border border-white/60" />
                          <span style={{ backgroundColor: preset.accent }} className="w-3.5 h-3.5 rounded-full border border-white/60" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ borderColor: 'var(--vw-border)' }} className="border-t pt-5">
                <p style={{ color: 'var(--vw-muted)' }} className="text-xs font-medium mb-2.5">
                  Font Style
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {FONT_OPTIONS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTheme((prev) => ({ ...prev, font: f.id }))}
                      style={{
                        fontFamily: f.family,
                        backgroundColor: theme.font === f.id ? 'var(--vw-primary)' : 'var(--vw-surface)',
                        color: theme.font === f.id ? '#FFFFFF' : 'var(--vw-text)',
                        borderColor: 'var(--vw-border)',
                      }}
                      className="px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer"
                    >
                      {f.name}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ borderColor: 'var(--vw-border)' }} className="border-t pt-5">
                <p style={{ color: 'var(--vw-muted)' }} className="text-xs font-medium mb-2.5">
                  Corner Roundness
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {RADIUS_OPTIONS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setTheme((prev) => ({ ...prev, radius: r.id }))}
                      style={{
                        backgroundColor: theme.radius === r.id ? 'var(--vw-primary)' : 'var(--vw-surface)',
                        color: theme.radius === r.id ? '#FFFFFF' : 'var(--vw-text)',
                        borderColor: 'var(--vw-border)',
                      }}
                      className="px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer"
                    >
                      {r.name}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ borderColor: 'var(--vw-border)' }} className="border-t pt-5">
                <p style={{ color: 'var(--vw-muted)' }} className="text-xs font-medium mb-2.5">
                  Custom Color Picker
                </p>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {[
                    { key: 'primary', label: 'Header / Primary' },
                    { key: 'accent', label: 'Buttons / Accent' },
                    { key: 'bg', label: 'Page Background' },
                    { key: 'card', label: 'Gift Card' },
                  ].map((item) => (
                    <ColorField
                      key={item.key}
                      label={item.label}
                      value={theme[item.key]}
                      onChange={(v) =>
                        setTheme((prev) => ({
                          ...prev,
                          presetId: 'custom',
                          bgCss: item.key === 'bg' ? '' : prev.bgCss,
                          scene: item.key === 'bg' ? '' : prev.scene,
                          [item.key]: v,
                        }))
                      }
                    />
                  ))}
                </div>
              </div>

              <div style={{ borderColor: 'var(--vw-border)' }} className="border-t pt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <p style={{ color: 'var(--vw-muted)' }} className="text-xs font-medium">
                    Custom Wallpaper Photo
                  </p>
                  {theme.bgImage && (
                    <button
                      type="button"
                      onClick={() => setTheme((prev) => ({ ...prev, bgImage: '' }))}
                      className="text-xs text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>

                <label
                  style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)' }}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-dashed text-xs font-medium cursor-pointer hover:opacity-90"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>{theme.bgImage ? 'Change Wallpaper Photo' : 'Upload Wallpaper Photo'}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>

                {wallpaperError && (
                  <p className="text-xs text-rose-600">{wallpaperError}</p>
                )}

                {theme.bgImage && (
                  <div className="space-y-3 pt-1">
                    <DraggableSlider
                      label="Backdrop Dim"
                      value={theme.bgDim}
                      min={0}
                      max={80}
                      unit="%"
                      onChange={(val) => setTheme((prev) => ({ ...prev, bgDim: val }))}
                    />
                    <DraggableSlider
                      label="Backdrop Blur"
                      value={theme.bgBlur}
                      min={0}
                      max={20}
                      unit="px"
                      onChange={(val) => setTheme((prev) => ({ ...prev, bgBlur: val }))}
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowThemeDrawer(false)}
                style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF', borderRadius: 'var(--vw-r-btn)' }}
                className="w-full min-h-12 text-sm font-semibold cursor-pointer"
              >
                Done
              </button>
              <div style={{ height: 'env(safe-area-inset-bottom)' }} />
            </div>
          </div>
        </div>
      )}

      {showBoardModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div
            style={{
              backgroundColor: 'var(--vw-card)',
              borderColor: 'var(--vw-border)',
              color: 'var(--vw-text)',
              borderRadius: 'var(--vw-r-card)',
            }}
            className="w-full max-w-md border shadow-xl overflow-hidden"
          >
            <div style={{ backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' }} className="px-5 py-4 flex items-center justify-between">
              <h3 className="font-semibold text-base">Your Named Boards</h3>
              <button
                type="button"
                onClick={() => setShowBoardModal(false)}
                className="hit text-xs text-white/80 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <p style={{ color: 'var(--vw-muted)' }} className="text-xs font-medium mb-2">
                  Switch Active Board
                </p>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {boards.map((b) => (
                    <button
                      type="button"
                      key={b.id}
                      onClick={() => {
                        setActiveBoardId(b.id);
                        localStorage.setItem('velvet_active_board_id', b.id);
                        setShowBoardModal(false);
                        requestAnimationFrame(() => scrollToColumn(0));
                      }}
                      style={
                        b.id === currentBoard?.id
                          ? { backgroundColor: 'var(--vw-primary)', color: '#FFFFFF', borderColor: 'var(--vw-primary)' }
                          : { backgroundColor: 'var(--vw-surface)', color: 'var(--vw-text)', borderColor: 'var(--vw-border)' }
                      }
                      className="w-full text-left px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between cursor-pointer"
                    >
                      <span className="font-semibold">{b.name}</span>
                      <span className="opacity-75">{b.code}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ borderColor: 'var(--vw-border)' }} className="border-t pt-4">
                <div
                  style={{ backgroundColor: 'var(--vw-surface)', borderColor: 'var(--vw-border)' }}
                  className="grid grid-cols-2 gap-1 p-1 rounded-xl mb-3 border"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setModalTab('create');
                      setModalError('');
                    }}
                    style={modalTab === 'create' ? { backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' } : {}}
                    className="py-1.5 text-xs font-medium rounded-lg cursor-pointer"
                  >
                    Create New Board
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModalTab('join');
                      setModalError('');
                    }}
                    style={modalTab === 'join' ? { backgroundColor: 'var(--vw-primary)', color: '#FFFFFF' } : {}}
                    className="py-1.5 text-xs font-medium rounded-lg cursor-pointer"
                  >
                    Join Existing Board
                  </button>
                </div>

                <form onSubmit={handleCreateOrJoinBoard} className="space-y-2.5">
                  {modalTab === 'create' && (
                    <input
                      type="text"
                      placeholder="Board Name (e.g., Chloe's Birthday)"
                      value={modalBoardName}
                      onChange={(e) => setModalBoardName(e.target.value)}
                      style={{
                        backgroundColor: 'var(--vw-input)',
                        borderColor: 'var(--vw-border)',
                        color: 'var(--vw-text)',
                      }}
                      className="w-full px-3 py-2 text-base sm:text-xs rounded-xl border"
                    />
                  )}
                  <input
                    type="text"
                    placeholder={modalTab === 'create' ? 'Custom Invite Code (optional)' : 'Enter Board Invite Code...'}
                    value={modalBoardCode}
                    onChange={(e) => setModalBoardCode(e.target.value)}
                    style={{
                      backgroundColor: 'var(--vw-input)',
                      borderColor: 'var(--vw-border)',
                      color: 'var(--vw-text)',
                    }}
                    className="w-full px-3 py-2 text-base sm:text-xs rounded-xl border uppercase"
                  />

                  {modalError && <p className="text-xs text-rose-600">{modalError}</p>}

                  <button
                    type="submit"
                    disabled={modalSubmitting}
                    style={{ backgroundColor: 'var(--vw-accent)', color: 'var(--vw-on-accent)' }}
                    className="w-full min-h-12 rounded-xl disabled:opacity-50 text-sm font-semibold cursor-pointer"
                  >
                    {modalSubmitting
                      ? 'Saving...'
                      : modalTab === 'create'
                      ? 'Create Named Board'
                      : 'Join Board'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}