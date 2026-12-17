import { afterEach, describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { ThemeModeProvider } from '../../src/context/theme';

// On native the global `window` has no addEventListener. The provider's web-only
// listeners must be skipped, not called, or the first render crashes the app.
describe('ThemeModeProvider on native', () => {
  const originalWindow = (globalThis as { window?: unknown }).window;

  afterEach(() => {
    (globalThis as { window?: unknown }).window = originalWindow;
  });

  it('mounts without calling window listener APIs that native does not provide', () => {
    (globalThis as { window?: unknown }).window = {};
    expect(() =>
      render(
        <ThemeModeProvider>
          <Text>ok</Text>
        </ThemeModeProvider>,
      ),
    ).not.toThrow();
  });
});
