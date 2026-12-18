import { Mail } from 'lucide-react';

import { Button } from '@/components/core/button';
import { BentoCard } from '@/components/content/bento-card';
import { safeExternalUrl } from '@/lib/links';

export interface ContactCardProps {
  email: string;
}

/** The dark "Let's work together" tile. Its text is provisional. */
export function ContactCard({ email }: ContactCardProps) {
  const href = email ? safeExternalUrl(`mailto:${email}`) : null;
  return (
    <BentoCard title="Let's work together" tone="ink">
      <p className="text-[15px] leading-[1.6] text-white/82">
        Have a project in mind, or just want to say hello? My inbox is open.
      </p>
      {href ? (
        <div>
          <Button href={href} surface="dark" iconLeft={Mail}>
            {email}
          </Button>
        </div>
      ) : null}
    </BentoCard>
  );
}
