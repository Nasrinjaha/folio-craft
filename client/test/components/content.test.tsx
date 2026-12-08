import { render, screen } from '@testing-library/react';
import { Layers, Code2 } from 'lucide-react';
import { describe, expect, it } from 'vitest';

import { BentoCard } from '@/components/content/bento-card';
import { SectionTitle } from '@/components/content/section-title';
import { SkillTile } from '@/components/content/skill-tile';
import { TimelineItem } from '@/components/content/timeline-item';

describe('SectionTitle', () => {
  it('renders the heading with its accent phrase, eyebrow and description', () => {
    render(
      <SectionTitle
        eyebrow="Writing"
        before="Notes from"
        accent="the workshop"
        after="today"
        description="Short essays."
      />,
    );
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'Notes from the workshop today',
    );
    expect(screen.getByText('the workshop')).toHaveClass('accent-band');
    expect(screen.getByText('Writing')).toBeInTheDocument();
    expect(screen.getByText('Short essays.')).toBeInTheDocument();
  });

  it('uses the requested heading level, and no band when inverse', () => {
    render(<SectionTitle as="h1" size="hero" accent="Hello" inverse />);
    const accent = screen.getByText('Hello');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Hello');
    expect(accent).not.toHaveClass('accent-band');
  });
});

describe('BentoCard', () => {
  it('is a section named by its title, with its content', () => {
    render(
      <BentoCard title="Projects" tone="ink" icon={Layers}>
        <p>Three things I built.</p>
      </BentoCard>,
    );
    expect(screen.getByRole('region', { name: 'Projects' })).toBeInTheDocument();
    expect(screen.getByText('Three things I built.')).toBeInTheDocument();
  });

  it('shows the action instead of the icon chip', () => {
    const { container } = render(
      <BentoCard title="Projects" icon={Layers} action={<a href="/projects">See all</a>} />,
    );
    expect(screen.getByRole('link', { name: 'See all' })).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeNull();
  });
});

describe('SkillTile', () => {
  it('renders its label', () => {
    render(<SkillTile icon={Code2} label="TypeScript" tone="white" />);
    expect(screen.getByText('TypeScript')).toBeInTheDocument();
  });
});

describe('TimelineItem', () => {
  it('renders role, org, dates and description, and says when it is current', () => {
    render(
      <ol>
        <TimelineItem
          role="Senior Engineer"
          org="Acme"
          dates="2023 — Present"
          description="Leads the web team."
          current
        />
        <TimelineItem role="Intern" org="Initech" dates="2019" last />
      </ol>,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(
      screen.getByRole('heading', { name: 'Senior Engineer (current role)' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Intern' })).toBeInTheDocument();
    expect(screen.getByText('Acme')).toBeInTheDocument();
    expect(screen.getByText('2023 — Present')).toBeInTheDocument();
    expect(screen.getByText('Leads the web team.')).toBeInTheDocument();
  });
});
