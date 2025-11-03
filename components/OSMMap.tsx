import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  TextInput,
  Alert,
  FlatList, // 1. Import FlatList để hiển thị danh sách
  Text,
  TouchableOpacity, // 2. Import để tạo nút cho từng gợi ý
} from 'react-native';
import MapView, { UrlTile, Marker } from 'react-native-maps';

const osmTileUrl = "https://a.tile.openstreetmap.org/{z}/{x}/{y}.png";

// Định nghĩa kiểu dữ liệu cho tọa độ
interface Coordinates {
  latitude: number;
  longitude: number;
}

// 3. Định nghĩa kiểu dữ liệu cho kết quả Nominatim (cho rõ ràng)
interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export default function OSMMap() {
  const [searchQuery, setSearchQuery] = useState('');
  const [markerPosition, setMarkerPosition] = useState<Coordinates | null>(null);
  
  // 4. State mới: lưu danh sách gợi ý
  const [suggestions, setSuggestions] = useState<NominatimResult[]>([]);
  
  const mapRef = useRef<MapView>(null);
  const debounceTimer = useRef<number | null>(null);

  // 5. Hàm tìm kiếm gợi ý (thay thế handleSearch)
  const fetchSuggestions = async (query: string) => {
    if (!query.trim() || query.length < 3) { // Chỉ tìm khi gõ ít nhất 3 ký tự
      setSuggestions([]);
      return;
    }

    try {
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        query
      )}&format=json&limit=5`; // Lấy 5 gợi ý
      
      const response = await fetch(url, {
        // ----- DÒNG NÀY ĐÃ ĐƯỢC SỬA -----
        headers: { 'User-Agent': process.env.EXPO_PUBLIC_OSM_USER_AGENT || 'com.DungNguyen.MyApp' }        // ---------------------------------
      });
      
      const data: NominatimResult[] = await response.json();
      setSuggestions(data || []);
      
    } catch (error) {
      console.error(error);
      setSuggestions([]);
    }
  };

  // 6. Lắng nghe sự thay đổi của searchQuery (Debouncing)
  // Đây là phần quan trọng nhất để không bị Nominatim cấm
  useEffect(() => {
    // Xóa timer cũ (nếu có)
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    // Đặt timer mới
    debounceTimer.current = setTimeout(() => {
      fetchSuggestions(searchQuery);
    }, 500); // Gửi yêu cầu sau 500ms người dùng ngừng gõ

    // Dọn dẹp khi component unmount
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [searchQuery]); // Chỉ chạy lại khi searchQuery thay đổi

  // 7. Hàm xử lý khi người dùng CHỌN một gợi ý
  const onSuggestionPress = (item: NominatimResult) => {
    const coords: Coordinates = {
      latitude: parseFloat(item.lat),
      longitude: parseFloat(item.lon),
    };

    const newRegion = {
      ...coords,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };

    // Cập nhật ghim và di chuyển bản đồ
    setMarkerPosition(coords);
    mapRef.current?.animateToRegion(newRegion, 1000);

    // Đóng danh sách gợi ý
    setSuggestions([]);
    // Cập nhật text search thành tên đầy đủ
    setSearchQuery(item.display_name); 
  };

  return (
    <View style={styles.container}>
      {/* 8. Thanh tìm kiếm VÀ Danh sách gợi ý */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Tìm kiếm địa điểm..."
          value={searchQuery}
          onChangeText={setSearchQuery} // Chỉ cần cập nhật state ở đây
          // Xóa nút "Tìm"
        />
        
        {/* 9. Hiển thị FlatList NẾU có gợi ý */}
        {suggestions.length > 0 && (
          <FlatList
            style={styles.suggestionsList}
            data={suggestions}
            keyExtractor={(item) => item.place_id.toString()}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.suggestionItem}
                onPress={() => onSuggestionPress(item)}
              >
                <Text>{item.display_name}</Text>
              </TouchableOpacity>
            )}
          />
        )}
      </View>

      <MapView
        ref={mapRef}
        style={styles.map}
        mapType="none"
        initialRegion={{
          latitude: 21.028511,
          longitude: 105.804817,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        }}
        // Khi nhấn vào bản đồ, ẩn danh sách gợi ý và ghim
        onPress={() => {
          setSuggestions([]);
          setMarkerPosition(null);
        }}
      >
        <UrlTile urlTemplate={osmTileUrl} maximumZ={19} flipY={false} />

        {markerPosition && (
          <Marker
            coordinate={markerPosition}
            title={markerPosition.latitude.toString()} // Hiển thị tạm
          />
        )}
      </MapView>
    </View>
  );
}

// 10. Cập nhật Styles (thêm style cho danh sách)
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  // Container này giờ bao bọc cả TextInput và FlatList
  searchContainer: {
    position: 'absolute',
    top: 60,
    left: 10,
    right: 10,
    zIndex: 1,
    backgroundColor: 'white', // Nền cho cả box
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  searchInput: {
    height: 40,
    paddingHorizontal: 10,
    borderBottomWidth: 1, // Thêm đường gạch mỏng
    borderBottomColor: '#eee',
  },
  suggestionsList: {
    // Giới hạn chiều cao của danh sách
    maxHeight: 200, 
  },
  suggestionItem: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
});