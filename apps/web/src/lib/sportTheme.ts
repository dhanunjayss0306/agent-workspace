import type { Sport } from './types';

export interface SportPalette {
  name: string;
  headerBg: string;
  accentBg: string;
  accentHover: string;
  accentText: string;
  softBg: string;
  softBorder: string;
  badgeBg: string;
  badgeText: string;
  tabBorder: string;
  ring: string;
}

export const SPORT_PALETTES: Record<Sport, SportPalette> = {
  cricket: {
    name: 'Emerald Turf',
    headerBg: 'bg-[#064E3B]',
    accentBg: 'bg-[#059669]',
    accentHover: 'hover:bg-[#047857]',
    accentText: 'text-[#059669]',
    softBg: 'bg-emerald-50',
    softBorder: 'border-emerald-200',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-800',
    tabBorder: 'border-[#10B981]',
    ring: 'border-emerald-500',
  },
  badminton: {
    name: 'Court Blue',
    headerBg: 'bg-[#0C4A6E]',
    accentBg: 'bg-[#0071E3]',
    accentHover: 'hover:bg-[#005BB5]',
    accentText: 'text-[#0071E3]',
    softBg: 'bg-sky-50',
    softBorder: 'border-sky-200',
    badgeBg: 'bg-sky-100',
    badgeText: 'text-sky-800',
    tabBorder: 'border-[#0071E3]',
    ring: 'border-[#0071E3]',
  },
  football: {
    name: 'Stadium Amber',
    headerBg: 'bg-[#7C2D12]',
    accentBg: 'bg-[#EA580C]',
    accentHover: 'hover:bg-[#C2410C]',
    accentText: 'text-[#EA580C]',
    softBg: 'bg-amber-50',
    softBorder: 'border-amber-200',
    badgeBg: 'bg-orange-100',
    badgeText: 'text-orange-800',
    tabBorder: 'border-[#EA580C]',
    ring: 'border-[#EA580C]',
  },
};
