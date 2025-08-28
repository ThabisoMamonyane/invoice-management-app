import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import MainTabNavigator from './MainTabNavigator';
import ExpensesScreen from '../screens/ExpensesScreen';
import ItemsScreen from '../screens/ItemsScreen';
import CustomersScreen from '../screens/CustomersScreen';
import SuppliersScreen from '../screens/SuppliersScreen';

const Stack = createStackNavigator();

const AppNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      <Stack.Screen 
        name="Expenses" 
        component={ExpensesScreen}
        options={{
          headerShown: true,
          title: 'Expenses',
          headerBackTitleVisible: false,
        }}
      />
      <Stack.Screen 
        name="Items" 
        component={ItemsScreen}
        options={{
          headerShown: true,
          title: 'Items',
          headerBackTitleVisible: false,
        }}
      />
      <Stack.Screen 
        name="Customers" 
        component={CustomersScreen}
        options={{
          headerShown: true,
          title: 'Customers',
          headerBackTitleVisible: false,
        }}
      />
      <Stack.Screen 
        name="Suppliers" 
        component={SuppliersScreen}
        options={{
          headerShown: true,
          title: 'Suppliers',
          headerBackTitleVisible: false,
        }}
      />
    </Stack.Navigator>
  );
};

export default AppNavigator; 