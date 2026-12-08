import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Badge } from '@/components/core/badge';
import { Button } from '@/components/core/button';
import { FilterPill, FilterPillGroup } from '@/components/core/filter-pill';
import { Icon } from '@/components/core/icon';
import { IconButton } from '@/components/core/icon-button';

describe('Button', () => {
  it('renders a button with its label, type="button" by default', () => {
    render(<Button>Read the blog</Button>);
    const button = screen.getByRole('button', { name: 'Read the blog' });
    expect(button).toHaveAttribute('type', 'button');
  });

  it('renders decorative icons and the arrow without changing the name', () => {
    const { container } = render(
      <Button iconLeft={Search} arrow variant="secondary" size="lg">
        Search
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
    const icons = container.querySelectorAll('svg');
    expect(icons).toHaveLength(2);
    icons.forEach((icon) => expect(icon).toHaveAttribute('aria-hidden', 'true'));
  });

  it('calls onClick, and not when disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Go</Button>);
    await user.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button onClick={onClick} disabled>
        Go
      </Button>,
    );
    await user.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('IconButton', () => {
  it('uses the required label as aria-label and title', () => {
    render(<IconButton icon={Plus} label="Add post" variant="primary" />);
    const button = screen.getByRole('button', { name: 'Add post' });
    expect(button).toHaveAttribute('title', 'Add post');
  });
});

describe('Badge', () => {
  it('renders its text', () => {
    render(<Badge tone="steel">Published</Badge>);
    expect(screen.getByText('Published')).toBeInTheDocument();
  });
});

describe('Icon', () => {
  it('is hidden from assistive technology and sized', () => {
    const { container } = render(<Icon icon={Search} size={24} />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('width', '24');
  });
});

describe('FilterPill', () => {
  it('shows its label and count, with aria-pressed from active', () => {
    render(
      <FilterPillGroup label="Filter by category">
        <FilterPill active count={12}>
          Engineering
        </FilterPill>
        <FilterPill>All</FilterPill>
      </FilterPillGroup>,
    );
    expect(screen.getByRole('group', { name: 'Filter by category' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Engineering/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('12')).toBeInTheDocument();
  });

  it('is reachable with Tab and toggles with Space and Enter', async () => {
    const user = userEvent.setup();

    function Pills() {
      const [active, setActive] = useState('All');
      return (
        <FilterPillGroup label="Filter by category">
          {['All', 'Design'].map((name) => (
            <FilterPill key={name} active={active === name} onClick={() => setActive(name)}>
              {name}
            </FilterPill>
          ))}
        </FilterPillGroup>
      );
    }

    render(<Pills />);
    const all = screen.getByRole('button', { name: 'All' });
    const design = screen.getByRole('button', { name: 'Design' });

    await user.tab();
    expect(all).toHaveFocus();
    await user.tab();
    expect(design).toHaveFocus();

    await user.keyboard(' ');
    expect(design).toHaveAttribute('aria-pressed', 'true');
    expect(all).toHaveAttribute('aria-pressed', 'false');

    await user.tab({ shift: true });
    await user.keyboard('{Enter}');
    expect(all).toHaveAttribute('aria-pressed', 'true');
    expect(design).toHaveAttribute('aria-pressed', 'false');
  });
});
