// Stored icon names (Skill, Service, ProfileFact) → Lucide components. Only these icons are bundled;
// an unknown name shows the fallback. The future admin icon picker offers ICON_NAMES.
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

const REGISTRY = {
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
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof REGISTRY;

/** The names a stored icon may use. */
export const ICON_NAMES = Object.keys(REGISTRY) as IconName[];

/** Shown for a stored name that isn't in the registry. */
export const FALLBACK_ICON: LucideIcon = Sparkles;

export function iconFor(name: string): LucideIcon {
  return Object.hasOwn(REGISTRY, name) ? REGISTRY[name as IconName] : FALLBACK_ICON;
}
