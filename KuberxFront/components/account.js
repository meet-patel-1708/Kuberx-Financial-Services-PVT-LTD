import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  StatusBar,
  SafeAreaView,
  Image
} from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Screens
import PersonalDetails from './screens/PersonalDetails';
import BankAccount from "./screens/BankAccount";
import Funds from "./screens/Funds";
import ChangeTradingExperience from "./screens/changeTradingExperience";
import MarketStatus from "./screens/marketStatus";
import ChangePassword from "./screens/changePassword";

const Stack = createNativeStackNavigator();

function AccountMain({ navigation }) {
  const [loginToDesktop, setLoginToDesktop] = useState(false);
  const [notifications, setNotifications] = useState(false);

  const handleNavigation = (screenName) => {
    navigation.navigate(screenName);
  };

  const ProfileSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Profile</Text>
      <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigation('PersonalDetails')}>
        <Text style={styles.menuText}>Personal Details</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigation('BankAccount')}>
        <Text style={styles.menuText}>Bank Account</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigation('Funds')}>
        <Text style={styles.menuText}>Funds</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigation('ChangeTradingExperience')}>
        <Text style={styles.menuText}>Change trading experience</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigation('MarketStatus')}>
        <Text style={styles.menuText}>Market Status</Text>
      </TouchableOpacity>
    </View>
  );

  const SecuritySection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Security</Text>
      <View style={styles.menuItem}>
        <Text style={styles.menuText}>Login to desktop</Text>
        <Switch
          value={loginToDesktop}
          onValueChange={setLoginToDesktop}
          trackColor={{ false: '#E5E5EA', true: '#34C759' }}
          thumbColor="#FFFFFF"
        />
      </View>
      <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigation('ChangePassword')}>
        <Text style={styles.menuText}>Change Password</Text>
      </TouchableOpacity>
    </View>
  );

  const AppSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>App</Text>
      <View style={styles.menuItem}>
        <Text style={styles.menuText}>Notification</Text>
        <Switch
          value={notifications}
          onValueChange={setNotifications}
          trackColor={{ false: '#E5E5EA', true: '#34C759' }}
          thumbColor="#FFFFFF"
        />
      </View>
      <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigation('Login')}>
        <Text style={styles.menuText}>Log Out</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.profileIcon}>
            <Image source={require('../images/user.png')} style={styles.profilePhoto} />
          </View>
          <Text style={styles.headerTitle}>Account</Text>
        </View>
      </View>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <ProfileSection />
        <SecuritySection />
        <AppSection />
      </ScrollView>
    </SafeAreaView>
  );
}

// Stack navigator inside account.js
export default function AccountStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="AccountMain" component={AccountMain} options={{ headerShown: false }} />
      <Stack.Screen name="PersonalDetails" component={PersonalDetails} options={{ headerShown: false }} />
      <Stack.Screen name="BankAccount" component={BankAccount} options={{ headerShown: false }} />
      <Stack.Screen name="Funds" component={Funds} options={{ headerShown: false }} />
      <Stack.Screen name="ChangeTradingExperience" component={ChangeTradingExperience} options={{ headerShown: false }} />
      <Stack.Screen name="MarketStatus" component={MarketStatus} options={{ headerShown: false }} />
      <Stack.Screen name="ChangePassword" component={ChangePassword} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  profilePhoto: { height: 40, width: 40 },
  container: { flex: 1, backgroundColor: '#F2F2F7' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E5E5EA', top: 20 },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  profileIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#666', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  headerTitle: { fontSize: 24, fontWeight: '600', color: '#000' },
  content: { flex: 1, paddingHorizontal: 20 },
  section: { marginTop: 30 },
  sectionTitle: { fontSize: 20, fontWeight: '600', color: '#000', marginBottom: 15 },
  menuItem: { backgroundColor: '#E8E4F3', borderRadius: 12, paddingHorizontal: 20, paddingVertical: 18, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  menuText: { fontSize: 16, color: '#333', fontWeight: '500' }
});
