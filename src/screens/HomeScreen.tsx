import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Linking,
  Image,
  ScrollView,
  PermissionsAndroid,
  Platform,
  Switch,
} from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import { getNews } from '../services/newsApi';
import { getWeather} from '../services/weatherApi';
import { NewsArticle } from '../types/News';
import { WeatherResponse } from '../types/Weather';

const NEWS_CATEGORIES = [
  'business',
  'entertainment',
  'environment',
  'food',
  'health',
  'politics',
  'science',
  'sports',
  'technology',
  'top',
];

type TempUnit = 'C' | 'F';

export default function HomeScreen() {
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [tempUnit, setTempUnit] = useState<TempUnit>('C');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['environment']);

  const requestLocationPermission = async (): Promise<boolean> => {
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Location Permission',
          message: 'We need access to your location to show weather',
          buttonPositive: 'OK',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }
    return true;
  };

  
  const convertTemp = (tempC: number): number =>
    tempUnit === 'C' ? tempC : tempC * 9 / 5 + 32;

  const fetchWeatherAndNews = async () => {
    setLoading(true);
    setLocationError(null);
    try {
      let latitude = 0;
      let longitude = 0;

      const hasPermission = await requestLocationPermission();
      if (hasPermission) {
        await new Promise<void>((resolve) => {
          Geolocation.getCurrentPosition(
            (pos) => {
              latitude = pos.coords.latitude;
              longitude = pos.coords.longitude;
              resolve();
            },
            (err) => {
              console.log('Location error:', err.message);
              setLocationError('Failed to fetch location.');
              resolve();
            },
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
          );
        });
      } else {
        setLocationError('Location permission denied.');
      }

      const weatherData = await getWeather(latitude, longitude);
      setWeather(weatherData);

      let allArticles: NewsArticle[] = [];
      for (const cat of selectedCategories) {
        try {
          const { articles } = await getNews(cat);
          allArticles = [...allArticles, ...articles];
        } catch (e) {
          console.warn(`Failed to fetch news for category ${cat}:`, e);
        }
      }
      setNews(allArticles);
    } catch (error) {
      console.error(' Failed to fetch weather/news:', error);
      setLocationError('An error occurred while fetching data.');
      setNews([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchWeatherAndNews();
  }, [tempUnit, selectedCategories]);

 
  const toggleCategory = (category: string) => {
    setSelectedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    );
  };

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.header}>Weather & News</Text>

     
      <View style={styles.settingsCard}>
        <Text style={styles.settingsHeader}>Settings</Text>

        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>Temperature Unit:</Text>
          <View style={styles.unitSwitchContainer}>
            <TouchableOpacity
              onPress={() => setTempUnit('C')}
              style={[
                styles.unitButton,
                tempUnit === 'C' && styles.unitButtonActive,
              ]}
            >
              <Text style={tempUnit === 'C' ? styles.unitTextActive : styles.unitText}>°C</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setTempUnit('F')}
              style={[
                styles.unitButton,
                tempUnit === 'F' && styles.unitButtonActive,
              ]}
            >
              <Text style={tempUnit === 'F' ? styles.unitTextActive : styles.unitText}>°F</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={[styles.settingLabel, { marginTop: 12 }]}>News Categories:</Text>
        <View style={styles.categoriesContainer}>
          {NEWS_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryChip,
                selectedCategories.includes(cat) && styles.categoryChipSelected,
              ]}
              onPress={() => toggleCategory(cat)}
            >
              <Text
                style={
                  selectedCategories.includes(cat)
                    ? styles.categoryTextSelected
                    : styles.categoryText
                }
              >
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

   
      {locationError && <Text style={styles.errorText}>{locationError}</Text>}

    
      {weather && (
        <View style={styles.weatherCard}>
          <Text style={styles.weatherText}>
            Location: {weather.locationName || 'Unknown'}
          </Text>
          <Text style={styles.weatherText}>
            Temperature: {convertTemp(weather.current.temperature).toFixed(1)}°{tempUnit}
          </Text>
          <Text style={styles.weatherText}>
            Condition: {weather.current.condition.toUpperCase()}
          </Text>
          <Text style={styles.weatherText}>
            Wind Speed: {weather.current.windspeed} m/s
          </Text>
        </View>
      )}

     
      {weather && (
        <View style={styles.forecastContainer}>
          <Text style={{ fontWeight: 'bold', marginBottom: 8 }}>5-Day Forecast</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {weather.forecast.map((day) => (
              <View key={day.date} style={styles.forecastCard}>
                <Text>{day.date}</Text>
                <Text>Max: {convertTemp(day.maxTemp).toFixed(1)}°{tempUnit}</Text>
                <Text>Min: {convertTemp(day.minTemp).toFixed(1)}°{tempUnit}</Text>
                <Text>Cond: {day.condition.toUpperCase()}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {loading && <ActivityIndicator size="large" style={{ marginVertical: 20 }} />}

    
      <FlatList
        data={news}
        keyExtractor={(item) => item.url}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.newsCard}
            onPress={() => Linking.openURL(item.url)}
          >
            <Image source={{ uri: item.imageUrl }} style={styles.newsImage} />
            <Text style={styles.newsTitle}>{item.title}</Text>
            <Text style={styles.newsDescription}>{item.description}</Text>
            <Text style={styles.source}>Source: {item.source}</Text>
            <Text style={styles.category}>Category: {item.category}</Text>
          </TouchableOpacity>
        )}
        scrollEnabled={false}
        ListEmptyComponent={
          !loading && (
            <Text style={{ textAlign: 'center', marginTop: 20 }}>
              No news available.
            </Text>
          )
        }
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  header: { fontSize: 28, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
  weatherCard: {
    padding: 12,
    backgroundColor: '#e0f7fa',
    borderRadius: 8,
    marginBottom: 16,
  },
  weatherText: { fontSize: 16, marginBottom: 4 },
  forecastContainer: { marginBottom: 16 },
  forecastCard: {
    padding: 8,
    marginRight: 8,
    backgroundColor: '#cde',
    borderRadius: 8,
    width: 120,
    alignItems: 'center',
  },
  newsCard: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  newsImage: {
    width: '100%',
    height: 180,
    borderRadius: 8,
    marginBottom: 8,
  },
  newsTitle: { fontWeight: 'bold', fontSize: 16, marginBottom: 4 },
  newsDescription: { fontSize: 14, marginBottom: 4 },
  source: { fontSize: 12, color: '#555' },
  category: { fontSize: 12, color: '#555' },
  errorText: { color: 'red', textAlign: 'center', marginVertical: 8 },
  settingsCard: {
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  settingsHeader: { fontWeight: 'bold', fontSize: 18, marginBottom: 8 },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  settingLabel: { fontSize: 16 },
  unitSwitchContainer: { flexDirection: 'row' },
  unitButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  unitButtonActive: {
    backgroundColor: '#007AFF',
  },
  unitText: { color: '#007AFF' },
  unitTextActive: { color: '#fff' },
  categoriesContainer: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  categoryChip: {
    borderWidth: 1,
    borderColor: '#007AFF',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
    marginBottom: 8,
  },
  categoryChipSelected: {
    backgroundColor: '#007AFF',
  },
  categoryText: {
    color: '#007AFF',
    fontSize: 14,
  },
  categoryTextSelected: {
    color: '#fff',
    fontSize: 14,
  },
});
