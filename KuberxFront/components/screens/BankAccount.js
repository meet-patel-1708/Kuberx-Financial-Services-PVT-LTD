import AsyncStorage from '@react-native-async-storage/async-storage';
import { useState } from 'react';
import {View, Text, StyleSheet, SafeAreaView, TouchableOpacity, TextInput, Alert} from 'react-native';

const API_BASE_URL = "http://<your-IP-address>:5000";
const BankAccount = ({navigation}) => {
    return (
        <SafeAreaView style={styles.container}>
            
        </SafeAreaView>
    )
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        marginTop: 70,
    },
    backButton: {
        padding: 10,
    },
    backButtonText: {
        fontSize: 30,
        fontWeight: 'bold',
    },
    mainTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginLeft: 70,
        marginTop: 10,
        marginBottom: 20,
    },
    detailsContainer: {
        marginHorizontal: 20,
        marginTop: 30,
        borderRadius: 20,
        padding: 20,
        backgroundColor: '#fff',
    },
    inputField:{
        borderWidth:2,
        borderColor:'#ccc',
        padding:10,
        margin:10,
        width:'110%',
        left:-25,
        borderRadius:25
    },
    passwordPolicy:{
        fontSize:16,
        color:'#666',width:300,
    },
    depositButton:{
        margin:20,
        backgroundColor:'lightblue',
        padding:15,
        borderRadius:10
    },
    depositButtonText:{
        textAlign:'center',
        textTransform:'uppercase'
    }
})

export default BankAccount;