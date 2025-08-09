    import React, { useState, useEffect } from 'react';
    import {
    View,
    Text,
    StyleSheet,
    Dimensions,
    StatusBar,
    Animated,
    TextInput,
    TouchableOpacity,
    Image
    } from 'react-native';
    import { LinearGradient } from 'react-native-linear-gradient'; // or react-native-linear-gradient

    const { width, height } = Dimensions.get('window');
    // Main App Component
    const welcome = ({navigation}) => {
    const [showSplash, setShowSplash] = useState(true);
    const fadeAnim = new Animated.Value(0);
    const scaleAnim = new Animated.Value(0.8);

    useEffect(() => {
        // Animate splash screen
        Animated.parallel([
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
            toValue: 1,
            tension: 50,
            friction: 3,
            useNativeDriver: true,
        }),
        ]).start();

        // Hide splash screen after 3 seconds
        const timer = setTimeout(() => {
        Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
        }).start(() => {
            navigation.navigate('Login');
        });
        }, 3000);

        return () => clearTimeout(timer);
    }, []);

    if (!showSplash) {
        return <></>;
    }

    return (
        <LinearGradient
        colors={['#E8E8E8', '#F5F5F5']}
        style={styles.container}
        >
        <StatusBar barStyle="dark-content" />
        
        <Animated.View 
            style={[
            styles.splashContent,
            {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
            }
            ]}
        >
            <Image source={require('../images/logo.png')} style={styles.logo} />
            
            <Text style={styles.title}>KUBER</Text>
            
            <View style={styles.servicesContainer}>
            <Text style={styles.serviceText}>Stock</Text>
            <Text style={styles.serviceText}>Mutual Fund</Text>
            <Text style={styles.serviceText}>Trading</Text>
            </View>
            
            <Text style={styles.registerText}>
            REGISTER NUMBER: 252VXHHVC552
            </Text>
            
            <Image source={require('../images/candlestick.png')} style={styles.candleStickImage}/>
        </Animated.View>
        </LinearGradient>
    );
    };

    const styles = StyleSheet.create({
splashContent: {
    flex: 1,
    justifyContent: 'center', // Centers logo section vertically
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 20,
},

candleStickImage: {
    position: 'absolute',
    bottom: -10,              // Fix to bottom
    left: 0,
    right: 0,
    resizeMode: 'contain',
    width: 400,
    height: 200,            // Adjust based on image size
},
    logo:{
        height:100,
        width:100
    },
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconContainer: {
        marginBottom: 30,
    },
    petalContainer: {
        position: 'relative',
        width: 100,
        height: 100,
    },
    petal: {
        position: 'absolute',
        width: 40,
        height: 60,
        borderRadius: 20,
    },
    petal1: {
        backgroundColor: '#8B5FBF',
        top: 0,
        left: 30,
        transform: [{ rotate: '0deg' }],
    },
    petal2: {
        backgroundColor: '#A478D4',
        top: 15,
        left: 50,
        transform: [{ rotate: '45deg' }],
    },
    petal3: {
        backgroundColor: '#B894E8',
        top: 35,
        left: 45,
        transform: [{ rotate: '90deg' }],
    },
    petal4: {
        backgroundColor: '#A478D4',
        top: 35,
        left: 15,
        transform: [{ rotate: '135deg' }],
    },
    petal5: {
        backgroundColor: '#9D6FCC',
        top: 15,
        left: 10,
        transform: [{ rotate: '180deg' }],
    },
    title: {
        fontSize: 48,
        fontWeight: 'bold',
        color: '#2C3E87',
        marginBottom: 30,
        letterSpacing: 2,
    },
    servicesContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '80%',
        marginBottom: 20,
    },
    serviceText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#2C3E87',
    },
    registerText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#2C3E87',
        marginBottom: 40,
        letterSpacing: 1,
    },
    chartContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        height: 150,
        width: '90%',
        paddingHorizontal: 20,
        justifyContent: 'space-between',
    },
    candleContainer: {
        alignItems: 'center',
        justifyContent: 'flex-end',
        height: '100%',
    },
    wick: {
        width: 2,
        minHeight: 1,
    },
    candleBody: {
        width: 12,
        minHeight: 4,
    },
    // Login Screen Styles
    loginContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loginContent: {
        width: '85%',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 20,
        padding: 30,
        shadowColor: '#000',
        shadowOffset: {
        width: 0,
        height: 10,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    loginTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#fff',
        marginTop: 20,
        marginBottom: 10,
    },
    loginSubtitle: {
        fontSize: 16,
        color: '#B8C6DB',
        marginBottom: 30,
    },
    inputContainer: {
        width: '100%',
        marginBottom: 20,
    },
    input: {
        width: '100%',
        height: 50,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: 25,
        paddingHorizontal: 20,
        marginBottom: 15,
        color: '#fff',
        fontSize: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    loginButton: {
        width: '100%',
        height: 50,
        backgroundColor: '#fff',
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: {
        width: 0,
        height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    loginButtonText: {
        color: '#667eea',
        fontSize: 18,
        fontWeight: 'bold',
    },
    forgotPassword: {
        marginBottom: 20,
    },
    forgotPasswordText: {
        color: '#B8C6DB',
        fontSize: 14,
    },
    signupContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    signupText: {
        color: '#B8C6DB',
        fontSize: 14,
    },
    signupLink: {
        color: '#fff',
        fontSize: 14,
        fontWeight: 'bold',
    },
    });

    export default welcome;