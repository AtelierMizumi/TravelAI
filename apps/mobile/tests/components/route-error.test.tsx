import React from 'react';
import { expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { RouteError } from '../../src/components/route-error';

test('a crashed page explains itself, hides the error text and can be retried', async () => {
  const retry = jest.fn(async () => {});
  await render(<RouteError error={new Error('secret detail')} retry={retry} />);
  expect(screen.getByText('Trang này gặp sự cố')).toBeTruthy();
  expect(screen.queryByText(/secret detail/)).toBeNull();
  expect(screen.getByRole('link', { name: 'Về trang chủ' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
  expect(retry).toHaveBeenCalledTimes(1);
});

test('the last-resort page renders without any provider or navigator', async () => {
  await render(<RouteError error={new Error('shell')} retry={async () => {}} showHome={false} />);
  expect(screen.getByRole('button', { name: 'Thử lại' })).toBeTruthy();
  expect(screen.queryByRole('link')).toBeNull();
});
