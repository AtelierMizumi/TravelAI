import { Text } from 'react-native';

export function RescheduleFee({fee, tier, rescheduling}: {fee: number; tier?: string; rescheduling: boolean}) {
  return <Text>Phí đổi lịch 20% số tiền đặt ban đầu thực trả sau ưu đãi {fee.toLocaleString('vi-VN')} VND
    {rescheduling && fee === 0 && tier && tier !== 'FREE' ? ` (Đã miễn phí đổi lịch lần đầu theo đặc quyền ${tier})` : ''}
  </Text>;
}
