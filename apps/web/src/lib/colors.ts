/** Guruh va tarif uchun tanlanadigan ranglar */
export const SWATCHES = ['#ff5b1f', '#ef4444', '#f59e0b', '#84cc16', '#10b981', '#06b6d4', '#0ea5e9', '#6366f1', '#8b5cf6', '#d946ef', '#ec4899', '#64748b'];

/** Diagrammalar uchun toifaviy palitra */
export const CHART_COLORS = ['#ff5b1f', '#6366f1', '#10b981', '#f59e0b', '#0ea5e9', '#d946ef', '#84cc16', '#64748b'];

export const STATUS_COLORS = {
  active: '#10b981',
  upcoming: '#0ea5e9',
  expired: '#f43f5e',
  none: '#94a3b8',
  present: '#10b981',
  late: '#f59e0b',
  absent: '#f43f5e',
  paid: '#10b981',
  pending: '#f59e0b',
} as const;

const AVATAR_GRADIENTS: [string, string][] = [
  ['#ff7a2f', '#ff2e63'],
  ['#6366f1', '#8b5cf6'],
  ['#10b981', '#06b6d4'],
  ['#f59e0b', '#ef4444'],
  ['#0ea5e9', '#6366f1'],
  ['#d946ef', '#ec4899'],
  ['#84cc16', '#10b981'],
];

export function avatarGradient(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const [a, b] = AVATAR_GRADIENTS[h % AVATAR_GRADIENTS.length]!;
  return `linear-gradient(135deg, ${a}, ${b})`;
}

/** #rrggbb → rgba(…, a) */
export function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
