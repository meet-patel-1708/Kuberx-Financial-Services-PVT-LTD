import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView
} from 'react-native';
import { useDispatch } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addOrder, completeOrder } from './redux/slices/orderSlices';
import { useToast } from './toastMessage';

const PurchaseModal = ({ visible, onClose, type, stock }) => {
  const [orderType, setOrderType] = useState('Market');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [loading, setLoading] = useState(false);
  const [availableBalance, setAvailableBalance] = useState(0);
  const dispatch = useDispatch();

  const { 
    showSuccess, 
    showError, 
    showWarning, 
    showInfo, 
    ToastComponent 
  } = useToast();
  useEffect(() => {
    if (visible && stock) {
      // Set default price based on current market price
      if (orderType === 'Market') {
        setPrice(stock.price);
      }
      fetchAvailableBalance();
    }
  }, [visible, stock, orderType]);

  const fetchAvailableBalance = async () => {
    try {
      const storedBalance = await AsyncStorage.getItem('userBalance');
      setAvailableBalance(storedBalance ? parseFloat(storedBalance) : 0);
    } catch (error) {
      console.error('Error fetching balance:', error);
      setAvailableBalance(0);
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

  // Check if market is open (9:15 AM to 3:30 PM, Monday to Friday)
  const isMarketOpen = () => {
    const now = new Date();
    const day = now.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    
    // Check if it's a weekday (Monday to Friday)
    if (day === 0 || day === 6) {
      return false; // Weekend
    }
    
    const currentTime = now.getHours() * 100 + now.getMinutes();
    const marketOpenTime = 915; // 9:15 AM
    const marketCloseTime = 1530; // 3:30 PM
    
    return currentTime >= marketOpenTime && currentTime <= marketCloseTime;
  };

  const validateOrder = () => {
    if (!quantity || parseInt(quantity) <= 0) {
      
      return false;
    }

    if (!price || parseFloat(price) <= 0) {
      showError('Invalid Amount! Please Enter Valid Amount');
      return false;
    }

    const totalCost = parseFloat(price) * parseInt(quantity);
    
    if (type === 'Buy' && availableBalance < totalCost) {
      showError('Insufficient Balance! ')
      return false;
    }

    return true;
  };

  const saveBuyTransactionToDB = async (orderData) => {
    try {
      const response = await fetch('http://192.168.0.105:5000/api/transactions/buy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'user123', // Replace with actual user ID
          stockSymbol: stock.name,
          stockName: stock.name,
          price: parseFloat(price),
          quantity: parseInt(quantity),
          orderType: orderType
        })
      });

      if (!response.ok) {
        throw new Error('Failed to save transaction to database');
      }

      return await response.json();
    } catch (error) {
      console.error('Error saving to database:', error);
      throw error;
    }
  };

  const handlePlaceOrder = async () => {
    if (!validateOrder()) return;

    setLoading(true);

    try {
      const totalCost = parseFloat(price) * parseInt(quantity);
      const marketOpen = isMarketOpen();

      const orderData = {
        id: Date.now(),
        stockName: stock.name,
        stockSymbol: stock.name,
        type: type,
        quantity: parseInt(quantity),
        price: parseFloat(price),
        orderType: orderType,
        totalCost: totalCost,
        timestamp: new Date().toLocaleTimeString(),
        status: 'PENDING'
      };

      // Market Orders - Execute immediately if market is open
      if (orderType === 'Market') {
        if (marketOpen) {
          // Execute immediately
          try {
            // For Buy orders, save to database
            if (type === 'Buy') {
              await saveBuyTransactionToDB(orderData);
              // Update balance
              const newBalance = availableBalance - totalCost;
              await updateBalance(newBalance);
            }

            // Mark as completed
            dispatch(completeOrder({
              ...orderData,
              executedPrice: parseFloat(price),
              executedAt: new Date().toLocaleTimeString(),
              status: 'COMPLETED'
            }));

            showSuccess('Order Executed At Market Price!')
          } catch (error) {
            showError('Failed To Execute Order At Market Price! Please Try Again')
            setLoading(false);
            return;
          }
        } else {
          // Market closed - cancel order
          showError('Currently Market is closed! Your Order Executed Successfully');
          setLoading(false);
          return;
        }
      }
      // Limit Orders
      else if (orderType === 'Limit') {
        if (marketOpen) {
          // Check if limit price can be executed immediately
          const currentPrice = parseFloat(stock.price);
          let canExecuteNow = false;

          if (type === 'Buy' && currentPrice <= parseFloat(price)) {
            canExecuteNow = true;
          } else if (type === 'Sell' && currentPrice >= parseFloat(price)) {
            canExecuteNow = true;
          }

          if (canExecuteNow) {
            // Execute immediately
            try {
              if (type === 'Buy') {
                await saveBuyTransactionToDB(orderData);
                const newBalance = availableBalance - totalCost;
                await updateBalance(newBalance);
              }

              dispatch(completeOrder({
                ...orderData,
                executedPrice: parseFloat(price),
                executedAt: new Date().toLocaleTimeString(),
                status: 'COMPLETED'
              }));

              showSuccess('Limit Order Executed Sucessfully');
            } catch (error) {
              showError('Limit Order Is Not Executed Successfully');
              setLoading(false);
              return;
            }
          } else {
            // Add to pending orders
            dispatch(addOrder(orderData));
            showSuccess('Order Placed Successfully!')
          }
        } else {
          // Market closed - cancel order
           showError('Currently Market is closed! Your Order Executed Successfully');
          setLoading(false);
          return;
        }
      }

      // Close modal and reset form
      onClose();
      resetForm();

    } catch (error) {
      console.error('Error placing order:', error);
      showError('Failed To Load placed order')
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setOrderType('Market');
    setQuantity('');
    setPrice('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  if (!stock) return null;

  const totalCost = quantity && price ? parseFloat(price) * parseInt(quantity) : 0;
  const marketOpen = isMarketOpen();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView 
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>{type} {stock.name}</Text>
              <Text style={styles.stockPrice}>₹{stock.price}</Text>
              <Text style={[styles.marketStatus, { color: marketOpen ? '#4CAF50' : '#F44336' }]}>
                Market is {marketOpen ? 'Open' : 'Closed'}
              </Text>
            </View>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Order Type Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Order Type</Text>
              <View style={styles.orderTypeContainer}>
                {['Market', 'Limit'].map((orderTypeOption) => (
                  <TouchableOpacity
                    key={orderTypeOption}
                    style={[
                      styles.orderTypeButton,
                      orderType === orderTypeOption && styles.activeOrderType
                    ]}
                    onPress={() => setOrderType(orderTypeOption)}
                  >
                    <Text style={[
                      styles.orderTypeText,
                      orderType === orderTypeOption && styles.activeOrderTypeText
                    ]}>
                      {orderTypeOption}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Quantity Input */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Quantity</Text>
              <TextInput
                style={styles.input}
                value={quantity}
                onChangeText={setQuantity}
                placeholder="Enter quantity"
                keyboardType="numeric"
                placeholderTextColor="#999"
              />
            </View>

            {/* Price Input */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                Price {orderType === 'Market' ? '(Current Market Price)' : '(Limit Price)'}
              </Text>
              <TextInput
                style={[styles.input, orderType === 'Market' && styles.disabledInput]}
                value={price}
                onChangeText={setPrice}
                placeholder="Enter price"
                keyboardType="numeric"
                editable={orderType === 'Limit'}
                placeholderTextColor="#999"
              />
            </View>

            {/* Order Summary */}
            {price && (
              <View style={styles.summarySection}>
                <Text style={styles.summaryTitle}>Order Summary</Text>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Quantity:</Text>
                  <Text style={styles.summaryValue}>{quantity}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Price:</Text>
                  <Text style={styles.summaryValue}>₹{parseFloat(price).toFixed(2)}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Total Cost:</Text>
                  <Text style={styles.summaryValue}>₹{totalCost.toFixed(2)}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Available Balance:</Text>
                  <Text style={[
                    styles.summaryValue,
                    { color: availableBalance >= totalCost ? '#4CAF50' : '#F44336' }
                  ]}>
                    ₹{availableBalance.toFixed(2)}
                  </Text>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Action Buttons - Fixed at bottom */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleClose}
              disabled={loading}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.placeOrderButton,
                { backgroundColor: type === 'Buy' ? '#4CAF50' : '#F44336' },
                loading && styles.disabledButton
              ]}
              onPress={handlePlaceOrder}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text style={styles.placeOrderButtonText}>
                  {type} {orderType === 'Market' && marketOpen ? 'Now' : 'Order'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    minHeight: '60%',
    flexDirection: 'column',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  stockPrice: {
    fontSize: 16,
    color: '#666',
    marginTop: 2,
  },
  marketStatus: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  closeButton: {
    padding: 8,
  },
  closeButtonText: {
    fontSize: 20,
    color: '#666',
    fontWeight: 'bold',
  },
  scrollContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  orderTypeContainer: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    overflow: 'hidden',
  },
  orderTypeButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  activeOrderType: {
    backgroundColor: '#0066cc',
  },
  orderTypeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  activeOrderTypeText: {
    color: 'white',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: 'white',
  },
  disabledInput: {
    backgroundColor: '#f5f5f5',
    color: '#999',
  },
  summarySection: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  placeOrderButton: {
    flex: 2,
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  placeOrderButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  disabledButton: {
    opacity: 0.6,
  },
});

export default PurchaseModal;