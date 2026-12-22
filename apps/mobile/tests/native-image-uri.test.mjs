import assert from 'node:assert/strict';
import test from 'node:test';
import { nativeImageHeaders, toNativeImageUri } from '../src/hero-journey/native-image-uri.js';

const ORIGIN = 'https://travelai.minhthuan.dev';

test('site-relative path is made absolute on the web origin', () => {
  assert.equal(
    toNativeImageUri('/images/hero-journey/HoiAn/banhMi.jpg', ORIGIN),
    'https://travelai.minhthuan.dev/images/hero-journey/HoiAn/banhMi.jpg',
  );
});

test('Wikimedia photos are requested under the app name', () => {
  // Wikimedia answers 403 to a generic client such as Android's okhttp.
  for (const host of ['thumb.wikimedia.org', 'upload.wikimedia.org']) {
    assert.match(nativeImageHeaders(`https://${host}/a.jpg`, ORIGIN)['User-Agent'], /^TravelAI\/[\d.]+ \(https:\/\/travelai\.minhthuan\.dev/);
  }
  assert.equal(nativeImageHeaders('https://travelai.minhthuan.dev/media/a.jpg', ORIGIN), undefined);
  assert.equal(nativeImageHeaders('https://wikimedia.org.evil.test/a.jpg', ORIGIN), undefined);
  assert.equal(nativeImageHeaders('data:image/png;base64,AAAA', ORIGIN), undefined);
});

test('trailing slash on origin does not double up', () => {
  assert.equal(
    toNativeImageUri('/images/a.jpg', 'https://h.test/'),
    'https://h.test/images/a.jpg',
  );
});

test('absolute http(s) and data URIs pass through unchanged', () => {
  assert.equal(toNativeImageUri('https://cdn.test/a.jpg', ORIGIN), 'https://cdn.test/a.jpg');
  assert.equal(toNativeImageUri('http://10.0.2.2:8080/a.jpg', ORIGIN), 'http://10.0.2.2:8080/a.jpg');
  assert.equal(toNativeImageUri('data:image/png;base64,AAAA', ORIGIN), 'data:image/png;base64,AAAA');
});

test('unresolvable values return null so the caller renders no image', () => {
  assert.equal(toNativeImageUri('images/relative-no-slash.jpg', ORIGIN), null);
  assert.equal(toNativeImageUri('/images/a.jpg', ''), null);
  assert.equal(toNativeImageUri('/images/a.jpg', undefined), null);
  assert.equal(toNativeImageUri('', ORIGIN), null);
  assert.equal(toNativeImageUri(undefined, ORIGIN), null);
});

import fs from 'node:fs';
import path from 'node:path';

const NATIVE_IMAGE_FILES = [
  'src/components/synchronized-discovery.tsx',
  'src/components/DestinationFrames.tsx',
  'src/services/landmark-media.ts',
];

test('native screens never hand a raw uri to expo-image; they go through nativeImageSource', () => {
  for (const file of NATIVE_IMAGE_FILES) {
    const source = fs.readFileSync(path.resolve(import.meta.dirname, '..', file), 'utf8');
    assert.doesNotMatch(source, /source=\{\{\s*uri:/, `${file} passes a raw uri to Image`);
  }
});
