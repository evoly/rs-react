import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import ErrorBoundary from './ErrorBoundary';

const error = new Error('Test render failure');

function BrokenChild(): never {
  throw error;
}

describe('ErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders children when there is no error', () => {
    render(
      <ErrorBoundary>
        <p>Weather dashboard</p>
      </ErrorBoundary>,
    );

    expect(screen.getByText('Weather dashboard')).toBeVisible();
  });

  it('shows the default fallback and logs the caught error', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <ErrorBoundary>
        <BrokenChild />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('heading', { name: 'Что-то пошло не так.' })).toBeVisible();

    expect(log).toHaveBeenCalledWith(
      'ErrorBoundary caught an error:',
      error,
      expect.objectContaining({
        componentStack: expect.stringContaining('BrokenChild'),
      }),
    );
  });

  it('uses the custom fallback when provided', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <ErrorBoundary fallback={<p role="alert">Weather unavailable</p>}>
        <BrokenChild />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Weather unavailable');

    expect(screen.queryByText('Что-то пошло не так.')).not.toBeInTheDocument();
  });
});
