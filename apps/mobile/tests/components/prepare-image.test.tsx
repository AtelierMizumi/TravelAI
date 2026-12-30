import { beforeEach, expect, jest, test } from '@jest/globals';
import { measureImage, prepareImage } from '../../src/services/prepareImage';

const mockCalls: unknown[] = [];
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: (uri: string) => {
      mockCalls.push(['open', uri]);
      return {
        crop: (rect: unknown) => mockCalls.push(['crop', rect]),
        resize: (size: unknown) => mockCalls.push(['resize', size]),
        renderAsync: async () => ({ width: 3000, height: 4000, saveAsync: async () => ({ uri: 'file://ready.jpg' }) }),
      };
    },
  },
}));

beforeEach(() => { mockCalls.length = 0; });

test('native crops the original first, then shrinks by the cropped size', async () => {
  const crop = { x: 10, y: 20, width: 1000, height: 2000 };
  await expect(prepareImage({ uri: 'file://a.heic', width: 4000, height: 3000 }, crop)).resolves.toBe('file://ready.jpg');
  expect(mockCalls).toEqual([
    ['open', 'file://a.heic'],
    ['crop', { originX: 10, originY: 20, width: 1000, height: 2000 }],
    ['resize', { height: 1600 }],
  ]);
});

test('native keeps a small crop at full resolution', async () => {
  await prepareImage({ uri: 'file://a.jpg', width: 4000, height: 3000 }, { x: 0, y: 0, width: 900, height: 600 });
  expect(mockCalls.some((call) => (call as string[])[0] === 'resize')).toBe(false);
});

test('native measures the rotated bitmap, not the size reported by the picker', async () => {
  await expect(measureImage('file://rotated.jpg')).resolves.toEqual({ width: 3000, height: 4000 });
});
