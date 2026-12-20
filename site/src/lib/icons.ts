// One lucide icon per AI tool, for the kit link cards.
import {
  ImageIcon,
  LanguagesIcon,
  LightbulbIcon,
  ListIcon,
  PenLineIcon,
  RefreshCwIcon,
  SparklesIcon,
  SpellCheckIcon,
} from 'lucide-react';
import { TOOLS } from './tools';

const ICONS = {
  rewrite: RefreshCwIcon,
  summarize: ListIcon,
  grammar: SpellCheckIcon,
  'alt-text': ImageIcon,
  'image-generate': SparklesIcon,
  'writing-assistant': PenLineIcon,
  'headline-ideas': LightbulbIcon,
  translate: LanguagesIcon,
} as const;

/** Kit LinkCard items for the AI tools, optionally without one slug (the current page). */
export function toolCards(exclude?: string) {
  return TOOLS.filter((t) => t.slug !== exclude).map((t) => ({
    title: t.name,
    href: `/tools/ai/${t.slug}/`,
    description: t.tagline,
    icon: ICONS[t.slug as keyof typeof ICONS],
    badge: t.group,
    arrow: true,
  }));
}
