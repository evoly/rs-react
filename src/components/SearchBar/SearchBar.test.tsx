import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { SearchBar } from './SearchBar';

function setup() {
  const user = userEvent.setup();

  const props = {
    onSearch: vi.fn(),
    onUnitChange: vi.fn(),
    unit: 'celsius' as const,
    loading: false,
  };

  const { rerender } = render(<SearchBar {...props} />);

  const input = screen.getByRole('textbox', { name: 'Search city' });
  const button = screen.getByRole('button', { name: 'Search' });

  return { user, props, input, button, rerender };
}

describe('City submission', () => {
  it('disables search for empty or whitespace-only input', async () => {
    const { user, input, button, props } = setup();

    expect(button).toBeDisabled();

    await user.type(input, '   {Enter}');

    expect(button).toBeDisabled();
    expect(props.onSearch).not.toHaveBeenCalled();
  });

  it('trims the city before submitting', async () => {
    const { user, input, button, props } = setup();

    await user.type(input, '  New York  ');
    await user.click(button);

    expect(props.onSearch).toHaveBeenCalledExactlyOnceWith('New York');
  });

  it('submits with Enter', async () => {
    const { user, input, props } = setup();

    await user.type(input, 'London{Enter}');

    expect(props.onSearch).toHaveBeenCalledExactlyOnceWith('London');
  });
});

describe('Search controls', () => {
  it('disables a valid search while loading', async () => {
    const { user, input, button, props, rerender } = setup();

    await user.type(input, 'Paris');

    expect(button).toBeEnabled();

    rerender(<SearchBar {...props} loading />);

    expect(input).toBeDisabled();
    expect(button).toBeDisabled();
  });

  it('changes units without submitting the city', async () => {
    const { user, input, props, rerender } = setup();

    await user.type(input, 'Rome');

    const celsius = screen.getByRole('button', {
      name: '°C',
      pressed: true,
    });

    const fahrenheit = screen.getByRole('button', {
      name: '°F',
      pressed: false,
    });

    await user.click(fahrenheit);

    expect(props.onUnitChange).toHaveBeenCalledWith('fahrenheit');

    rerender(<SearchBar {...props} unit="fahrenheit" />);

    expect(fahrenheit).toHaveAttribute('aria-pressed', 'true');
    expect(celsius).toHaveAttribute('aria-pressed', 'false');

    await user.click(celsius);

    expect(props.onUnitChange).toHaveBeenLastCalledWith('celsius');
    expect(props.onSearch).not.toHaveBeenCalled();
  });
});
