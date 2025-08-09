/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React from 'react';
import { StatusBar, StyleSheet, useColorScheme, View } from 'react-native';
import Welcome from './components/welcome'; // Import your welcome component
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import { NavigationContainer } from '@react-navigation/native';
import Login from './components/Login';
import Home from './components/home';
import Register from './components/Register';
import AdditionalDetails from './components/additionalDetails';
const Stack = createNativeStackNavigator();
function App() {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Welcome" component={Welcome} options={{
          headerShown:false
        }}/>
        <Stack.Screen name="Login" component={Login} options={{
          headerShown:false
        }}/>
        <Stack.Screen name="Home" component={Home} options={{
          headerShown:false
        }}/>
         <Stack.Screen name="Register" component={Register} options={{
          headerShown:false
        }}/>
        <Stack.Screen name="AdditionalDetails" component={AdditionalDetails} options={{
          headerShown:false
        }}/>
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default App;