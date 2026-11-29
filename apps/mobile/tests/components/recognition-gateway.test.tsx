import { afterEach, beforeEach, expect, jest, test } from "@jest/globals";
import { createRecognitionSession, recognizeImage } from '../../src/services/recognition';
import { onSessionExpired, setSessionToken } from '../../src/services/api';

jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: {} } }));
jest.mock('expo-crypto', () => { let sequence=0; return { randomUUID: () => `synthetic-operation-${++sequence}` }; });
jest.mock('../../src/services/recognitionForm', () => ({ appendImagePart: async (form: FormData) => { form.append('file', 'synthetic-image'); } }));

const originalBackend = process.env.EXPO_PUBLIC_API_URL;
const originalAi = process.env.EXPO_PUBLIC_AI_API_URL;
beforeEach(() => { process.env.EXPO_PUBLIC_API_URL = "https://travelai.test/api"; });
afterEach(() => { jest.restoreAllMocks(); setSessionToken(null); onSessionExpired(() => {});
  if (originalBackend === undefined) delete process.env.EXPO_PUBLIC_API_URL; else process.env.EXPO_PUBLIC_API_URL = originalBackend;
  if (originalAi === undefined) delete process.env.EXPO_PUBLIC_AI_API_URL; else process.env.EXPO_PUBLIC_AI_API_URL = originalAi;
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
  expect(options?.headers).toEqual({ Authorization: 'Bearer synthetic-session', 'Idempotency-Key': expect.any(String) });
});

test('anonymous recognition asks for sign-in without dispatching an upload', async () => {
  setSessionToken(null);
  const fetcher = jest.spyOn(globalThis, "fetch");
  await expect(recognizeImage('file://synthetic.jpg', new AbortController().signal)).rejects.toThrow(/đăng nhập/i);
  expect(fetcher).not.toHaveBeenCalled();
});

 test('recognition retry preserves its key after a network failure and starts a new attempt after success', async () => {
  setSessionToken('synthetic-session');
  const fetcher=jest.spyOn(globalThis,'fetch').mockRejectedValueOnce(new Error('network disconnected'))
    .mockResolvedValue({ok:true,json:async()=>({success:false,description:'unknown'})} as Response);
  const session=createRecognitionSession();
  await expect(session.recognize('file://same.jpg',new AbortController().signal)).rejects.toThrow('network disconnected');
  await session.recognize('file://same.jpg',new AbortController().signal);
  await session.recognize('file://same.jpg',new AbortController().signal);
  const keys=fetcher.mock.calls.map(([,options])=>(options?.headers as Record<string,string>)['Idempotency-Key']);
  expect(keys).toHaveLength(3);
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[0]);
});

test('expired recognition session uses the shared sign-in expiry callback without retrying upload', async () => {
  setSessionToken('expired-session');
  const expired=jest.fn(); onSessionExpired(expired);
  const fetcher=jest.spyOn(globalThis,'fetch').mockResolvedValue({ok:false,status:401,json:async()=>({detail:'Sign in required'})} as Response);
  await expect(recognizeImage('file://same.jpg',new AbortController().signal)).rejects.toThrow('Sign in required');
  expect(expired).toHaveBeenCalledTimes(1);
  expect(fetcher).toHaveBeenCalledTimes(1);
});
