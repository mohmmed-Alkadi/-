import type { CategoryId, Difficulty } from '@/types';

export interface CategoryInfo {
  id: CategoryId;
  label: string;
  short: string;
  emoji: string;
  /** Tailwind classes for soft tinted surfaces. */
  tint: string;
}

export const CATEGORIES: CategoryInfo[] = [
  { id: 'main', label: 'أطباق رئيسية', short: 'رئيسية', emoji: '🍛', tint: 'bg-[#F6E4D4] text-[#7A4A2B]' },
  { id: 'traditional', label: 'أكلات شعبية', short: 'شعبية', emoji: '🫓', tint: 'bg-[#EFE3CF] text-[#6B5433]' },
  { id: 'desserts', label: 'حلويات', short: 'حلويات', emoji: '🍰', tint: 'bg-[#F7DDD9] text-[#8A4640]' },
  { id: 'breakfast', label: 'فطور', short: 'فطور', emoji: '🍳', tint: 'bg-[#F8EACB] text-[#7C5C1E]' },
  { id: 'appetizers', label: 'مقبلات', short: 'مقبلات', emoji: '🥗', tint: 'bg-[#E3EBD8] text-[#52643F]' },
  { id: 'bakery', label: 'مخبوزات', short: 'مخبوزات', emoji: '🥖', tint: 'bg-[#F1E0C8] text-[#76532B]' },
  { id: 'drinks', label: 'مشروبات', short: 'مشروبات', emoji: '☕', tint: 'bg-[#EADFD3] text-[#6B4C38]' },
  { id: 'sauces', label: 'صوصات', short: 'صوصات', emoji: '🥣', tint: 'bg-[#EEE5CF] text-[#6A5B31]' },
  { id: 'quick', label: 'أكلات سريعة', short: 'سريعة', emoji: '⚡', tint: 'bg-[#DCEDE4] text-[#3F6352]' },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<
  CategoryId,
  CategoryInfo
>;

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'سهل',
  medium: 'متوسط',
  hard: 'متقدم',
};

export const DIFFICULTY_STYLES: Record<Difficulty, string> = {
  easy: 'bg-[#E5EEDC] text-[#48603A] dark:bg-[#2F3B29] dark:text-[#C4D9B4]',
  medium: 'bg-[#F7E7CC] text-[#7A5A24] dark:bg-[#3B3221] dark:text-[#E7C98C]',
  hard: 'bg-[#F5DBD6] text-[#864036] dark:bg-[#3D2825] dark:text-[#EEB8AD]',
};

export const TIME_FILTERS = [
  { value: 0, label: 'أي وقت' },
  { value: 20, label: '٢٠ دقيقة أو أقل' },
  { value: 30, label: '٣٠ دقيقة أو أقل' },
  { value: 45, label: '٤٥ دقيقة أو أقل' },
  { value: 60, label: 'ساعة أو أقل' },
  { value: 120, label: 'ساعتان أو أقل' },
];

export const CUISINES = ['يمني', 'سعودي', 'خليجي', 'شامي', 'مصري', 'إيطالي', 'أمريكي', 'عالمي'];

export const OCCASIONS = ['رمضان', 'العيد', 'عزيمة', 'فطور', 'قهوة', 'حلى ضيوف', 'كل يوم'];

export const DIETARY_TAGS = ['نباتي', 'بدون لحوم', 'بدون غلوتين (تحقق من المكوّنات)', 'قليل السكر'];
