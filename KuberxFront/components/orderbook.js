import React, { useEffect, useRef, useState } from 'react';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { 
  Image, 
  StyleSheet, 
  Text, 
  View, 
  SafeAreaView, 
  FlatList, 
  TouchableOpacity, 
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueries, QueryClient, QueryClientProvider, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from './toastMessage';

const TopTab = createMaterialTopTabNavigator();
const API_BASE_URL = 'http://<your-IP-address>:5000';

// Create QueryClient instance
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 30000,
      refetchOnWindowFocus: false,
    },
  },
});

// API Functions
const portfolioAPI = {
  // Get user portfolio
  getPortfolio: async (userId) => {
    const response = await fetch(`${API_BASE_URL}/api/transactions/portfolio/${userId}`);
    if (!response.ok) throw new Error('Failed to fetch portfolio');
    return response.json();
  },

  // Get current holdings
  getHoldings: async (userId) => {
    const response = await fetch(`${API_BASE_URL}/api/transactions/holdings/${userId}`);
    if (!response.ok) throw new Error('Failed to fetch holdings');
    return response.json();
  },

  // Get sold stocks
  getSoldStocks: async (userId) => {
    const response = await fetch(`${API_BASE_URL}/api/transactions/sold/${userId}`);
    if (!response.ok) throw new Error('Failed to fetch sold stocks');
    return response.json();
  },

  // Sell stock
  sellStock: async (transactionId, sellPrice, sellOrderType = 'Market') => {
    const response = await fetch(`${API_BASE_URL}/api/transactions/sell/${transactionId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sellPrice, sellOrderType })
    });
    if (!response.ok) throw new Error('Failed to sell stock');
    return response.json();
  },

  // Save buy transaction
  saveBuyTransaction: async (transactionData) => {
    const response = await fetch(`${API_BASE_URL}/api/transactions/buy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(transactionData)
    });
    if (!response.ok) throw new Error('Failed to save transaction');
    return response.json();
  },

  // Get stock price
  getStockPrice: async (symbol) => {
    const response = await fetch(`${API_BASE_URL}/stock/${symbol}`);
    if (!response.ok) throw new Error(`Failed to fetch price for ${symbol}`);
    return response.json();
  }
};

// Sell Stock Modal Component
const SellStockModal = ({ visible, stock, onClose, onSell }) => {
  const [sellPrice, setSellPrice] = useState('');
  const [sellType, setSellType] = useState('Market');
  const [loading, setLoading] = useState(false);

  // Get current market price
  const { data: stockData } = useQuery({
    queryKey: ['currentPrice', stock?.stockSymbol],
    queryFn: () => portfolioAPI.getStockPrice(stock?.stockSymbol),
    enabled: visible && !!stock,
    refetchInterval: 5000
  });

  useEffect(() => {
    if (sellType === 'Market' && stockData?.current_price) {
      setSellPrice(stockData.current_price.toString());
    }
  }, [sellType, stockData]);

  const handleSell = async () => {
    if (!sellPrice || parseFloat(sellPrice) <= 0) {
      Alert.alert('Error', 'Please enter a valid sell price');
      return;
    }

    setLoading(true);
    try {
      await onSell(stock.transactionId, parseFloat(sellPrice), sellType);
      setSellPrice('');
      setSellType('Market');
      onClose();
    } catch (error) {
      Alert.alert('Error', 'Failed to sell stock');
    } finally {
      setLoading(false);
    }
  };

  if (!stock) return null;

  const currentPrice = stockData?.current_price || 0;
  const potentialProfit = (parseFloat(sellPrice) - stock.buyPrice) * stock.quantity;
  const potentialProfitPercent = ((parseFloat(sellPrice) - stock.buyPrice) / stock.buyPrice) * 100;

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Sell {stock.stockName}</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.stockInfo}>
            <Text style={styles.stockDetail}>Quantity: {stock.quantity}</Text>
            <Text style={styles.stockDetail}>Buy Price: ₹{stock.buyPrice}</Text>
            <Text style={styles.stockDetail}>Current Price: ₹{currentPrice}</Text>
            <Text style={styles.stockDetail}>
              Current Value: ₹{(currentPrice * stock.quantity).toFixed(2)}
            </Text>
          </View>

          <View style={styles.sellTypeContainer}>
            <Text style={styles.label}>Order Type:</Text>
            <View style={styles.typeButtons}>
              {['Market', 'Limit'].map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeButton,
                    sellType === type && styles.activeTypeButton
                  ]}
                  onPress={() => setSellType(type)}
                >
                  <Text style={[
                    styles.typeButtonText,
                    sellType === type && styles.activeTypeButtonText
                  ]}>
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.priceContainer}>
            <Text style={styles.label}>Sell Price:</Text>
            <TextInput
              style={styles.priceInput}
              value={sellPrice}
              onChangeText={setSellPrice}
              keyboardType="numeric"
              placeholder="Enter sell price"
              editable={sellType === 'Limit'}
            />
          </View>

          {parseFloat(sellPrice) > 0 && (
            <View style={styles.profitContainer}>
              <Text style={[
                styles.profitText,
                { color: potentialProfit >= 0 ? '#4CAF50' : '#F44336' }
              ]}>
                Potential {potentialProfit >= 0 ? 'Profit' : 'Loss'}: 
                ₹{Math.abs(potentialProfit).toFixed(2)} 
                ({potentialProfitPercent.toFixed(2)}%)
              </Text>
            </View>
          )}

          <View style={styles.modalActions}>
            <TouchableOpacity 
              style={styles.cancelButton} 
              onPress={onClose}
              disabled={loading}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.sellButton, loading && styles.disabledButton]}
              onPress={handleSell}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text style={styles.sellButtonText}>Sell Stock</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// Holdings Tab Component
const HoldingsTab = () => {
  const [selectedStock, setSelectedStock] = useState(null);
  const [sellModalVisible, setSellModalVisible] = useState(false);
  const queryClient = useQueryClient();
  const userId = 'user123'; // Replace with actual user ID

  // Fetch holdings
  const { data: holdingsData, isLoading, refetch } = useQuery({
    queryKey: ['holdings', userId],
    queryFn: () => portfolioAPI.getHoldings(userId),
    refetchInterval: 30000
  });

  // Get unique stock symbols for price monitoring
  const holdings = holdingsData?.data || [];
  const stockSymbols = [...new Set(holdings.map(h => h.stockSymbol))];

  // Fetch current prices for all holdings
  const priceQueries = useQueries({
    queries: stockSymbols.map(symbol => ({
      queryKey: ['stockPrice', symbol],
      queryFn: () => portfolioAPI.getStockPrice(symbol),
      refetchInterval: 10000,
      enabled: stockSymbols.length > 0
    }))
  });

  // Sell stock mutation
  const sellMutation = useMutation({
    mutationFn: ({ transactionId, sellPrice, sellType }) => 
      portfolioAPI.sellStock(transactionId, sellPrice, sellType),
    onSuccess: () => {
      queryClient.invalidateQueries(['holdings']);
      queryClient.invalidateQueries(['portfolio']);
      queryClient.invalidateQueries(['soldStocks']);
      Alert.alert('Success', 'Stock sold successfully!');
    },
    onError: (error) => {
      Alert.alert('Error', error.message || 'Failed to sell stock');
    }
  });

  const handleSellStock = (transactionId, sellPrice, sellType) => {
    sellMutation.mutate({ transactionId, sellPrice, sellType });
  };

  const openSellModal = (stock) => {
    setSelectedStock(stock);
    setSellModalVisible(true);
  };

  const renderHoldingItem = ({ item }) => {
    const priceQuery = priceQueries.find(q => 
      q.data && q.data.symbol === item.stockSymbol
    );
    const currentPrice = priceQuery?.data?.current_price || 0;
    const currentValue = currentPrice * item.quantity;
    const totalProfit = currentValue - item.totalBuyCost;
    const profitPercent = (totalProfit / item.totalBuyCost) * 100;

    return (
      <View style={styles.holdingItem}>
        <View style={styles.holdingHeader}>
          <Text style={styles.stockName}>{item.stockName}</Text>
          <Text style={styles.stockSymbol}>{item.stockSymbol}</Text>
        </View>

        <View style={styles.holdingDetails}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Quantity:</Text>
            <Text style={styles.detailValue}>{item.quantity}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Buy Price:</Text>
            <Text style={styles.detailValue}>₹{item.buyPrice}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Current Price:</Text>
            <Text style={styles.detailValue}>₹{currentPrice.toFixed(2)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Invested:</Text>
            <Text style={styles.detailValue}>₹{item.totalBuyCost.toFixed(2)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Current Value:</Text>
            <Text style={styles.detailValue}>₹{currentValue.toFixed(2)}</Text>
          </View>
        </View>

        <View style={styles.profitLossContainer}>
          <Text style={[
            styles.profitLossText,
            { color: totalProfit >= 0 ? '#4CAF50' : '#F44336' }
          ]}>
            {totalProfit >= 0 ? 'Profit' : 'Loss'}: 
            ₹{Math.abs(totalProfit).toFixed(2)} ({profitPercent.toFixed(2)}%)
          </Text>
        </View>

        <TouchableOpacity 
          style={styles.sellButton}
          onPress={() => openSellModal(item)}
        >
          <Text style={styles.sellButtonText}>Sell</Text>
        </TouchableOpacity>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0066cc" />
        <Text style={styles.loadingText}>Loading holdings...</Text>
      </View>
    );
  }

  return (
    <View style={styles.tabContent}>
      <FlatList
        data={holdings}
        renderItem={renderHoldingItem}
        keyExtractor={(item) => item.transactionId}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refetch} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No holdings found</Text>
          </View>
        }
      />

      <SellStockModal
        visible={sellModalVisible}
        stock={selectedStock}
        onClose={() => {
          setSellModalVisible(false);
          setSelectedStock(null);
        }}
        onSell={handleSellStock}
      />
    </View>
  );
};

// Sold Stocks Tab Component
const SoldStocksTab = () => {
  const userId = 'user123'; // Replace with actual user ID

  const { data: soldData, isLoading, refetch } = useQuery({
    queryKey: ['soldStocks', userId],
    queryFn: () => portfolioAPI.getSoldStocks(userId)
  });

  const soldStocks = soldData?.data || [];

  const renderSoldItem = ({ item }) => (
    <View style={[styles.holdingItem, styles.soldItem]}>
      <View style={styles.holdingHeader}>
        <Text style={styles.stockName}>{item.stockName}</Text>
        <Text style={styles.stockSymbol}>{item.stockSymbol}</Text>
      </View>

      <View style={styles.holdingDetails}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Quantity:</Text>
          <Text style={styles.detailValue}>{item.quantity}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Buy Price:</Text>
          <Text style={styles.detailValue}>₹{item.buyPrice}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Sell Price:</Text>
          <Text style={styles.detailValue}>₹{item.sellPrice}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Buy Date:</Text>
          <Text style={styles.detailValue}>
            {new Date(item.buyDate).toLocaleDateString()}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Sell Date:</Text>
          <Text style={styles.detailValue}>
            {new Date(item.sellDate).toLocaleDateString()}
          </Text>
        </View>
      </View>

      <View style={styles.profitLossContainer}>
        <Text style={[
          styles.profitLossText,
          { color: item.profitLoss >= 0 ? '#4CAF50' : '#F44336' }
        ]}>
          {item.profitLoss >= 0 ? 'Profit' : 'Loss'}: 
          ₹{Math.abs(item.profitLoss).toFixed(2)} ({item.profitLossPercentage.toFixed(2)}%)
        </Text>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0066cc" />
        <Text style={styles.loadingText}>Loading sold stocks...</Text>
      </View>
    );
  }

  return (
    <View style={styles.tabContent}>
      <FlatList
        data={soldStocks}
        renderItem={renderSoldItem}
        keyExtractor={(item) => item.transactionId}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refetch} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No sold stocks found</Text>
          </View>
        }
      />
    </View>
  );
};

// Portfolio Summary Component
const PortfolioSummary = () => {
  const userId = 'user123'; // Replace with actual user ID

  const { data: portfolioData, isLoading } = useQuery({
    queryKey: ['portfolio', userId],
    queryFn: () => portfolioAPI.getPortfolio(userId),
    refetchInterval: 30000
  });

  const portfolio = portfolioData?.data || {};

  if (isLoading) {
    return (
      <View style={styles.summaryContainer}>
        <ActivityIndicator size="small" color="#0066cc" />
      </View>
    );
  }

  return (
    <View style={styles.summaryContainer}>
      <Text style={styles.summaryTitle}>Portfolio Summary</Text>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Total Holdings:</Text>
        <Text style={styles.summaryValue}>{portfolio.totalHoldings || 0}</Text>
      </View>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Total Invested:</Text>
        <Text style={styles.summaryValue}>₹{(portfolio.totalInvested || 0).toFixed(2)}</Text>
      </View>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Realized P&L:</Text>
        <Text style={[
          styles.summaryValue,
          { color: (portfolio.totalRealized || 0) >= 0 ? '#4CAF50' : '#F44336' }
        ]}>
          ₹{(portfolio.totalRealized || 0).toFixed(2)}
        </Text>
      </View>
    </View>
  );
};

// Updated Pending Orders Component (integrated with database)
const PendingOrders = () => {
  const orders = useSelector((state) => state.orders.OrderBook);
  const dispatch = useDispatch();
  const intervalRef = useRef(null);
  const [availableBalance, setAvailableBalance] = useState(0);
  const userId = 'user123'; // Replace with actual user ID

  // Check if market is closed (after 3:30 PM)
  const isMarketClosed = () => {
    const now = new Date();
    const marketCloseTime = new Date();
    marketCloseTime.setHours(15, 30, 0, 0); // 3:30 PM
    return now > marketCloseTime;
  };

  const fetchAvailableBalance = async () => {
    try {
      const storedBalance = await AsyncStorage.getItem('Fund');
      setAvailableBalance(storedBalance ? parseFloat(storedBalance) : 0);
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  };

  const updateBalance = async (newBalance) => {
    try {
      await AsyncStorage.setItem('Fund', newBalance.toString());
      setAvailableBalance(newBalance);
    } catch (error) {
      console.error('Error updating balance:', error);
    }
  };

  useEffect(() => {
    fetchAvailableBalance();
  }, []);

  // Get unique stock symbols from orders for price monitoring
  const stocks = [...new Set(orders.map(order => order.stockSymbol || order.stockName))];

  const fetchStockData = async (symbol) => {
    try {
      const response = await fetch(`${API_BASE_URL}/stock/${symbol}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch data for ${symbol}`);
      }
      return response.json();
    } catch (error) {
      console.error(`Error fetching stock data for ${symbol}:`, error);
      throw error;
    }
  };

  const stockQueries = useQueries({
    queries: stocks.map(symbol => ({
      queryKey: ['stock', symbol],
      queryFn: () => fetchStockData(symbol),
      staleTime: 30000,
      refetchInterval: 10000,
      enabled: !!symbol && stocks.length > 0,
      retry: 2,
      retryDelay: 1000,
    }))
  });

  // Process orders based on current market prices
  useEffect(() => {
    if (stockQueries.length === 0 || orders.length === 0) return;

    const processOrders = async () => {
      for (const order of orders) {
        const stockQuery = stockQueries.find(q => 
          q.data && (q.data.symbol === order.stockSymbol || q.data.symbol === order.stockName)
        );

        if (!stockQuery || !stockQuery.data) continue;

        const currentPrice = stockQuery.data.current_price;
        
        // Check if market is closed - auto cancel new orders
        if (isMarketClosed()) {
          console.log('Market closed - cancelling order:', order.id);
          dispatch({
            type: 'CANCEL_ORDER',
            payload: {
              ...order,
              cancelReason: 'Market Closed',
              cancelledAt: new Date().toLocaleTimeString()
            }
          });
          continue;
        }

        // Process Market Orders - Execute immediately
        if (order.orderType === 'Market') {
          console.log('Executing market order:', order.id);
          
          const totalCost = order.type === 'Buy' ? 
            (currentPrice * order.quantity) : 
            -(currentPrice * order.quantity);

          // Check if user has sufficient balance for buy orders
          if (order.type === 'Buy' && availableBalance < (currentPrice * order.quantity)) {
            dispatch({
              type: 'CANCEL_ORDER',
              payload: {
                ...order,
                cancelReason: 'Insufficient Balance',
                cancelledAt: new Date().toLocaleTimeString()
              }
            });
            Alert.alert('Order Cancelled', 'Insufficient balance to execute market order');
            continue;
          }

          try {
            // For BUY orders: Save to database
            if (order.type === 'Buy') {
              await portfolioAPI.saveBuyTransaction({
                userId,
                stockSymbol: order.stockSymbol || order.stockName,
                stockName: order.stockName,
                price: currentPrice,
                quantity: order.quantity,
                orderType: order.orderType
              });
            }
            
            // Update balance
            const newBalance = order.type === 'Buy' ? 
              availableBalance - (currentPrice * order.quantity) :
              availableBalance + (currentPrice * order.quantity);
            
            await updateBalance(newBalance);

            // Move to completed orders
            dispatch({
              type: 'COMPLETE_ORDER',
              payload: {
                ...order,
                executedPrice: currentPrice,
                executedAt: new Date().toLocaleTimeString(),
                totalCost: Math.abs(totalCost)
              }
            });

            Alert.alert('Order Executed', `Market order for ${order.stockName} executed at ₹${currentPrice}`);
            
          } catch (error) {
            console.error('Error processing order:', error);
            Alert.alert('Error', 'Failed to process order. Please try again.');
          }
        }

        // Process Limit Orders - Check if limit price is reached
        else if (order.orderType === 'Limit') {
          let shouldExecute = false;

          if (order.type === 'Buy' && currentPrice <= order.price) {
            shouldExecute = true;
          } else if (order.type === 'Sell' && currentPrice >= order.price) {
            shouldExecute = true;
          }

          if (shouldExecute) {
            console.log('Executing limit order:', order.id, 'at price:', currentPrice);

            // Check balance for buy orders
            if (order.type === 'Buy' && availableBalance < (order.price * order.quantity)) {
              dispatch({
                type: 'CANCEL_ORDER',
                payload: {
                  ...order,
                  cancelReason: 'Insufficient Balance',
                  cancelledAt: new Date().toLocaleTimeString()
                }
              });
              Alert.alert('Order Cancelled', 'Insufficient balance to execute limit order');
              continue;
            }

            try {
              // For BUY orders: Save to database
              if (order.type === 'Buy') {
                await portfolioAPI.saveBuyTransaction({
                  userId,
                  stockSymbol: order.stockSymbol || order.stockName,
                  stockName: order.stockName,
                  price: order.price,
                  quantity: order.quantity,
                  orderType: order.orderType
                });
              }
              
              // Update balance
              const newBalance = order.type === 'Buy' ? 
                availableBalance - (order.price * order.quantity) :
                availableBalance + (order.price * order.quantity);
              
              await updateBalance(newBalance);

              // Move to completed orders
              dispatch({
                type: 'COMPLETE_ORDER',
                payload: {
                  ...order,
                  executedPrice: order.price,
                  executedAt: new Date().toLocaleTimeString(),
                  totalCost: order.price * order.quantity
                }
              });

              Alert.alert('Limit Order Executed', 
                `Limit order for ${order.stockName} executed at ₹${order.price}`);
                
            } catch (error) {
              console.error('Error processing limit order:', error);
              Alert.alert('Error', 'Failed to process limit order. Please try again.');
            }
          }
        }
      }
    };

    processOrders();
  }, [stockQueries, orders, availableBalance, dispatch, userId]);

  // Auto-close orders at market close time
  useEffect(() => {
    const checkMarketClose = () => {
      if (isMarketClosed() && orders.length > 0) {
        orders.forEach(order => {
          dispatch({
            type: 'CANCEL_ORDER',
            payload: {
              ...order,
              cancelReason: 'Market Closed',
              cancelledAt: new Date().toLocaleTimeString()
            }
          });
        });
        
        Alert.alert(
          'Market Closed',
          'All pending orders have been automatically cancelled as market is closed.',
          [{ text: 'OK' }]
        );
      }
    };

    intervalRef.current = setInterval(checkMarketClose, 60000);
    checkMarketClose();

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [orders, dispatch]);

  const handleDeleteOrder = (orderId, stockName) => {
    Alert.alert(
      'Cancel Order',
      `Are you sure you want to cancel the order for ${stockName}?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: () => {
            const orderToCancel = orders.find(order => order.id === orderId);
            if (orderToCancel) {
              dispatch({
                type: 'CANCEL_ORDER',
                payload: {
                  ...orderToCancel,
                  cancelReason: 'User Cancelled',
                  cancelledAt: new Date().toLocaleTimeString()
                }
              });
              Alert.alert('Order Cancelled', `Your order for ${stockName} has been cancelled.`);
            }
          },
        },
      ]
    );
  };

  const renderOrderItem = ({ item }) => (
    <View style={styles.orderItem}>
      <View style={styles.orderHeader}>
        <Text style={styles.stockName}>{item.stockName}</Text>
        <View style={styles.headerRight}>
          <Text style={[styles.orderType, { color: item.type === 'Buy' ? '#4CAF50' : '#F44336' }]}>
            {item.type}
          </Text>
          <TouchableOpacity 
            style={styles.deleteButton}
            onPress={() => handleDeleteOrder(item.id, item.stockName)}
          >
            <Text style={styles.deleteText}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>
      
      <View style={styles.orderDetails}>
        <Text style={styles.orderText}>Qty: {item.quantity}</Text>
        <Text style={styles.orderText}>Price: ₹{item.price}</Text>
        <Text style={styles.orderText}>Total: ₹{item.totalCost?.toFixed(2) || (item.price * item.quantity).toFixed(2)}</Text>
      </View>
      
      <View style={styles.orderFooter}>
        <Text style={styles.orderMode}>{item.orderType}</Text>
        <Text style={styles.timestamp}>{item.timestamp}</Text>
      </View>
      
      <View style={styles.statusBar}>
        <View style={[styles.statusDot, { backgroundColor: isMarketClosed() ? '#F44336' : '#4CAF50' }]} />
        <Text style={styles.statusText}>
          {isMarketClosed() ? 'Market Closed - Will auto-cancel' : 'Market Open'}
        </Text>
      </View>
    </View>
  );

  if (orders.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No pending orders</Text>
        <Text style={styles.emptySubText}>
          {isMarketClosed() ? 'Market is closed' : 'Market is open for trading'}
        </Text>
        <Text style={styles.balanceText}>Available Balance: ₹{availableBalance.toFixed(2)}</Text>
      </View>
    );
  }

  return (
    <View style={styles.tabContent}>
      <View style={styles.balanceHeader}>
        <Text style={styles.balanceText}>Available Balance: ₹{availableBalance.toFixed(2)}</Text>
      </View>
      <FlatList
        data={orders}
        renderItem={renderOrderItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContainer}
      />
    </View>
  );
};

const CompletedOrders = () => {
  const completedOrders = useSelector((state) => state.orders.CompletedOrders || []);
  
  const renderCompletedItem = ({ item }) => (
    <View style={[styles.orderItem, styles.completedItem]}>
      <View style={styles.orderHeader}>
        <Text style={styles.stockName}>{item.stockName}</Text>
        <Text style={[styles.orderType, { color: item.type === 'Buy' ? '#4CAF50' : '#F44336' }]}>
          {item.type}
        </Text>
      </View>
      
      <View style={styles.orderDetails}>
        <Text style={styles.orderText}>Qty: {item.quantity}</Text>
        <Text style={styles.orderText}>
          Price: ₹{item.executedPrice || item.price}
        </Text>
        <Text style={styles.orderText}>
          Total: ₹{(item.totalCost || (item.executedPrice || item.price) * item.quantity).toFixed(2)}
        </Text>
      </View>
      
      <View style={styles.orderFooter}>
        <Text style={[styles.orderMode, { color: '#4CAF50' }]}>EXECUTED</Text>
        <Text style={styles.timestamp}>{item.executedAt || item.timestamp}</Text>
      </View>
      
      {item.executedPrice && item.executedPrice !== item.price && (
        <View style={styles.executionInfo}>
          <Text style={styles.executionText}>
            Executed at ₹{item.executedPrice} (Original: ₹{item.price})
          </Text>
        </View>
      )}
    </View>
  );

  if (completedOrders.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No completed orders</Text>
      </View>
    );
  }

  return (
    <View style={styles.tabContent}>
      <FlatList
        data={completedOrders}
        renderItem={renderCompletedItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContainer}
      />
    </View>
  );
};

const CancelledOrders = () => {
  const cancelledOrders = useSelector((state) => state.orders.CancelledOrders || []);

  const renderCancelledItem = ({ item }) => (
    <View style={[styles.orderItem, styles.cancelledItem]}>
      <View style={styles.orderHeader}>
        <Text style={styles.stockName}>{item.stockName}</Text>
        <Text style={[styles.orderType, { color: '#F44336' }]}>
          {item.type}
        </Text>
      </View>
      
      <View style={styles.orderDetails}>
        <Text style={styles.orderText}>Qty: {item.quantity}</Text>
        <Text style={styles.orderText}>Price: ₹{item.price}</Text>
        <Text style={styles.orderText}>
          Total: ₹{(item.totalCost || item.price * item.quantity).toFixed(2)}
        </Text>
      </View>
      
      <View style={styles.orderFooter}>
        <Text style={[styles.orderMode, { color: '#F44336' }]}>CANCELLED</Text>
        <Text style={styles.timestamp}>{item.cancelledAt || item.timestamp}</Text>
      </View>
      
      {item.cancelReason && (
        <View style={styles.cancelReason}>
          <Text style={styles.cancelReasonText}>Reason: {item.cancelReason}</Text>
        </View>
      )}
    </View>
  );

  if (cancelledOrders.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No cancelled orders</Text>
      </View>
    );
  }

  return (
    <View style={styles.tabContent}>
      <FlatList
        data={cancelledOrders}
        renderItem={renderCancelledItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContainer}
      />
    </View>
  );
};

// Main OrderBook component wrapped with QueryClientProvider
const OrderBookTabs = () => {
  return (
    <SafeAreaView style={styles.container}>
      {/* Custom Header */}
      <View style={styles.header}>
        <Image 
          source={require('../images/orderbook.png')} 
          style={styles.logo}
        />
        <Text style={styles.title}>Orders</Text>
      </View>
      
      {/* Tab Navigator */}
      <TopTab.Navigator
        screenOptions={{
          tabBarActiveTintColor: '#0066cc',
          tabBarInactiveTintColor: 'gray',
          tabBarIndicatorStyle: { backgroundColor: '#0066cc' },
          tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        }}
      >
        <TopTab.Screen 
          name="Pending" 
          component={PendingOrders} 
        />
        <TopTab.Screen 
          name="Completed" 
          component={CompletedOrders} 
        />
        <TopTab.Screen 
          name="Cancelled" 
          component={CancelledOrders} 
        />
      </TopTab.Navigator>
    </SafeAreaView>
  );
};

// Export the component wrapped with QueryClientProvider
const OrderBook = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <OrderBookTabs />
    </QueryClientProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    marginTop: 20,
  },
  logo: {
    height: 40,
    width: 40,
    marginRight: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  tabContent: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  balanceHeader: {
    backgroundColor: '#0066cc',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  balanceText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  listContainer: {
    padding: 16,
  },
  orderItem: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  completedItem: {
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  cancelledItem: {
    borderLeftWidth: 4,
    borderLeftColor: '#F44336',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stockName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  orderType: {
    fontSize: 14,
    fontWeight: 'bold',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  deleteButton: {
    backgroundColor: '#F44336',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  orderText: {
    fontSize: 14,
    color: '#666',
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderMode: {
    fontSize: 12,
    color: '#0066cc',
    fontWeight: '600',
  },
  timestamp: {
    fontSize: 12,
    color: '#999',
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 12,
    color: '#666',
  },
  cancelReason: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  cancelReasonText: {
    fontSize: 12,
    color: '#F44336',
    fontStyle: 'italic',
  },
  executionInfo: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  executionText: {
    fontSize: 12,
    color: '#4CAF50',
    fontStyle: 'italic',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 8,
  },
});

export default OrderBook;