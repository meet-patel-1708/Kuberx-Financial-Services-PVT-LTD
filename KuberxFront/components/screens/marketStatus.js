import { useState } from 'react';
import {View, Text, StyleSheet, SafeAreaView, TouchableOpacity, TextInput, FlatList} from 'react-native';

const MarketStatus = ({navigation}) => {
    const navigateToBack = () => {
        navigation.navigate('AccountMain');
    }
    const day = new Date();
    const isMaketClosed = () =>{
        const now = new Date();
        const currentDay = now.getDay();
        const currentTime = now.getHours()*100+now.getMinutes();
        
        if(currentDay ===0 || currentDay=== 6){
            return true;
        }
        const marketOpenTime = 915;
        const marketCloseTime = 1530;
        if(currentTime<marketOpenTime || currentTime>marketCloseTime){
            return true;
        }
        return false;
    }
    const getMarketStatusText =() =>{
        const now = new Date();
        const currentDay = now.getDay();
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        if(currentDay ===0 || currentDay===6){
            return `Closed (${dayNames[currentDay]})`;
        }
        const currentTime = now.getHours() * 100 + now.getMinutes();
        const marketOpenTime = 915;
        const marketCloseTime = 1530;
        
        if (currentTime < marketOpenTime) {
            return "Closed";
        } else if (currentTime > marketCloseTime) {
            return "Closed";
        } else {
            return "Open";
        }
    }
    const marketData = [
        {
            name:'BSE',
        },
        {
            name:'NSE',
        },
        {
            name:'BCD',
        },
        {
            name:'BFO',
        },
    ]
    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={navigateToBack}>
                    <Text style={styles.backButtonText}>{'<'}</Text>
                </TouchableOpacity>
                <Text style={styles.mainTitle}>Market Status</Text>
            </View>
            
            <View style={styles.detailsContainer}>
                 <View style={styles.timeContainer}>
                    <Text style={styles.currentTimeText}>
                        Current Time: {new Date().toLocaleTimeString()}
                    </Text>
                    <Text style={styles.currentDateText}>
                        {new Date().toLocaleDateString('en-US', { 
                            weekday: 'long', 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric' 
                        })}
                    </Text>
                </View>
                <FlatList
                    data={marketData}
                    keyExtractor={(item,index)=>index.toString()}
                    renderItem={({item})=>{
                        const isClosed = isMaketClosed();
                        const statusText = getMarketStatusText();
                        return(
                            <View style={styles.marketDataContainer}>
                                <Text style={styles.marketDataTitle}>{item.name}</Text>
                                <Text style={[
                                    styles.marketDataStatus,
                                    { backgroundColor: isClosed ? '#F44336' : '#4CAF50' }
                                ]}>
                                    {statusText}
                                </Text>
                            </View>
                        )
                    }}
                />
            </View>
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
    marketDataContainer:{
        flexDirection:'row',
        gap:150,
        padding:20,
        borderBottomColor:'black',
        borderBottomWidth:1,
    },
    marketDataStatus:{
        padding:5,
        color:'white',
        fontWeight:'bold'
    }
    
})

export default MarketStatus;