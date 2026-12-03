import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './button';

describe('Button loading state (spec 020 FR-009)', () => {
  it('disables the button, sets aria-busy, shows a spinner and blocks clicks while loading', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    const { container, rerender } = render(
      <Button loading onClick={onClick}>
        Guardar
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Guardar' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelector('.animate-spin')).not.toBeNull();

    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();

    rerender(
      <Button loading={false} onClick={onClick}>
        Guardar
      </Button>,
    );
    expect(button).toBeEnabled();
    expect(button).not.toHaveAttribute('aria-busy');
    expect(container.querySelector('.animate-spin')).toBeNull();

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
