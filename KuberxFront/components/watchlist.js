import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { NavigationContainer, useNavigation } from '@react-navigation/native';
import React, { useState, useCallback, useEffect } from 'react';
import {
  FlatList,
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueries, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import PurchaseModal from './purchaseModal';
import AsyncStorage from '@react-native-async-storage/async-storage';
const topNavigation = createMaterialTopTabNavigator();

// API functions
const fetchStockData = async (symbol) => {
  const response = await fetch(`http://192.168.0.105:5000/stock/${symbol}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch data for ${symbol}`);
  }
  return response.json();
};

const fetchSearchResults = async (query) => {
  if (query.length < 2) return { results: [] };

  const response = await fetch(`http://192.168.0.105:5000/search?query=${encodeURIComponent(query)}`);
  if (!response.ok) {
    throw new Error('Search failed');
  }

  return response.json();
};

// Custom hook for debouncing
const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

// Dynamic Watchlist Component
const DynamicWatchlist = ({ watchlistId }) => {
  const navigation = useNavigation();
  const STORAGE_KEY = `Stock_MWList${watchlistId}`;
  
  const [stocks, setStocks] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [selectedStock, setSelectedStock] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [purchaseModalVisible, setPurchaseModalVisible] = useState(false);
  const [orderType, setOrderType] = useState('');

  // Load stocks from AsyncStorage on mount
  useEffect(() => {
    const loadStocks = async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          setStocks(parsed);
        }
      } catch (error) {
        console.error('Failed to load stocks from storage:', error);
      }
    };

    loadStocks();
  }, [STORAGE_KEY]);

  // Fetch watchlist data using useQueries for multiple stocks
  const stockQueries = useQueries({
    queries: stocks.map(symbol => ({
      queryKey: ['stock', symbol],
      queryFn: () => fetchStockData(symbol),
      staleTime: 30000, // Consider data fresh for 30 seconds
      refetchInterval: 1000, // Refetch every 10 seconds
      enabled: !!symbol,
    }))
  });

  // Search query with debounced input
  const debouncedSearchQuery = useDebounce(searchQuery, 500);

  const searchQueryResult = useQuery({
    queryKey: ['search', debouncedSearchQuery],
    queryFn: () => fetchSearchResults(debouncedSearchQuery),
    enabled: debouncedSearchQuery.length >= 2 && showSearchResults,
    staleTime: 300000, // Search results stay fresh for 5 minutes
  });

  // Transform stock data with safe access
  const stockData = stockQueries
    .filter(query => query.data)
    .map(query => {
      const stock = query.data;

      const currentPrice = typeof stock.current_price === 'number' ? stock.current_price : 0;
      const previousClose = typeof stock.previous_close === 'number' ? stock.previous_close : currentPrice;

      const changeAmount = currentPrice - previousClose;
      const changePercent = previousClose > 0 ? (changeAmount / previousClose) * 100 : 0;

      return {
        name: stock?.symbol || stock?.name || 'UNKNOWN',
        price: currentPrice.toFixed(2),
        segment: stock?.exchange ?? 'NSE',
        gainloss: `${changeAmount >= 0 ? '+' : ''}₹${changeAmount.toFixed(2)} (${changePercent.toFixed(2)}%)`,
        isNegative: changeAmount < 0
      };
    });

  // Check if any stock query is loading
  const isLoadingStocks = stockQueries.some(query => query.isLoading);
  const hasStockErrors = stockQueries.some(query => query.isError);

  const handleSearchChange = (text) => {
    setSearchQuery(text);
    if (text.trim()) {
      setShowSearchResults(true);
    } else {
      setShowSearchResults(false);
    }
  };

  const handleAddStock = async (stock) => {
    try {
      if (stocks.includes(stock.symbol)) {
        Alert.alert('Already Added', 'This stock is already in your watchlist');
        return;
      }
      const updatedList = [...stocks, stock.symbol];
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
      setStocks(updatedList);
      setSearchQuery('');
      setShowSearchResults(false);
    } catch (error) {
      console.error('Error adding stock:', error);
    }
  };

  const handleRemoveStock = async (stockName) => {
    Alert.alert(
      'Remove Stock',
      `Are you sure you want to remove ${stockName} from your watchlist?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove', style: 'destructive', onPress: async () => {
            try {
              const updatedList = stocks.filter(symbol => symbol !== stockName);
              await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
              setStocks(updatedList);
            } catch (error) {
              console.error('Error removing stock:', error);
            }
          }
        }
      ]
    );
  };

  const renderSearchResult = ({ item }) => (
    <TouchableOpacity
      style={styles.searchResultItem}
      onPress={() => handleAddStock(item)}
    >
      <View style={styles.stockLeftSection}>
        <Text style={styles.stockName}>{item.symbol}</Text>
        <Text style={styles.stockSegment}>{item.name}</Text>
      </View>
      <View style={styles.addButtonContainer}>
        <Text style={styles.addButton}>+ ADD</Text>
      </View>
    </TouchableOpacity>
  );

  const openBuySellModal = (stock) => {
    setSelectedStock(stock);
    setModalVisible(true);
  }

  const handleBuySellModal = (type, stock) => {
    setOrderType(type);
    setSelectedStock(stock);
    setModalVisible(false);
    setPurchaseModalVisible(true);
  }

  const renderWatchlistItem = ({ item }) => (
    <TouchableOpacity
      style={styles.stockList}
      onLongPress={() => handleRemoveStock(item.name)}
      onPress={() => openBuySellModal(item)}
    >
      <View style={styles.stockLeftSection}>
        <Text style={styles.stockName}>{item.name}</Text>
        <Text style={styles.stockSegment}>{item.segment}</Text>
      </View>
      <View style={styles.stockRightSection}>
        <Text style={styles.stockPrice}>{item.price}</Text>
        <Text style={[styles.stockGainLoss, item.isNegative ? styles.negativeValue : styles.positiveValue]}>
          {item.gainloss}
        </Text>
      </View>
    </TouchableOpacity>
  );
  
  return (
    <View style={styles.tabContent}>
      <View style={styles.searchContainer}>
        <Image
          source={require('../images/search.png')}
          style={styles.searchIcon}
        />
        <TextInput
          placeholder='Search stocks to add...'
          placeholderTextColor='gray'
          style={styles.search}
          value={searchQuery}
          onChangeText={handleSearchChange}
          onFocus={() => searchQuery && setShowSearchResults(true)}
        />
        {searchQueryResult.isLoading && (
          <ActivityIndicator size="small" color="#0066cc" style={styles.searchLoader} />
        )}
      </View>

      {showSearchResults ? (
        <View style={styles.searchResultsContainer}>
          <View style={styles.searchHeader}>
            <Text style={styles.searchHeaderText}>Search Results</Text>
            <TouchableOpacity onPress={() => setShowSearchResults(false)}>
              <Text style={styles.closeButton}>×</Text>
            </TouchableOpacity>
          </View>

          {searchQueryResult.isError ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>Failed to search stocks</Text>
              <TouchableOpacity
                style={styles.retryButton}
                onPress={() => searchQueryResult.refetch()}
              >
                <Text style={styles.retryButtonText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={searchQueryResult.data?.results || []}
              keyExtractor={(item) => item.symbol}
              renderItem={renderSearchResult}
              ListEmptyComponent={
                <Text style={styles.noResultsText}>
                  {searchQueryResult.isLoading ? 'Searching...' : 'No stocks found'}
                </Text>
              }
            />
          )}
        </View>
      ) : (
        <>
          {isLoadingStocks && stocks.length > 0 && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#0066cc" />
              <Text style={styles.loadingText}>Loading watchlist...</Text>
            </View>
          )}

          {hasStockErrors && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>Some stocks failed to load</Text>
              <TouchableOpacity
                style={styles.retryButton}
                onPress={() => {
                  stockQueries.forEach(query => {
                    if (query.isError) {
                      query.refetch();
                    }
                  });
                }}
              >
                <Text style={styles.retryButtonText}>Retry Failed</Text>
              </TouchableOpacity>
            </View>
          )}

          <FlatList
            data={stockData}
            keyExtractor={(item, index) => index.toString()}
            renderItem={renderWatchlistItem}
            ListEmptyComponent={
              !isLoadingStocks ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>No stocks in watchlist {watchlistId}</Text>
                  <Text style={styles.emptySubText}>Search and add stocks to get started</Text>
                </View>
              ) : null
            }
            refreshing={isLoadingStocks}
            onRefresh={() => {
              stockQueries.forEach(query => query.refetch());
            }}
          />
        </>
      )}

      <Modal
        visible={modalVisible}
        animationType='slide'
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={{ flex: 1, justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: 'black', borderRadius: 10, padding: 20, elevation: 10, height: 300, top: 200 }}>
            {
              selectedStock && (
                <>
                  <Text style={{ fontSize: 18, fontWeight: 'bold', color: 'white' }}>{selectedStock.name}({selectedStock.segment})</Text>

                  <Text style={{ fontSize: 16, color: 'white', marginTop: 10 }}>₹{selectedStock.price}</Text>

                  <Text style={{ color: selectedStock.isNegative ? 'red' : 'green', fontSize: 16, marginBottom: 10 }}>{selectedStock.gainloss}</Text>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 }}>
                    <TouchableOpacity style={{ backgroundColor: 'green', padding: 10, borderRadius: 5, width: 125 }} onPress={() => handleBuySellModal('Buy', selectedStock)}>
                      <Text style={{ color: 'white', fontWeight: 'bold', textAlign: 'center' }}>BUY</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={{ backgroundColor: 'red', padding: 10, borderRadius: 5, width: 125 }} onPress={() => handleBuySellModal('sell', selectedStock)}>
                      <Text style={{ color: 'white', fontWeight: 'bold', textAlign: 'center' }}>SELL</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <TouchableOpacity onPress={() => { setModalVisible(false); navigation.navigate('Chart', { symbol: selectedStock.name, exchange: selectedStock.segment }) }}>
                      <Text style={{ color: '#0066cc' }}>View Chart</Text>
                    </TouchableOpacity>
                    <TouchableOpacity>
                      <Text style={{ color: '#0066cc' }}>More Details</Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    onPress={() => setModalVisible(false)}
                    style={{ marginTop: 15, alignItems: 'center' }}
                  >
                    <Text style={{ color: '#666' }}>Close</Text>
                  </TouchableOpacity>
                </>
              )}
          </View>
        </View>
      </Modal>
      
      <PurchaseModal
        visible={purchaseModalVisible}
        onClose={() => {
          setPurchaseModalVisible(false);
          setOrderType('');
        }}
        type={orderType}
        stock={selectedStock}
      />
    </View>
  );
};

// Create a query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
  },
});

const WatchlistContent = () => {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Image
          source={require('../images/watchlist.png')}
          style={styles.headerIcon}
        />
        <Text style={styles.title}>Watchlist</Text>
      </View>
      <topNavigation.Navigator
        screenOptions={{
          tabBarActiveTintColor: '#0066cc',
          tabBarInactiveTintColor: 'grey',
          tabBarIndicatorStyle: { backgroundColor: '#0066cc' },
          tabBarLabelStyle: { fontSize: 12, fontWeight: 'bold' }
        }}
      >
        <topNavigation.Screen 
          name='WL1' 
          component={() => <DynamicWatchlist watchlistId={1} />} 
        />
        <topNavigation.Screen 
          name='WL2' 
          component={() => <DynamicWatchlist watchlistId={2} />} 
        />
        <topNavigation.Screen 
          name='WL3' 
          component={() => <DynamicWatchlist watchlistId={3} />} 
        />
        <topNavigation.Screen 
          name='WL4' 
          component={() => <DynamicWatchlist watchlistId={4} />} 
        />
        <topNavigation.Screen 
          name='WL5' 
          component={() => <DynamicWatchlist watchlistId={5} />} 
        />
      </topNavigation.Navigator>
    </SafeAreaView>
  );
};

// Main component wrapped with QueryClientProvider
const Watchlist = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <WatchlistContent />
    </QueryClientProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomColor: 'grey',
    borderBottomWidth: 0.5
  },
  headerIcon: {
    width: 24,
    height: 24,
    marginRight: 8
  },
  title: {
    fontWeight: 'bold',
    fontSize: 20
  },
  tabContent: {
    flex: 1,
    padding: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: '#0066cc',
    borderWidth: 1,
    borderRadius: 25,
    paddingHorizontal: 15,
    marginBottom: 16,
    backgroundColor: '#f8f9fa',
  },
  searchIcon: {
    width: 18,
    height: 18,
    marginRight: 8,
    tintColor: '#0066cc',
  },
  search: {
    flex: 1,
    height: 45,
    fontSize: 16,
  },
  searchLoader: {
    marginLeft: 8,
  },
  searchResultsContainer: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 8,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  searchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  searchHeaderText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    fontSize: 24,
    color: '#666',
    fontWeight: 'bold',
  },
  searchResultItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  addButtonContainer: {
    backgroundColor: '#0066cc',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  addButton: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
  stockList: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomColor: '#e0e0e0',
    borderBottomWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 5,
  },
  stockLeftSection: {
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  stockRightSection: {
    flexDirection: 'column',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  stockName: {
    color: 'black',
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 5,
  },
  stockSegment: {
    color: 'gray',
    fontSize: 14,
  },
  stockPrice: {
    color: 'black',
    fontWeight: 'bold',
    fontSize: 16,
    textAlign: 'right',
    marginBottom: 5,
  },
  stockGainLoss: {
    fontSize: 14,
    textAlign: 'right',
  },
  positiveValue: {
    color: 'green',
  },
  negativeValue: {
    color: 'red',
  },
  noResultsText: {
    textAlign: 'center',
    color: 'gray',
    fontSize: 16,
    marginTop: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 50,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 8,
  },
  emptySubText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
    fontSize: 16,
  },
  errorContainer: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#ffe6e6',
    borderRadius: 8,
    marginBottom: 16,
  },
  errorText: {
    color: '#d63031',
    fontSize: 16,
    marginBottom: 10,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#0066cc',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  retryButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});

export default Watchlist;