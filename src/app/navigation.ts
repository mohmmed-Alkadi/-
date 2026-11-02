import {
  BookOpen,
  CalendarDays,
  Calculator,
  Heart,
  Home,
  LifeBuoy,
  NotebookPen,
  Refrigerator,
  Search,
  Settings,
  ShoppingBasket,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  description?: string;
  icon: LucideIcon;
  end?: boolean;
}

export const PRIMARY_NAV: NavItem[] = [
  { to: '/', label: 'الرئيسية', icon: Home, end: true },
  { to: '/recipes', label: 'الوصفات', icon: UtensilsCrossed },
  { to: '/kitchen-sos', label: 'فزعة المطبخ', icon: LifeBuoy },
  { to: '/shopping', label: 'قائمة التسوق', icon: ShoppingBasket },
  { to: '/planner', label: 'خطة الأسبوع', icon: CalendarDays },
];

export const MORE_NAV: NavItem[] = [
  { to: '/pantry', label: 'مطبخي', description: 'وش عندك في البيت؟', icon: Refrigerator },
  { to: '/calculator', label: 'الحاسبة', description: 'وحدات وبدائل ومقاييس', icon: Calculator },
  { to: '/journal', label: 'دفتر الطبخ', description: 'تجارب العائلة وملاحظاتها', icon: NotebookPen },
  { to: '/planner', label: 'خطة الأسبوع', description: 'رتّب فطور وغداء وعشاء', icon: CalendarDays },
  { to: '/cookbook', label: 'كتاب العائلة', description: 'اجمع وصفاتك واطبعها', icon: BookOpen },
  { to: '/favorites', label: 'المفضلة', description: 'وصفاتك اللي تحبها', icon: Heart },
  { to: '/search', label: 'البحث الشامل', description: 'وصفات، حلول، وبدائل', icon: Search },
  { to: '/settings', label: 'الإعدادات', description: 'المظهر والنسخ الاحتياطي', icon: Settings },
];

export const SAMPLE_IMAGES = [
  '/images/rice.jpg',
  '/images/chicken.jpg',
  '/images/grill.jpg',
  '/images/curry.jpg',
  '/images/pasta.jpg',
  '/images/soup.jpg',
  '/images/salad-bowl.jpg',
  '/images/green-salad.jpg',
  '/images/hummus.jpg',
  '/images/breakfast.jpg',
  '/images/pancakes.jpg',
  '/images/bread.jpg',
  '/images/pizza.jpg',
  '/images/fish.jpg',
  '/images/veggies.jpg',
  '/images/chocolate-cake.jpg',
  '/images/cheesecake.jpg',
  '/images/cupcake.jpg',
  '/images/cookies.jpg',
  '/images/brownies.jpg',
  '/images/dessert.jpg',
  '/images/coffee.jpg',
  '/images/tea.jpg',
  '/images/smoothie.jpg',
  '/images/kitchen.jpg',
];
