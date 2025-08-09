import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ScrollView,
  Animated,
  Easing
} from 'react-native';
import RNFS from 'react-native-fs';
import FileViewer from 'react-native-file-viewer';
import { useToast } from '../toastMessage';

const API_BASE_URL = "http://192.168.0.105:5000";

const AnimatedDetailRow = ({ label, value, index }) => {
  const slideAnim = useRef(new Animated.Value(50)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const {
    showSuccess,
    showError,
    showWarning,
    showInfo,
    ToastComponent
  } = useToast();
  useEffect(() => {
    const delay = index * 150; // Stagger animation for each row

    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 600,
        delay,
        easing: Easing.out(Easing.back(1.1)),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.animatedRow,
        {
          opacity: fadeAnim,
          transform: [
            { translateY: slideAnim },
            { scale: scaleAnim }
          ],
        },
      ]}
    >
      <View style={styles.row}>
        <Text style={styles.label}>{label}:</Text>
        <View style={styles.valueContainer}>
          <Text style={styles.value}>{value}</Text>
          <View style={styles.valueBorder} />
        </View>
      </View>
    </Animated.View>
  );
};

const PersonalDetails = ({ navigation }) => {
  const navigateToBack = () => {
    navigation.navigate('AccountMain');
  };

  const [userDetails, setUserDetails] = useState(null);
  const headerFadeAnim = useRef(new Animated.Value(0)).current;
  const headerSlideAnim = useRef(new Animated.Value(-50)).current;

  const fetchUserDetails = async () => {
    try {
      const userId = await AsyncStorage.getItem('userId');
      if (!userId) {
        showError('User Not Available');
        return;
      }
      const response = await fetch(`${API_BASE_URL}/api/users/userId/${userId}`);
      const result = await response.json();
      setUserDetails(result.user);
    } catch (error) {
      showError('Error Fetching User Details');
    }
  };

  const openPDF = async (pdfUri, fileName) => {
    try {
      const localFile = `${RNFS.DocumentDirectoryPath}/${fileName}`;
      const download = RNFS.downloadFile({
        fromUrl: pdfUri,
        toFile: localFile,
      });
      await download.promise;
      await FileViewer.open(localFile);
    } catch (error) {
      showError('Not Open PDF...!');
    }
  };

  useEffect(() => {
    fetchUserDetails();

    // Animate header
    Animated.parallel([
      Animated.timing(headerFadeAnim, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(headerSlideAnim, {
        toValue: 0,
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const renderDetails = () => {
    if (!userDetails) return null;

    const nomineeStatus =
      userDetails.Nominee && Object.keys(userDetails.Nominee).length > 0
        ? JSON.stringify(userDetails.Nominee)
        : 'false';

    let index = 0;
    const detailRows = [];

    Object.entries(userDetails).forEach(([key, value]) => {
      if (key === 'Nominee' && value.isNominee === 'false') {
        detailRows.push(
          <AnimatedDetailRow
            key={key}
            label="Nominee"
            value={nomineeStatus}
            index={index++}
          />
        );
        return;
      }

      if (typeof value !== 'object') {
        detailRows.push(
          <AnimatedDetailRow
            key={key}
            label={key}
            value={value}
            index={index++}
          />
        );
      }
    });

    return <View style={styles.detailsContainer}>{detailRows}</View>;
  };

  return (
    <SafeAreaView style={styles.container}>
      <Animated.View
        style={[
          styles.header,
          {
            opacity: headerFadeAnim,
            transform: [{ translateY: headerSlideAnim }],
          },
        ]}
      >
        <TouchableOpacity style={styles.backButton} onPress={navigateToBack}>
          <Text style={styles.backButtonText}>{'<'}</Text>
        </TouchableOpacity>
        <Text style={styles.mainTitle}>Personal Details</Text>
      </Animated.View>
      <ScrollView showsVerticalScrollIndicator={false}>
        {renderDetails()}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 10,
  },
  backButton: {
    padding: 12,
    borderRadius: 25,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  backButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4f46e5',
  },
  mainTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginLeft: 40,
    color: '#1e293b',
    letterSpacing: 0.5,
  },
  detailsContainer: {
    margin: 20,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    overflow: 'hidden',
  },
  animatedRow: {
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  row: {
    flexDirection: 'column',
    padding: 20,
    backgroundColor: '#ffffff',
  },
  label: {
    fontWeight: '600',
    fontSize: 14,
    color: '#64748b',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  valueContainer: {
    position: 'relative',
    paddingBottom: 8,
  },
  value: {
    fontSize: 16,
    color: '#1e293b',
    fontWeight: '500',
    lineHeight: 24,
  },
  valueBorder: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 3,
    width: '100%',
    backgroundColor: '#4f46e5',
    borderRadius: 2,
  },
  pdfButton: {
    backgroundColor: '#4f46e5',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  pdfButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
});
export default PersonalDetails;