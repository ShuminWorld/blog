export const postCategories = [
  { id: 'AI', label: 'AI', color: 'blue' },
  { id: 'Computer Architecture', label: 'Computer Architecture', color: 'purple' },
  { id: 'Programming', label: 'Programming', color: 'green' },
  { id: 'Digital Logic', label: 'Digital Logic', color: 'orange' },
  { id: 'Series', label: 'Series', color: 'rose' },
  { id: 'IT News', label: 'IT News', color: 'amber' },
] as const;

export const categoriesWithSubcategories = new Set<string>(['Programming', 'Series']);

export const categoryColorMap = {
  blue: {
    badge: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
    dot: 'bg-blue-500',
  },
  purple: {
    badge: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
    dot: 'bg-purple-500',
  },
  green: {
    badge: 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300',
    dot: 'bg-green-500',
  },
  orange: {
    badge: 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
    dot: 'bg-orange-500',
  },
  rose: {
    badge: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
    dot: 'bg-rose-500',
  },
  amber: {
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
} as const;
