import { act, renderHook } from '@testing-library/react';
import { vi } from 'vitest';
import { useLocalStorage } from './useLocalStorage';

const key = 'test-count';

const isNumber = (value: unknown): value is number => typeof value === 'number';

function setup() {
  const { result } = renderHook(() => useLocalStorage<number>(key, 0, isNumber), {
    reactStrictMode: true,
  });
  return result;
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
    expect(localStorage.getItem(key)).toBe('{');
  });
});

describe('useLocalStorage writes', () => {
  it('writes only the final value of a batch in Strict Mode', () => {
    const write = vi.spyOn(Storage.prototype, 'setItem');
    const result = setup();

    expect(write).not.toHaveBeenCalled();

    act(() => {
      result.current[1]((prev) => prev + 1);
      result.current[1]((prev) => prev + 1);
    });

    expect(result.current[0]).toBe(2);
    expect(write).toHaveBeenCalledExactlyOnceWith(key, '2');
  });

  it('persists direct and functional updates', () => {
    const result = setup();

    act(() => result.current[1](5));

    expect(localStorage.getItem(key)).toBe('5');

    act(() => result.current[1]((prev) => prev + 1));

    expect(result.current[0]).toBe(6);
    expect(localStorage.getItem(key)).toBe('6');
  });

  it.each([7, 8])('keeps state on failure and clears the error after saving %i', (next) => {
    const result = setup();

    vi.spyOn(console, 'warn').mockImplementation(() => {});

    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('Storage full');
    });

    act(() => result.current[1](7));

    expect(result.current[0]).toBe(7);
    expect(result.current[2]).toBe(true);
    expect(localStorage.getItem(key)).toBeNull();

    act(() => result.current[1](next));

    expect(result.current[2]).toBe(false);
    expect(localStorage.getItem(key)).toBe(String(next));
  });
});
