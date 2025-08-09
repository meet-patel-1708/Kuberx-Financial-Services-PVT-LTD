import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import React from 'react';
import {Image,ScrollView,StatusBar,StyleSheet,Text,useColorScheme,View} from 'react-native';
import watchlist from './watchlist';
import portfolio from './portfolio';
import Account from './account';
import OrderBook from './orderbook';
const bottom = createBottomTabNavigator();
const Home = () => {
    return (
            <bottom.Navigator initialRouteName='Dashboard'>
                <bottom.Screen name="WatchList" options={{
                    tabBarIcon: () => (<Image source={require('../images/watchlist.png')} style={styles.icon}/>)
                    ,
                    headerShown:false
                }} component={watchlist} />
                <bottom.Screen name="OrderBook" options={{
                    tabBarIcon: () => (<Image source={require('../images/orderbook.png')} style={styles.icon}/>),
                    headerShown:false
                }} component={OrderBook} />
                <bottom.Screen name="Potfolio" options={{
                    tabBarIcon: () => (<Image source={require('../images/portfolio.png')} style={styles.icon}/>)
                    ,
                    headerShown:false
                }} component={portfolio} />
                <bottom.Screen name="User" options={{
                    tabBarIcon: () => (<Image source={require('../images/account.png')} style={styles.icon}/>),
                    headerShown:false
                }} component={Account} />
            </bottom.Navigator>
    );
}

const styles = StyleSheet.create({
    icon: {
        width: 25,
        height: 25,
        resizeMode: "contain",
    }
});

export default Home;
