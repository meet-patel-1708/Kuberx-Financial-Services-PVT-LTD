import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator
} from 'react-native';
import RazorpayCheckout from 'react-native-razorpay';
import { useToast } from '../toastMessage';
const API_BASE_URL = "http://192.168.0.105:5000";

const Fund = ({ navigation }) => {
  const [amount, setAmount] = useState('');
  const [currentBalance, setCurrentBalance] = useState(0);
  const [userDetails, setUserDetails] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadUserData();
    loadBalance();
  }, []);
 const { 
    showSuccess, 
    showError, 
    showWarning, 
    showInfo, 
    ToastComponent 
  } = useToast();
  const loadUserData = async () => {
    try {
      const userId = await AsyncStorage.getItem('userId');
      if (!userId) {
        showError('User Not Found');
        return;
      }
      const response = await fetch(`${API_BASE_URL}/api/users/userId/${userId}`);
      const result = await response.json();
      if (result.success) {
        setUserDetails(result.user);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const loadBalance = async () => {
    try {
      const savedBalance = await AsyncStorage.getItem('userBalance');
      if (savedBalance) {
        setCurrentBalance(parseFloat(savedBalance));
      }
    } catch (error) {
      console.error('Error loading balance:', error);
    }
  };

  const saveBalance = async (newBalance) => {
    try {
      await AsyncStorage.setItem('userBalance', newBalance.toString());
      setCurrentBalance(newBalance);
    } catch (error) {
      console.error('Error saving balance:', error);
    }
  };

  const validateAmount = () => {
    const amountValue = parseFloat(amount);
    if (isNaN(amountValue) || amountValue <= 0) {
      showError('Please Enter Valid Amount Which is greater Than 0');
      return false;
    }
    if (amountValue < 1000) {
      showError('Minimum Amount Must Be 1000..!');
      return false;
    }
    return true;
  };

  const handleDeposit = async () => {
    if (!validateAmount()) return;
    if (!userDetails) {
      showError('User Details Not Loaded');
      return;
    }

    const amountValue = parseFloat(amount);
    setLoading(true);

    const options = {
      description: 'Wallet Deposit',
      currency: 'INR',
      key: 'rzp_test_YekE7eIqQZaO9N',
      amount: amountValue * 100,
      name: 'Kuberx Financial PVT LTD',
      prefill: {
        email: userDetails.email || 'meetpatel692020@gmail.com',
        contact: userDetails.phone || '+91 9426389817',
        name: userDetails.name || 'User'
      },
      theme: { color: '#4f46e5' }
    };

    try {
      await RazorpayCheckout.open(options);

      const newBalance = currentBalance + amountValue; // add previous + new
      await saveBalance(newBalance);
      await updateBalanceOnServer(newBalance);

      showSuccess('Your Money Desposited Successfully');
      setAmount('');
    } catch (error) {
      showError('Your Money Was Not  Desposited Successfully');
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    if (!validateAmount()) return;

    const amountValue = parseFloat(amount);
    if (amountValue > currentBalance) {
      showSuccess('Insufficient Balance...!');
      return;
    }

    const newBalance = currentBalance - amountValue;
    await saveBalance(newBalance);
    await updateBalanceOnServer(newBalance);

    showSuccess('Your Money Is Withdraw successfully');
    setAmount('');
  };

  const updateBalanceOnServer = async (newBalance) => {
    try {
      const userId = await AsyncStorage.getItem('userId');
      if (!userId) return;
      await fetch(`${API_BASE_URL}/api/users/balance/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ balance: newBalance }),
      });
    } catch (error) {
      console.error('Error updating balance on server:', error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('AccountMain')}>
          <Text style={styles.backButtonText}>{'<'}</Text>
        </TouchableOpacity>
        <Text style={styles.mainTitle}>Fund Management</Text>
      </View>

      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Current Balance</Text>
        <Text style={styles.balanceAmount}>₹{currentBalance.toFixed(2)}</Text>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Enter Amount</Text>
        <TextInput
          placeholder='Enter amount (₹)'
          style={styles.inputField}
          value={amount}
          onChangeText={setAmount}
          keyboardType='numeric'
          placeholderTextColor='#666'
        />
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.actionButton, styles.depositButton]}
          onPress={handleDeposit}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Deposit</Text>}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.withdrawButton]}
          onPress={handleWithdraw}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Withdraw</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginTop: 20, marginBottom: 20 },
  backButton: { padding: 12, borderRadius: 25, backgroundColor: '#fff', elevation: 3 },
  backButtonText: { fontSize: 24, fontWeight: 'bold', color: '#4f46e5' },
  mainTitle: { fontSize: 24, fontWeight: 'bold', marginLeft: 40, color: '#1e293b' },
  balanceCard: { margin: 20, padding: 25, backgroundColor: '#4f46e5', borderRadius: 20, alignItems: 'center' },
  balanceLabel: { color: '#e0e7ff', fontSize: 16, marginBottom: 8 },
  balanceAmount: { color: '#fff', fontSize: 32, fontWeight: 'bold' },
  inputContainer: { margin: 20, backgroundColor: '#fff', borderRadius: 15, padding: 20 },
  inputLabel: { fontSize: 16, fontWeight: '600', color: '#374151', marginBottom: 12 },
  inputField: { borderWidth: 2, borderColor: '#e5e7eb', padding: 15, borderRadius: 12, fontSize: 18, backgroundColor: '#f9fafb', color: '#111827' },
  buttonContainer: { marginHorizontal: 20, gap: 15 },
  actionButton: { padding: 18, borderRadius: 15, alignItems: 'center', elevation: 5 },
  depositButton: { backgroundColor: '#10b981' },
  withdrawButton: { backgroundColor: '#ef4444' },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: '600' }
});

export default Fund;
