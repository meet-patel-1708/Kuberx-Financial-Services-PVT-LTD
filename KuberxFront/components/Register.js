import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Alert,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    SafeAreaView
} from 'react-native';
import { useToast } from './toastMessage';
const Register = ({ navigation }) => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        mobile: ''
    });
    const [loading, setLoading] = useState(false);
    const [agreedToTerms, setAgreedToTerms] = useState(false);
    const [agreedToEKYC, setAgreedToEKYC] = useState(false);

    const {
        showSuccess,
        showError,
        showWarning,
        showInfo,
        ToastComponent
    } = useToast();
    const validateEmail = (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    const validateMobile = (mobile) => {
        const mobileRegex = /^[6-9]\d{9}$/;
        return mobileRegex.test(mobile);
    };

    const validateForm = () => {
        if (!formData.name.trim()) {
            showError('Please Enter Your Name');
            return false;
        }

        if (!formData.email.trim()) {
            showError('Please Enter Your Email');
            return false;
        }

        if (!validateEmail(formData.email)) {
            showError('Please Enter Your Valid Email');
            return false;
        }

        if (!formData.mobile.trim()) {
            showError('Please Enter Your Mobile Number');
            return false;
        }

        if (!validateMobile(formData.mobile)) {
            showError('Please Enter Your Valid Mobile Number');
            return false;
        }

        if (!agreedToTerms) {
            showError('Please Select Trems And Condition');
            return false;
        }

        if (!agreedToEKYC) {
            showError('Please Select Agree To EKYC');
            return false;
        }

        return true;
    };

    const generateUserId = async () => {
        try {
            const response = await fetch('http://192.168.0.115:5000/generate-userid', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
            });

            const data = await response.json();
            if (data.success) {
                return data.userId;
            } else {
                throw new Error(data.message || 'Failed to generate user ID');
            }
        } catch (error) {
            console.error('Error generating user ID:', error);
            throw error;
        }
    };

    const sendUserIdEmail = async (userId) => {
        try {
            const response = await fetch('http://192.168.0.115:5000/send-userID', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userId: userId,
                    email: formData.email,
                    name: formData.name,
                }),
            });

            const data = await response.json();
            if (!data.success) {
                throw new Error(data.message || 'Failed to send user ID email');
            }
        } catch (error) {
            console.error('Error sending user ID email:', error);
            throw error;
        }
    };

    const handleContinue = async () => {
        if (!validateForm()) return;

        setLoading(true);

        try {
            // Step 1: Generate User ID
            console.log('Generating user ID...');
            const userId = await generateUserId();
            console.log('Generated user ID:', userId);

            // Step 2: Send User ID via email
            console.log('Sending user ID email...');
            await sendUserIdEmail(userId);

            // Step 3: Show success message
            showSuccess(`Registration successful! User ID: ${userId}\nEmail sent to ${formData.email}`, 5000);
            setTimeout(() => {
                setFormData({ name: '', email: '', mobile: '' });
                setAgreedToTerms(false);
                setAgreedToEKYC(false);
            }, 2000);
        } catch (error) {
            console.error('Registration error:', error);
            showError(error.message || 'Registration failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (field, value) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));

        if (formData.email && formData.mobile && formData.name) {
            navigation.navigate('AdditionalDetails');
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                style={styles.keyboardContainer}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                    <View style={styles.content}>
                        {/* Header */}
                        <View style={styles.header}>
                            <Text style={styles.title}>Signup / Login</Text>
                            <Text style={styles.subtitle}>Or track your existing application</Text>
                        </View>

                        {/* Form Fields */}
                        <View style={styles.form}>
                            {/* Name Input */}
                            <View style={styles.inputSection}>
                                <Text style={styles.label}>Full Name <Text style={styles.required}>*</Text></Text>
                                <TextInput
                                    style={styles.input}
                                    value={formData.name}
                                    onChangeText={(value) => handleInputChange('name', value)}
                                    placeholder="Enter your full name"
                                    placeholderTextColor="#999"
                                    autoCapitalize="words"
                                />
                            </View>

                            {/* Email Input */}
                            <View style={styles.inputSection}>
                                <Text style={styles.label}>Email Address <Text style={styles.required}>*</Text></Text>
                                <TextInput
                                    style={styles.input}
                                    value={formData.email}
                                    onChangeText={(value) => handleInputChange('email', value)}
                                    placeholder="Enter your email address"
                                    placeholderTextColor="#999"
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                />
                            </View>

                            {/* Mobile Input */}
                            <View style={styles.inputSection}>
                                <Text style={styles.label}>Mobile Number <Text style={styles.required}>*</Text></Text>
                                <TextInput
                                    style={styles.input}
                                    value={formData.mobile}
                                    onChangeText={(value) => handleInputChange('mobile', value)}
                                    placeholder="Enter your mobile number"
                                    placeholderTextColor="#999"
                                    keyboardType="numeric"
                                    maxLength={10}
                                />
                            </View>
                        </View>

                        {/* Continue Button */}
                        <TouchableOpacity
                            style={[styles.continueButton, loading && styles.disabledButton]}
                            onPress={handleContinue}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="white" size="small" />
                            ) : (
                                <Text style={styles.continueButtonText}>Continue</Text>
                            )}
                        </TouchableOpacity>

                        {/* Terms and Conditions */}
                        <View style={styles.termsContainer}>
                            <TouchableOpacity
                                style={styles.checkboxContainer}
                                onPress={() => setAgreedToTerms(!agreedToTerms)}
                            >
                                <View style={[styles.checkbox, agreedToTerms && styles.checkedBox]}>
                                    {agreedToTerms && <Text style={styles.checkmark}>✓</Text>}
                                </View>
                                <Text style={styles.termsText}>
                                    Authorize Alice Blue Financial Services Pvt Ltd to contact me through various
                                    channels regarding updates in compliance, trading, and new product launches &
                                    services. This consent supersedes any DND/DNC/NDNC I/we may have.
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.checkboxContainer}
                                onPress={() => setAgreedToEKYC(!agreedToEKYC)}
                            >
                                <View style={[styles.checkbox, agreedToEKYC && styles.checkedBox]}>
                                    {agreedToEKYC && <Text style={styles.checkmark}>✓</Text>}
                                </View>
                                <Text style={styles.termsText}>
                                    By submitting the form, you agree to open an account with Alice Blue
                                    Financial Services Private Limited in EKYC mode.
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f9fa',
    },
    keyboardContainer: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    content: {
        padding: 20,
        paddingTop: 40,
    },
    header: {
        marginBottom: 40,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#4a5c6a',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: '#333',
        fontWeight: '500',
    },
    form: {
        marginBottom: 30,
    },
    inputSection: {
        marginBottom: 24,
    },
    label: {
        fontSize: 16,
        color: '#4a5c6a',
        fontWeight: '600',
        marginBottom: 8,
    },
    required: {
        color: '#e74c3c',
    },
    input: {
        borderBottomWidth: 1,
        borderBottomColor: '#ddd',
        paddingVertical: 12,
        paddingHorizontal: 0,
        fontSize: 16,
        color: '#333',
        backgroundColor: 'transparent',
    },
    continueButton: {
        backgroundColor: '#c8d6e5',
        paddingVertical: 16,
        borderRadius: 8,
        alignItems: 'center',
        marginBottom: 30,
    },
    continueButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#4a5c6a',
    },
    disabledButton: {
        opacity: 0.6,
    },
    termsContainer: {
        marginTop: 20,
    },
    checkboxContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    checkbox: {
        width: 20,
        height: 20,
        borderWidth: 2,
        borderColor: '#ddd',
        marginRight: 12,
        marginTop: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkedBox: {
        backgroundColor: '#4a5c6a',
        borderColor: '#4a5c6a',
    },
    checkmark: {
        color: 'white',
        fontSize: 12,
        fontWeight: 'bold',
    },
    termsText: {
        flex: 1,
        fontSize: 14,
        color: '#333',
        lineHeight: 20,
    },
});

export default Register;