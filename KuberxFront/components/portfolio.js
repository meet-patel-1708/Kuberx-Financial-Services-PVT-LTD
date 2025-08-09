import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useState, useEffect } from 'react';
import {
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView
} from 'react-native';

const API_BASE_URL = "http://192.168.0.105:5000";

const Holdings = () => {
  const [investModalVisible, setInvestModalVisible] = useState(true);
  const [portfolioData, setPortfolioData] = useState(null);

  const investButton = () => {
    setInvestModalVisible(!investModalVisible);
  };

  const fetchProtfolioStock = async () => {
    try {
      const userId = await AsyncStorage.getItem('userId');
      const response = await fetch(`${API_BASE_URL}/api/transactions/portfolio/${userId}`);
      const result = await response.json();

      if (result.success) {
        setPortfolioData(result.data);
      } else {
        console.error('Failed to load portfolio data:', result.message);
      }
    } catch (err) {
      console.error('Error fetching portfolio:', err);
    }
  };

  useEffect(() => {
    fetchProtfolioStock();
  }, []);

  return (
    <ScrollView style={styles.tabContent}>
      <TouchableOpacity onPress={investButton} style={styles.chevronButton}>
        <Text style={styles.chevronText}>{investModalVisible ? '∨' : '∧'}</Text>
      </TouchableOpacity>

      {investModalVisible && (
        <View style={styles.invest}>
          <View style={styles.investedModal}>
            <View style={styles.investedValueModal}>
              <Text style={styles.investedValueModalTitle}>Invested Value</Text>
              <Text style={styles.investedValueMoney}>
                {portfolioData?.totalInvested !=null
                  ? portfolioData.totalInvested.toLocaleString('en-IN', {
                      style: 'currency',
                      currency: 'INR'
                    })
                  : 'Loading...'}
              </Text>
            </View>
          </View>

          <View style={styles.CurrentModal}>
            <View style={styles.CurrentValueModal}>
              <Text style={styles.CurrentValueModalTitle}>Current Value</Text>
              <Text style={styles.CurrentValueModalMoney}>
                {portfolioData?.currentValue !=null
                  ? portfolioData.currentValue.toLocaleString('en-IN', {
                      style: 'currency',
                      currency: 'INR'
                    })
                  : 'Loading...'}
              </Text>
            </View>
            <View style={styles.NetPNLModal}>
              <Text style={styles.NetPNLModalTitle}>Net P&L</Text>
              <Text
                style={[
                  styles.NetPNLModalMoney,
                  {
                    color:
                      portfolioData?.profitLoss < 0 ? 'red' : 'green'
                  }
                ]}
              >
                {portfolioData?.profitLoss !=null
                  ? `${portfolioData.profitLoss.toLocaleString('en-IN', {
                      style: 'currency',
                      currency: 'INR'
                    })} (${portfolioData.profitLossPercent}%)`
                  : 'Loading...'}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Optional: Map through portfolioData.holdings and render each stock */}
      {portfolioData?.holdings?.map((item, index) => (
        <View key={index} style={styles.stockCard}>
          <View style={styles.upperRow}>
            <View style={styles.leftSide}>
              <Text style={styles.qtyText}>Qty. {item.quantity}</Text>
              <Text style={styles.avgText}>Avg. {item.price}</Text>
            </View>
            <View style={styles.rightSide}>
              <Text style={styles.changeText}>--%</Text>
            </View>
          </View>

          <View style={styles.middleRow}>
            <Text style={styles.stockName}>{item.stockName}</Text>
            <Text style={styles.gainLoss}>--</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.bottomRow}>
            <Text style={styles.investedText}>
              Invested ₹{(item.price * item.quantity)}
            </Text>
            <Text style={styles.ltpText}>
              LTP ₹{item.ltp || item.price} (--)
            </Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  tabContent: {
    flex: 1,
    backgroundColor: '#f7f7f7'
  },
  chevronButton: {
    alignSelf: 'flex-end',
    padding: 10,
    marginRight: 15
  },
  chevronText: {
    fontWeight: 'bold',
    fontSize: 15
  },
  invest: {
    backgroundColor: '#ddcbf7',
    padding: 10,
    margin: 20,
    borderRadius: 10,
    top:50
  },
  investedModal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomColor: 'purple',
    borderBottomWidth: 1,
    marginBottom: 10
  },
  investedValueModal: {
    marginBottom: 20,
    marginTop: 10
  },
  investedValueModalTitle: {
    fontWeight: 'bold'
  },
  investedValueMoney: {
    color: 'green',
    fontWeight: 'bold'
  },
  ScoreModal: {
    borderColor: 'green',
    borderWidth: 1,
    padding: 10,
    borderRadius: 10,
    height: 55,
    justifyContent: 'center'
  },
  ScoreModalTitle: {
    fontWeight: 'bold'
  },
  ScoreModalScore: {
    color: 'green',
    fontWeight: 'bold'
  },
  CurrentModal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10
  },
  CurrentValueModal: {
    margin: 10
  },
  CurrentValueModalTitle: {
    fontWeight: 'bold'
  },
  CurrentValueModalMoney: {
    fontWeight: 'bold'
  },
  NetPNLModal: {
    margin: 10
  },
  NetPNLModalTitle: {
    fontWeight: 'bold'
  },
  NetPNLModalMoney: {
    fontWeight: 'bold'
  },
  stockCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 15,
    marginVertical: 10,
    marginHorizontal: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2
  },
  upperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5
  },
  leftSide: {
    flexDirection: 'row'
  },
  qtyText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000'
  },
  avgText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 15
  },
  changeText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: 'green'
  },
  middleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10
  },
  stockName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000'
  },
  gainLoss: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'green'
  },
  divider: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginVertical: 10
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  investedText: {
    fontSize: 14,
    color: '#333'
  },
  ltpText: {
    fontSize: 14,
    color: '#333'
  }
});

export default Holdings;
