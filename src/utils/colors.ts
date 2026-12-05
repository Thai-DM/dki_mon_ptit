export interface CourseColorTheme {
  bg: string;
  border: string;
  text: string;
  badge: string;
  accent: string;
  dot: string;
}

const PALETTE: CourseColorTheme[] = [
  {
    bg: 'bg-sky-50/95',
    border: 'border-sky-300',
    text: 'text-sky-950',
    badge: 'bg-sky-100 text-sky-800 border-sky-200',
    accent: 'border-l-sky-500',
    dot: 'bg-sky-500',
  },
  {
    bg: 'bg-emerald-50/95',
    border: 'border-emerald-300',
    text: 'text-emerald-950',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    accent: 'border-l-emerald-500',
    dot: 'bg-emerald-500',
  },
  {
    bg: 'bg-violet-50/95',
    border: 'border-violet-300',
    text: 'text-violet-950',
    badge: 'bg-violet-100 text-violet-800 border-violet-200',
    accent: 'border-l-violet-500',
    dot: 'bg-violet-500',
  },
  {
    bg: 'bg-amber-50/95',
    border: 'border-amber-300',
    text: 'text-amber-950',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    accent: 'border-l-amber-500',
    dot: 'bg-amber-500',
  },
  {
    bg: 'bg-rose-50/95',
    border: 'border-rose-300',
    text: 'text-rose-950',
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
    accent: 'border-l-rose-500',
    dot: 'bg-rose-500',
  },
  {
    bg: 'bg-indigo-50/95',
    border: 'border-indigo-300',
    text: 'text-indigo-950',
    badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    accent: 'border-l-indigo-500',
    dot: 'bg-indigo-500',
  },
  {
    bg: 'bg-teal-50/95',
    border: 'border-teal-300',
    text: 'text-teal-950',
    badge: 'bg-teal-100 text-teal-800 border-teal-200',
    accent: 'border-l-teal-500',
    dot: 'bg-teal-500',
  },
  {
    bg: 'bg-orange-50/95',
    border: 'border-orange-300',
    text: 'text-orange-950',
    badge: 'bg-orange-100 text-orange-800 border-orange-200',
    accent: 'border-l-orange-500',
    dot: 'bg-orange-500',
  },
  {
    bg: 'bg-cyan-50/95',
    border: 'border-cyan-300',
    text: 'text-cyan-950',
    badge: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    accent: 'border-l-cyan-500',
    dot: 'bg-cyan-500',
  },
  {
    bg: 'bg-fuchsia-50/95',
    border: 'border-fuchsia-300',
    text: 'text-fuchsia-950',
    badge: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200',
    accent: 'border-l-fuchsia-500',
    dot: 'bg-fuchsia-500',
  },
];

export function getCourseColor(
  courseCode: string,
  allCourseCodes: string[]
): CourseColorTheme {
  const idx = allCourseCodes.indexOf(courseCode);
  if (idx >= 0) {
    return PALETTE[idx % PALETTE.length];
  }
  let hash = 0;
  for (let i = 0; i < courseCode.length; i++) {
    hash = (hash * 31 + courseCode.charCodeAt(i)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
}

