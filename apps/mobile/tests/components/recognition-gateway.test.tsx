import { afterEach, expect, jest, test } from "@jest/globals";
import { recognizeImage } from '../../src/services/recognition';
import { setSessionToken } from '../../src/services/api';

jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: {} } }));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'synthetic-operation-key' }));
jest.mock('../../src/services/recognitionForm', () => ({ appendImagePart: async (form: FormData) => { form.append('file', 'synthetic-image'); } }));

const originalBackend = process.env.EXPO_PUBLIC_API_URL;
const originalAi = process.env.EXPO_PUBLIC_AI_API_URL;
afterEach(() => { jest.restoreAllMocks(); setSessionToken(null);
  process.env.EXPO_PUBLIC_API_URL = originalBackend; process.env.EXPO_PUBLIC_AI_API_URL = originalAi;
});

test('recognition sends session and idempotency to backend gateway, never the public AI URL', async () => {
  process.env.EXPO_PUBLIC_API_URL = 'https://travelai.test/api';
  process.env.EXPO_PUBLIC_AI_API_URL = 'https://unsafe-direct-ai.test';
  setSessionToken('synthetic-session');
  const fetcher = jest.spyOn(globalThis, "fetch").mockResolvedValue({ ok: true, json: async () => ({ success: false, description: 'unknown' }) } as Response);
  await recognizeImage('file://synthetic.jpg', new AbortController().signal);
  expect(fetcher).toHaveBeenCalledTimes(1);
  const [url, options] = fetcher.mock.calls[0];
  expect(url).toBe('https://travelai.test/api/vision/recognize');
  expect(options?.headers).toMatchObject({ Authorization: 'Bearer synthetic-session', 'Idempotency-Key': expect.any(String) });
});

test('anonymous recognition asks for sign-in without dispatching an upload', async () => {
  setSessionToken(null);
  const fetcher = jest.spyOn(globalThis, "fetch");
  await expect(recognizeImage('file://synthetic.jpg', new AbortController().signal)).rejects.toThrow(/đăng nhập/i);
  expect(fetcher).not.toHaveBeenCalled();
});
