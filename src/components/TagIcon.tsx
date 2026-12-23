import {
  BookOpen,
  Briefcase,
  Cloud,
  CloudRain,
  Coffee,
  Dumbbell,
  Feather,
  Film,
  Footprints,
  GraduationCap,
  Heart,
  Home,
  Moon,
  Music,
  Palette,
  Sparkles,
  Sun,
  Tag,
  Users,
  Utensils,
  Wind,
} from 'lucide-react';
import type { LucideProps } from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  Sun,
  Cloud,
  CloudRain,
  Wind,
  Users,
  Home,
  Heart,
  Coffee,
  Dumbbell,
  Footprints,
  BookOpen,
  Sparkles,
  Moon,
  Briefcase,
  GraduationCap,
  Utensils,
  Music,
  Film,
  Feather,
  Palette,
  Tag,
};

interface TagIconProps extends LucideProps {
  name: string;
}

export function TagIcon({ name, className = 'h-4 w-4', ...rest }: TagIconProps) {
  const Icon = ICON_MAP[name] ?? Tag;
  return <Icon className={className} aria-hidden="true" {...rest} />;
}
