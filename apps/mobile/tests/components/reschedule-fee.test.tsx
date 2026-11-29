import React from 'react';
import { expect, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { RescheduleFee } from '../../src/components/reschedule-fee';

test.each([
  ['FREE', 100000, false], ['PLUS', 95000, false], ['VIP', 90000, false], ['VIP', 0, true], ['FREE', 0, false], ['PLUS', 0, false], ['VIP', 0, false],
])('fee copy uses server fee for %s and zero never promises an unearned waiver', async (tier, fee, waived) => {
  await render(<RescheduleFee fee={Number(fee)} tier={String(tier)} rescheduling waived={Boolean(waived)} />);
  expect(screen.getByText(/20% số tiền đặt ban đầu thực trả sau ưu đãi/)).toBeTruthy();
  expect(screen.getByText(new RegExp(Number(fee).toLocaleString('vi-VN').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))).toBeTruthy();
  expect(screen.queryByText(/Đã miễn/)!==null).toBe(waived);
  expect(screen.queryByText(/20% giá ban đầu/)).toBeNull();
});

test('new booking does not describe zero as a used VIP reschedule benefit', async () => {
  await render(<RescheduleFee fee={0} tier="VIP" rescheduling={false} />);
  expect(screen.queryByText(/Đã miễn/)).toBeNull();
});
