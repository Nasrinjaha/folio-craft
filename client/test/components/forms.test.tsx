import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Mail } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import { Input } from '@/components/forms/input';
import { NewsletterForm } from '@/components/forms/newsletter-form';

describe('Input', () => {
  it('labels the field and links the hint', () => {
    render(<Input label="Email" icon={Mail} hint="We never share it." />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAccessibleDescription('We never share it.');
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('marks an error as invalid and describes the field with it', () => {
    render(
      <Input label="Slug" error="Use lowercase letters" hint="Ignored when there's an error" />,
    );
    const input = screen.getByLabelText('Slug');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Use lowercase letters');
  });

  it('renders a textarea when multiline', () => {
    render(<Input label="Message" multiline rows={6} />);
    const textarea = screen.getByLabelText('Message');
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea).toHaveAttribute('rows', '6');
  });
});

describe('NewsletterForm', () => {
  it('blocks an invalid email with a message, without calling onSubmit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<NewsletterForm label="Get new posts" source="BLOG" onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Get new posts'), 'hello@');
    await user.click(screen.getByRole('button', { name: 'Subscribe' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email address');
    expect(screen.getByLabelText('Get new posts')).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows loading, then success, and resets when the email is edited', async () => {
    const user = userEvent.setup();
    let resolve: () => void = () => {};
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((r) => {
          resolve = r;
        }),
    );
    render(<NewsletterForm source="POST" onSubmit={onSubmit} />);

    const input = screen.getByLabelText('Email address');
    await user.type(input, '  reader@example.com ');
    await user.click(screen.getByRole('button', { name: 'Subscribe' }));

    expect(onSubmit).toHaveBeenCalledWith({ email: 'reader@example.com', source: 'POST' });
    const loading = screen.getByRole('button', { name: 'Subscribing…' });
    expect(loading).toHaveAttribute('aria-disabled', 'true');

    resolve();
    expect(await screen.findByRole('button', { name: 'Subscribed' })).toBeInTheDocument();
    expect(screen.getByText('Subscribed. Thanks for signing up.')).toBeInTheDocument();

    await user.type(input, 'x');
    expect(screen.getByRole('button', { name: 'Subscribe' })).toBeInTheDocument();
  });

  it('shows the error message when onSubmit rejects', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(new Error('Too many requests, try again later'));
    render(<NewsletterForm source="ABOUT" onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Email address'), 'reader@example.com');
    await user.click(screen.getByRole('button', { name: 'Subscribe' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many requests, try again later',
    );
    expect(screen.getByRole('button', { name: 'Subscribe' })).toBeInTheDocument();
  });
});
