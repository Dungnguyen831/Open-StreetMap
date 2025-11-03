import React from 'react';
import OSMMap from '@/components/OSMMap'; // Dùng path alias (giống như dự án mẫu của bạn)

export default function HomeScreen() {
  // Hiển thị bản đồ chiếm toàn bộ màn hình
  return <OSMMap />;
}