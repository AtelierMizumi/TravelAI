import { Text } from 'react-native';

export function RescheduleFee({fee, tier, rescheduling, waived = false}: {fee: number; tier?: string; rescheduling: boolean; waived?: boolean}) {
  return <Text>Phí đổi lịch 20% số tiền đặt ban đầu thực trả sau ưu đãi {fee.toLocaleString('vi-VN')} VND
    {rescheduling && fee === 0 && waived ? ` (Đã miễn phí đổi lịch lần đầu theo đặc quyền ${tier})` : ''}
  </Text>;
}
