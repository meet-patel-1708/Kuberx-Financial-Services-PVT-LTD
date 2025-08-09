// screens/Login.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import {
  ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity,
  View, Image, TextInput, Alert
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import ReactNativeBiometrics, { BiometryTypes } from 'react-native-biometrics';
import { useToast } from './toastMessage';

const API_BASE_URL = "http://192.168.0.105:5000";
const rnBiometrics = new ReactNativeBiometrics();

const Login = ({ navigation }) => {
  const [userID, setUserID] = useState('');
  const [password, setPassword] = useState('');
  const pass = "12345";
  const [biometricType, setBiometricType] = useState(null);
  const [isBiometricAvailable, setIsBiometricAvailable] = useState(false);

  const { 
    showSuccess, 
    showError, 
    showWarning, 
    showInfo, 
    ToastComponent 
  } = useToast();
  const checkBiometric = async () => {
    try {
      const resultObj = await rnBiometrics.isSensorAvailable();
      console.log('Full result:', resultObj);
      const { available, biometryType, error } = resultObj;

      if (available && (biometryType === BiometryTypes.TouchID || 
                        biometryType === BiometryTypes.FaceID || 
                        biometryType === BiometryTypes.Biometrics)) {
        setIsBiometricAvailable(true);
        
        if (biometryType === BiometryTypes.TouchID) {
          setBiometricType('TouchID');
        } else if (biometryType === BiometryTypes.FaceID) {
          setBiometricType('FaceID');
        } else if (biometryType === BiometryTypes.Biometrics) {
          setBiometricType('Biometrics');
        }
      } else {
        setIsBiometricAvailable(false);
        console.log('Biometrics not available:', error);
      }
    } catch (error) {
      console.log('Error during biometrics check:', error);
      setIsBiometricAvailable(false);
    }
  };

  const authenticateWithBiometric = async () => {
    try {
      const resultObj = await rnBiometrics.simplePrompt({
        promptMessage: `Authenticate with ${biometricType}`,
        fallbackPromptMessage: 'Use device credentials',
      });
      
      const { success } = resultObj;
      if (success) {
        // Check if user has previously logged in and stored credentials
        const storedUserId = await AsyncStorage.getItem('userId');
        if (storedUserId) {
          showSuccess('BioMetric Auth Successfully')
          navigation.navigate('Home');
          return true;
        } else {
          showWarning('First To login with user id and password to enable biomtric.')
          return false;
        }
      } else {
        return false;
      }
    } catch (error) {
      console.log('Biometric authentication error:', error);
      return false;
    }
  };

  const loginWithCredentials = async () => {
    if (!userID || !password) {
      showError('Enter User Name And Password');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/users/userId/${userID}`);
      const data = await response.json();
      
      if (!data.success) {
        showError('User Not Found');
        return;
      }
      
      const userFromDb = data.user;
      if (userFromDb.UserID === userID && pass === password) {
        // Save user credentials for future biometric authentication
        await AsyncStorage.setItem('userId', userFromDb.UserID);
        
        showSuccess('Login Successfully');
        navigation.navigate('Home');
      } else {
        showError('Please Enter valid username and password');
      }
    } catch (error) {
      console.error('Login error:', error);
      showError('Something went wrong');
    }
  };

  // Enhanced login handler that tries biometric first, then falls back to credentials
  const handleLogin = async () => {
  // 1️⃣ If biometric is available
  if (isBiometricAvailable) {
    const storedUserId = await AsyncStorage.getItem('userId');

    // Only try biometric if we have a stored user ID
    if (storedUserId) {
      const biometricSuccess = await authenticateWithBiometric();
      if (biometricSuccess) {
        return; // ✅ Biometric worked, go to Home inside authenticateWithBiometric
      }
      // ❌ Biometric failed → go to credentials
      showError('Biometric Auth! Failed  Please Login With Credentials')
    }
  }

  // 2️⃣ Fall back to credential login
  if (!userID || !password) {
    showError('Please Enter User ID And Passeword');
    return;
  }

  await loginWithCredentials();
};


  useEffect(() => {
    checkBiometric();
  }, []);
  
  const handleRegisterNavigation = () => {
    navigation.navigate('Register');
  };
  
  return (
    <LinearGradient colors={['#ffffff', '#f0f0ff', '#e8e4ff']} style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="dark-content" />
      <View style={styles.header}>
        <TouchableOpacity>
          <Text>Switch User?</Text>
        </TouchableOpacity>
        <Image source={require('../images/logo.png')} style={styles.logo} />
      </View>

      <View style={styles.formContainer}>
        {/* Show biometric status */}
        {isBiometricAvailable && (
          <View style={styles.biometricInfo}>
            <Text style={styles.biometricText}>
              🔒 {biometricType} authentication available
            </Text>
          </View>
        )}

        <Text>User ID</Text>
        <TextInput
          style={styles.input}
          placeholder='User ID'
          placeholderTextColor={"#AAAAAA"}
          value={userID}
          onChangeText={(text) => setUserID(text)}
        />
        <Text>Password</Text>
        <TextInput
          style={styles.input}
          placeholder='Password'
          secureTextEntry
          placeholderTextColor={"#AAAAAA"}
          value={password}
          onChangeText={(text) => setPassword(text)}
        />

        <TouchableOpacity style={styles.forgotPasswordContainer}>
          <Text style={styles.forgotPassword}>Forget Password?</Text>
        </TouchableOpacity>

        {/* Enhanced Login Button */}
        <TouchableOpacity onPress={handleLogin}>
          <LinearGradient colors={['#7952ff', '#6030e0']} style={styles.loginButton}>
            <View style={styles.loginButtonContent}>
              <Text style={styles.loginButtonText}>
                {isBiometricAvailable ? `Login with ${biometricType} or Credentials` : 'Login'}
              </Text>
              {isBiometricAvailable && (
                <Text style={styles.biometricIcon}>
                  {biometricType === 'TouchID' ? '👆' : 
                   biometricType === 'FaceID' ? '😊' : '🔒'}
                </Text>
              )}
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Quick Biometric Login Button (if available and user has logged in before) */}
        {isBiometricAvailable && (
          <TouchableOpacity 
            style={styles.biometricOnlyButton}
            onPress={authenticateWithBiometric}
          >
            <Text style={styles.biometricOnlyText}>
              Quick {biometricType} Login
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.createAccountContainer} onPress={handleRegisterNavigation}>
          <Text style={styles.createAccount}>Account Open Click Here?</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.regiNo}>REGISTER NUMBER: 252VXHHVC552</Text>
    </LinearGradient>
  );
};

export default Login;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 25,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 40,
    width: '100%',
  },
  logo: {
    width: 50,
    height: 50,
    resizeMode: 'contain',
  },
  formContainer: {
    width: '100%',
    marginTop: 100,
  },
  biometricInfo: {
    backgroundColor: 'rgba(121, 82, 255, 0.1)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    alignItems: 'center',
  },
  biometricText: {
    color: '#7952ff',
    fontSize: 14,
    fontWeight: '500',
  },
  input: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 15,
    marginBottom: 16,
    fontSize: 16,
    elevation: 2,
    color: 'black',
  },
  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    marginTop: -8,
    marginBottom: 20,
  },
  forgotPassword: {
    color: '#333',
    fontSize: 14,
  },
  loginButton: {
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 10,
  },
  loginButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
    marginRight: 8,
  },
  biometricIcon: {
    fontSize: 18,
  },
  biometricOnlyButton: {
    borderWidth: 2,
    borderColor: '#7952ff',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginTop: 10,
    backgroundColor: 'rgba(121, 82, 255, 0.05)',
  },
  biometricOnlyText: {
    color: '#7952ff',
    fontWeight: '600',
    fontSize: 14,
  },
  createAccountContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  createAccount: {
    color: '#333',
    fontSize: 14,
  },
  regiNo: {
    fontSize: 12,
    position: 'absolute',
    bottom: 30,
    alignSelf: 'center',
    color: '#666',
  },
});