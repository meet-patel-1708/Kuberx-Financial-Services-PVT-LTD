import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, Button } from 'react-native';
import { RadioButton } from 'react-native-paper';
import { useToast } from '../toastMessage';

const API_BASE_URL = "http://192.168.0.105:5000";

const ChangeTradingExperience = () => {
    const [selectedExperience, setSelectedExperience] = useState('');

    const tradingExperience = [
        {
            key: 'tradingExperience',
            label: 'Trading Experience *',
            option: [
                { label: 'No Experience', value: 'No Experience' },
                { label: 'Less than 1 Year', value: 'Less than 1 Year' },
                { label: '1-3 Years', value: '1-3 Years' },
                { label: 'More than 3 Years', value: 'More than 3 Years' }
            ]
        }
    ];
    const {
        showSuccess,
        showError,
        showWarning,
        showInfo,
        ToastComponent
    } = useToast();
    const updateTradingExperience = async () => {
        if (!selectedExperience) {
            showError('Please Select Any Experience');
            return;
        }

        try {
            const userId = await AsyncStorage.getItem('userId');
            if (!userId) {
                showError('User id is not available');
                return;
            }

            const response = await fetch(`${API_BASE_URL}/api/users/${userId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ TradingExperience: selectedExperience })
            });

            const result = await response.json();

            if (result.success) {
                showSuccess('Successfully updated trading experience');
            } else {
                showError('Trading Exprience is not updated sucessfully');
            }
        } catch (error) {
            console.error('Update error:', error);
            showError('Something Went Wrong');
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>{tradingExperience[0].label}</Text>
            <RadioButton.Group
                onValueChange={newValue => setSelectedExperience(newValue)}
                value={selectedExperience}
            >
                {tradingExperience[0].option.map((item) => (
                    <View key={item.value} style={styles.radioContainer}>
                        <RadioButton value={item.value} />
                        <Text style={styles.radioLabel}>{item.label}</Text>
                    </View>
                ))}
            </RadioButton.Group>

            {/* Submit Button */}
            <View style={styles.buttonContainer}>
                <Button title="Update Experience" onPress={updateTradingExperience} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        padding: 20,
        marginTop: 70,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 10,
    },
    radioContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    radioLabel: {
        fontSize: 16,
    },
    buttonContainer: {
        marginTop: 20,
    }
});

export default ChangeTradingExperience;
