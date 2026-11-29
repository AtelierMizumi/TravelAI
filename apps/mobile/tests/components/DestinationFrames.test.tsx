import React from 'react';
import { expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { HeroDestination } from '../../src/services/hero-sync';

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/',
  useFocusEffect: (cb: () => void | (() => void)) => {
    React.useEffect(() => cb(), [cb]);
  },
}));

jest.mock('expo-image', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return { Image: View };
});

jest.mock('../../src/context/auth', () => ({
  useAuth: () => ({ user: { name: 'Minh' } }),
}));

import { DestinationFrames } from '../../src/components/DestinationFrames';

const SAMPLE_DEST: HeroDestination = {
  slug: 'hoi-an',
  tourQuery: 'Hội An',
  province: 'Đà Nẵng',
  key: 'Hội An',
  region: 'Di sản phố cổ',
  bg: '/images/hero-journey/HoiAn/mainHoiAn.jpg',
  line: 'Đèn lồng thắp sáng bên sông Hoài',
  ink: '#2B2118',
  accent: '#C8643C',
  dark: false,
  heroOrder: 1,
  tours: [],
  hotels: [],
  landmarks: [
    {
      id: 'chua-cau',
      name: 'Chùa Cầu',
      img: '/images/landmarks/chua_cau_hoi_an.jpg',
      short: 'Biểu tượng kiến trúc phố cổ Hội An',
      desc: 'Cầu gỗ mái ngói hơn 400 năm tuổi.',
      history: 'Xây dựng đầu thế kỷ 17.',
      hours: '07:00 - 21:00',
      price: 'Miễn phí',
      address: 'Nguyễn Thị Minh Khai, Hội An',
      mapUrl: 'https://maps.google.com/?q=Chua+Cau+Hoi+An',
    },
  ],
  dishes: [
    {
      id: 'cao-lau',
      name: 'Cao Lầu',
      img: '/images/culture/cao-lau.jpg',
      short: 'Sợi mì vàng dai với thịt xá xíu',
      desc: 'Món đặc sản lâu đời của Hội An.',
      taste: 'Đậm đà, thơm thảo mộc.',
      price: '45.000₫',
      whereToEat: 'Phố cổ Hội An',
      mapUrl: 'https://maps.google.com/?q=Cao+Lau+Hoi+An',
    },
  ],
};

test('DestinationFrames renders hero mode with landmarks, dishes, and detail modal selection', async () => {
  await render(<DestinationFrames mode="hero" destinations={[SAMPLE_DEST]} />);

  expect(screen.getByTestId('destination-frames-hero')).toBeTruthy();
  expect(screen.getByText('Hội An')).toBeTruthy();
  expect(screen.getByText('Chùa Cầu')).toBeTruthy();
  expect(screen.getByText('Cao Lầu')).toBeTruthy();

  await fireEvent.press(screen.getByTestId('frame-landmark-0'));
  expect(screen.getByTestId('destination-frames-detail-card')).toBeTruthy();
  expect(screen.getByText('Biểu tượng kiến trúc phố cổ Hội An')).toBeTruthy();
});

test('DestinationFrames renders page mode for a single destination', async () => {
  await render(<DestinationFrames mode="page" destination={SAMPLE_DEST} />);

  expect(screen.getByTestId('destination-frames-page')).toBeTruthy();
  expect(screen.getByText('Hội An')).toBeTruthy();
  expect(screen.queryByText('Xin chào Minh')).toBeNull();
});
