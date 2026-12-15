import { act, renderHook } from '@testing-library/react';
import { vi } from 'vitest';
import { useLocalStorage } from './useLocalStorage';

const key = 'test-count';

const isNumber = (value: unknown): value is number => typeof value === 'number';

function setup() {
  return renderHook(() => useLocalStorage<number>(key, 0, isNumber)).result;
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.removeItem(key);
});

describe('useLocalStorage reads', () => {
  it('uses the initial value for a missing key', () => {
    expect(setup().current[0]).toBe(0);
  });

  it('reads a saved value', () => {
    localStorage.setItem(key, '42');

    expect(setup().current[0]).toBe(42);
  });

  it('rejects valid JSON of the wrong type', () => {
    localStorage.setItem(key, JSON.stringify('42'));

    expect(setup().current[0]).toBe(0);
  });

  it('falls back to the initial value for malformed JSON', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    localStorage.setItem(key, '{');

    expect(setup().current[0]).toBe(0);
  });
});

describe('useLocalStorage writes', () => {
  it('persists direct and functional updates', () => {
    const result = setup();

    act(() => result.current[1](5));

    expect(localStorage.getItem(key)).toBe('5');

    act(() => result.current[1]((prev) => prev + 1));

    expect(result.current[0]).toBe(6);
    expect(localStorage.getItem(key)).toBe('6');
  });

  it('keeps state after a failed write and clears the error on success', () => {
    const result = setup();

    vi.spyOn(console, 'warn').mockImplementation(() => {});

    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('Storage full');
    });

    act(() => result.current[1](7));

    expect(result.current[0]).toBe(7);
    expect(result.current[2]).toBe(true);
    expect(localStorage.getItem(key)).toBeNull();

    act(() => result.current[1](8));

    expect(result.current[2]).toBe(false);
    expect(localStorage.getItem(key)).toBe('8');
  });
});
