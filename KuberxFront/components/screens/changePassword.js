import AsyncStorage from '@react-native-async-storage/async-storage';
import { useState } from 'react';
import {View, Text, StyleSheet, SafeAreaView, TouchableOpacity, TextInput, Alert} from 'react-native';
import { useToast } from '../toastMessage';

const API_BASE_URL = "http://192.168.0.105:5000";
const ChangePassword = ({navigation}) => {
    const navigateToBack = () => {
        navigation.navigate('AccountMain');
    }
    const [oldPassword,setOldPassword] = useState('');
    const [NewPassword,setNewPassword] = useState('');
    const [ConfirmPassword,setConfirmPassword] = useState('');
    const { 
    showSuccess, 
    showError, 
    showWarning, 
    showInfo, 
    ToastComponent 
  } = useToast();
    const updatePassword =async () =>{
        const userId = await AsyncStorage.getItem('userId');
        if(!userId){
            showError('User ID Is Not Avaliable')
        }
        const response = await fetch(`${API_BASE_URL}/api/users/password/${userId}`,{
            method:'PUT',
            headers:{
                'Content-type':'application/json'
            },
            body:JSON.stringify(ConfirmPassword)
        })
        const result = await response.json();
        if(result.success){
            showSuccess('Password Updated Successfully');
        }
        else{
            showError('Passsword is not updated sucessfully');
        }
    }
    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={navigateToBack}>
                    <Text style={styles.backButtonText}>{'<'}</Text>
                </TouchableOpacity>
                <Text style={styles.mainTitle}>Chnage Password</Text>
            </View>
            
            <View style={styles.detailsContainer}>
                <TextInput
                    placeholder='OLD PASSWORD'
                    style={styles.inputField}
                    onChangeText={(data)=>setOldPasword(data)}
                    placeholderTextColor='black'
                    
                />
                <TextInput
                    placeholder='NEW PASSWORD'
                    style={styles.inputField}
                    onChangeText={(data)=>setNewPassword(data)}
                    placeholderTextColor='black'
                />
                <TextInput
                    placeholder='CONFIRM PASSWORD'
                    style={styles.inputField}
                    onChangeText={(data)=>setConfirmPassword(data)}
                    placeholderTextColor='black'
                />
                <Text style={styles.passwordPolicy}>Your Password must have 8 to 16 charactr 1 uppercase letter and 1 lowercase letter and 1 number and 1 special charaters(!,@,#,$,%,^,&,*)</Text>
            </View>
                <TouchableOpacity style={styles.depositButton}>
                    <Text style={styles.depositButtonText}>Change Password</Text>
                </TouchableOpacity>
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

export default ChangePassword;