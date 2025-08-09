import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  Animated, 
  StyleSheet, 
  TouchableOpacity,
  Dimensions
} from 'react-native';

const { width } = Dimensions.get('window');

const ToastMessage = ({ 
  visible, 
  message, 
  type = 'success', // 'success', 'error', 'warning', 'info'
  duration = 3000,
  onHide,
  position = 'top' // 'top', 'bottom', 'center'
}) => {
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(-100));

  useEffect(() => {
    if (visible) {
      showToast();
      const timer = setTimeout(() => {
        hideToast();
      }, duration);

      return () => clearTimeout(timer);
    } else {
      hideToast();
    }
  }, [visible]);

  const showToast = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const hideToast = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: position === 'bottom' ? 100 : -100,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (onHide) onHide();
    });
  };

  const getToastStyle = () => {
    switch (type) {
      case 'success':
        return styles.successToast;
      case 'error':
        return styles.errorToast;
      case 'warning':
        return styles.warningToast;
      case 'info':
        return styles.infoToast;
      default:
        return styles.successToast;
    }
  };

  const getPositionStyle = () => {
    switch (position) {
      case 'top':
        return { top: 50 };
      case 'bottom':
        return { bottom: 50 };
      case 'center':
        return { top: '50%', transform: [{ translateY: -25 }] };
      default:
        return { top: 50 };
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'success':
        return '✓';
      case 'error':
        return '✕';
      case 'warning':
        return '⚠';
      case 'info':
        return 'ⓘ';
      default:
        return '✓';
    }
  };

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.toastContainer,
        getPositionStyle(),
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={hideToast}
        style={[styles.toast, getToastStyle()]}
      >
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>{getIcon()}</Text>
        </View>
        <Text style={styles.message}>{message}</Text>
        <TouchableOpacity onPress={hideToast} style={styles.closeButton}>
          <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
};

// Custom Hook for easy toast usage
export const useToast = () => {
  const [toastConfig, setToastConfig] = useState({
    visible: false,
    message: '',
    type: 'success',
    duration: 3000,
    position: 'top'
  });

  const showToast = (message, type = 'success', duration = 3000, position = 'top') => {
    setToastConfig({
      visible: true,
      message,
      type,
      duration,
      position
    });
  };

  const hideToast = () => {
    setToastConfig(prev => ({ ...prev, visible: false }));
  };

  const showSuccess = (message, duration, position) => 
    showToast(message, 'success', duration, position);
  
  const showError = (message, duration, position) => 
    showToast(message, 'error', duration, position);
  
  const showWarning = (message, duration, position) => 
    showToast(message, 'warning', duration, position);
  
  const showInfo = (message, duration, position) => 
    showToast(message, 'info', duration, position);

  return {
    toastConfig,
    showToast,
    hideToast,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    ToastComponent: () => (
      <ToastMessage
        {...toastConfig}
        onHide={hideToast}
      />
    )
  };
};

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
    paddingHorizontal: 16,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    minWidth: width * 0.8,
    maxWidth: width * 0.9,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  successToast: {
    backgroundColor: '#10b981',
    borderLeftWidth: 4,
    borderLeftColor: '#059669',
  },
  errorToast: {
    backgroundColor: '#ef4444',
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
  },
  warningToast: {
    backgroundColor: '#f59e0b',
    borderLeftWidth: 4,
    borderLeftColor: '#d97706',
  },
  infoToast: {
    backgroundColor: '#3b82f6',
    borderLeftWidth: 4,
    borderLeftColor: '#2563eb',
  },
  iconContainer: {
    marginRight: 12,
  },
  icon: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  message: {
    flex: 1,
    fontSize: 15,
    color: 'white',
    fontWeight: '500',
    lineHeight: 20,
  },
  closeButton: {
    marginLeft: 12,
    padding: 4,
  },
  closeButtonText: {
    fontSize: 16,
    color: 'white',
    fontWeight: 'bold',
    opacity: 0.8,
  },
});

export default ToastMessage;