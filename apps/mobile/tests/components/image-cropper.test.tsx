import React from 'react';
import { expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ImageCropper } from '../../src/components/image-cropper';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const photo = { uri: 'file://photo.jpg', width: 4000, height: 3000 };

test('zoom and aspect buttons decide the area handed back', async () => {
  const onApply = jest.fn();
  await render(<SafeAreaProvider initialMetrics={metrics}><ImageCropper photo={photo} onApply={onApply} onClose={() => {}} /></SafeAreaProvider>);
  await fireEvent.press(screen.getByRole('button', { name: 'Khung Vuông' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Phóng to' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Dùng vùng này' }));
  expect(onApply).toHaveBeenCalledTimes(1);
  expect(onApply.mock.calls[0][0]).toEqual({ x: 800, y: 300, width: 2400, height: 2400 });
});

test('reset returns to the whole photo and cancel applies nothing', async () => {
  const onApply = jest.fn();
  const onClose = jest.fn();
  await render(<SafeAreaProvider initialMetrics={metrics}><ImageCropper photo={photo} onApply={onApply} onClose={onClose} /></SafeAreaProvider>);
  await fireEvent.press(screen.getByRole('button', { name: 'Phóng to' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Đặt lại' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Hủy' }));
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(onApply).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Dùng vùng này' }));
  expect(onApply.mock.calls[0][0]).toEqual({ x: 0, y: 0, width: 4000, height: 3000 });
});
