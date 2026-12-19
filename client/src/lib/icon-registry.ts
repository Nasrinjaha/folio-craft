// Stored icon names (Skill, Service, ProfileFact) → Lucide components. Only these icons are bundled;
// an unknown name shows the fallback. The names live in @my-portfolio/shared (ICON_NAMES), so the
// API accepts only these; the admin icon picker offers the same list.
import {
  Atom,
  BookOpen,
  Brain,
  Briefcase,
  Calendar,
  Camera,
  Cloud,
  Code,
  Coffee,
  Compass,
  Cpu,
  Database,
  GitBranch,
  Globe,
  GraduationCap,
  Heart,
  Layers,
  Layout,
  Lightbulb,
  MapPin,
  Megaphone,
  MessageSquare,
  Palette,
  PenTool,
  Plane,
  Rocket,
  Search,
  Server,
  Shield,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import type { IconName } from '@my-portfolio/shared';

// Re-exported for existing callers; the list itself lives in @my-portfolio/shared.
export { ICON_NAMES } from '@my-portfolio/shared';
export type { IconName } from '@my-portfolio/shared';

const REGISTRY: Record<IconName, LucideIcon> = {
  atom: Atom,
  'book-open': BookOpen,
  brain: Brain,
  briefcase: Briefcase,
  calendar: Calendar,
  camera: Camera,
  cloud: Cloud,
  code: Code,
  coffee: Coffee,
  compass: Compass,
  cpu: Cpu,
  database: Database,
  'git-branch': GitBranch,
  globe: Globe,
  'graduation-cap': GraduationCap,
  heart: Heart,
  layers: Layers,
  layout: Layout,
  lightbulb: Lightbulb,
  'map-pin': MapPin,
  megaphone: Megaphone,
  'message-square': MessageSquare,
  palette: Palette,
  'pen-tool': PenTool,
  plane: Plane,
  rocket: Rocket,
  search: Search,
  server: Server,
  shield: Shield,
  'shopping-cart': ShoppingCart,
  smartphone: Smartphone,
  sparkles: Sparkles,
  terminal: Terminal,
  wrench: Wrench,
};

/** Shown for a stored name that isn't in the registry. */
export const FALLBACK_ICON: LucideIcon = Sparkles;

export function iconFor(name: string): LucideIcon {
  return Object.hasOwn(REGISTRY, name) ? REGISTRY[name as IconName] : FALLBACK_ICON;
}
