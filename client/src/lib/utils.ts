// `cn` merges class names. It is configured with the design's custom theme keys (docs/ui.md#tailwind-v4-theme)
// so that, for example, `text-h1` is read as a font size (not a colour) and doesn't drop `text-white`.
import { createCn } from 'cn/config';

export const cn = createCn({
  extend: {
    classGroups: {
      'font-size': [{ text: ['hero', 'display', 'h1', 'h2', 'h3', 'h4', 'body-lg', 'body'] }],
      shadow: [{ shadow: ['primary', 'focus'] }],
      duration: [{ duration: ['fast', 'base', 'slow'] }],
    },
  },
});
