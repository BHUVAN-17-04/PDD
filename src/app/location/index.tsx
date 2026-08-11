import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  Pressable,
  ActivityIndicator,
  useColorScheme,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../../constants/theme';
import { locationService, LocationSearchResult } from '../../services/locationService';

export default function LocationExplorerScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [query, setQuery] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [states, setStates] = useState<string[]>([]);
  const [results, setResults] = useState<LocationSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(676891);

  useEffect(() => {
    locationService.getStates().then((res) => {
      if (res && res.length > 0) setStates(res);
    });
  }, []);

  const handleSearch = async (text: string, stateFilter?: string) => {
    setQuery(text);
    const targetState = stateFilter !== undefined ? stateFilter : selectedState;
    if (!text.trim() || text.trim().length < 2) {
      setResults([]);
      return;
    }

    setLoading(true);
    const res = await locationService.searchLocations(text, targetState || undefined);
    setResults(res);
    setLoading(false);
  };

  const handleSelectState = (st: string) => {
    const nextState = selectedState === st ? '' : st;
    setSelectedState(nextState);
    if (query) {
      handleSearch(query, nextState);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/home'))}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>India Location Master</Text>
          <Text style={[styles.headerSub, { color: colors.textSecondary }]}>
            676,891 Villages, Mandals, Districts & States
          </Text>
        </View>
      </View>

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <View style={[styles.searchBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Ionicons name="search" size={20} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search village, mandal or district..."
            placeholderTextColor={colors.textSecondary}
            value={query}
            onChangeText={(text) => handleSearch(text)}
          />
          {query.length > 0 && (
            <Pressable onPress={() => { setQuery(''); setResults([]); }}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>
      </View>

      {/* State Quick Filter Chips */}
      <View style={styles.statesFilterContainer}>
        <Text style={[styles.filterTitle, { color: colors.textSecondary }]}>POPULAR STATES</Text>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={['Andhra Pradesh', 'Telangana', 'Tamil Nadu', 'Karnataka', 'Maharashtra', 'Uttar Pradesh', 'Rajasthan', 'Bihar']}
          keyExtractor={(item) => item}
          renderItem={({ item }) => {
            const isSelected = selectedState === item;
            return (
              <Pressable
                onPress={() => handleSelectState(item)}
                style={[
                  styles.stateChip,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.cardBg,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[styles.stateChipText, { color: isSelected ? '#FFFFFF' : colors.text }]}>
                  {item}
                </Text>
              </Pressable>
            );
          }}
          contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
        />
      </View>

      {/* Results Header */}
      <View style={styles.resultsMeta}>
        <Text style={[styles.resultsMetaText, { color: colors.textSecondary }]}>
          {loading
            ? 'Searching 676,891 locations...'
            : query.trim().length >= 2
            ? `Found ${results.length} locations matching "${query}"`
            : 'Type at least 2 characters to search'}
        </Text>
      </View>

      {/* Results List */}
      {loading ? (
        <View style={styles.loaderCenter}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item, index) => `${item.village_name}-${item.sub_district_name}-${index}`}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 10 }}
          renderItem={({ item }) => (
            <View style={[styles.resultCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <View style={styles.cardHeader}>
                <Ionicons name="location" size={18} color={colors.primary} />
                <Text style={[styles.villageTitle, { color: colors.text }]}>{item.village_name}</Text>
              </View>
              <View style={styles.cardBreadcrumb}>
                <Text style={[styles.breadcrumbText, { color: colors.textSecondary }]}>
                  Mandal: <Text style={{ color: colors.text, fontWeight: '600' }}>{item.sub_district_name}</Text>
                </Text>
                <Text style={[styles.breadcrumbText, { color: colors.textSecondary }]}>
                  District: <Text style={{ color: colors.text, fontWeight: '600' }}>{item.district_name}</Text>
                </Text>
                <Text style={[styles.breadcrumbText, { color: colors.textSecondary }]}>
                  State: <Text style={{ color: colors.text, fontWeight: '600' }}>{item.state_name}</Text>
                </Text>
              </View>
            </View>
          )}
          ListEmptyComponent={
            query.trim().length >= 2 && !loading ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="map-outline" size={48} color={colors.textSecondary} />
                <Text style={[styles.emptyText, { color: colors.text }]}>No locations found for "{query}"</Text>
                <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                  Try searching for another village, mandal or district name.
                </Text>
              </View>
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  headerSub: { fontSize: 12 },
  searchContainer: { padding: 16 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    height: 48,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15 },
  statesFilterContainer: { marginBottom: 12 },
  filterTitle: { fontSize: 11, fontWeight: '700', paddingHorizontal: 16, marginBottom: 8, letterSpacing: 0.5 },
  stateChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  stateChipText: { fontSize: 13, fontWeight: '600' },
  resultsMeta: { paddingHorizontal: 16, marginBottom: 8 },
  resultsMetaText: { fontSize: 12, fontWeight: '500' },
  loaderCenter: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 40 },
  resultCard: {
    padding: 14,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 6,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  villageTitle: { fontSize: 16, fontWeight: '700' },
  cardBreadcrumb: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 4 },
  breadcrumbText: { fontSize: 13 },
  emptyContainer: { alignItems: 'center', paddingTop: 40, gap: 8 },
  emptyText: { fontSize: 16, fontWeight: '600' },
  emptySub: { fontSize: 13, textAlign: 'center' },
});
