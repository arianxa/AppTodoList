import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

import { HabitsProvider } from './src/context/HabitsContext';
import { TasksProvider } from './src/context/TasksContext';
import { BooksProvider } from './src/context/BooksContext';

import HomeScreen from './src/screens/HomeScreen';
import StatsScreen from './src/screens/StatsScreen';
import WeekScreen from './src/screens/WeekScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import TasksScreen from './src/screens/TasksScreen';
import AddHabitScreen from './src/screens/AddHabitScreen';
import BooksScreen from './src/screens/BooksScreen';

import { colors } from './src/theme/colors';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopWidth: 0,
          paddingBottom: 8,
          paddingTop: 8,
          height: 60,
        },
        tabBarActiveTintColor: colors.purple,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIcon: ({ focused, color, size }) => {
          const icons = {
            Home:      focused ? 'home'       : 'home-outline',
            Habitos:   focused ? 'list'       : 'list-outline',
            Tareas:    focused ? 'checkbox'   : 'checkbox-outline',
            Biblioteca:focused ? 'book'       : 'book-outline',
            Stats:     focused ? 'bar-chart'  : 'bar-chart-outline',
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} initialParams={{ mode: 'home' }} />
      <Tab.Screen name="Habitos" component={HomeScreen} initialParams={{ mode: 'habits' }} />
      <Tab.Screen name="Tareas"  component={TasksScreen} />
      <Tab.Screen name="Biblioteca" component={BooksScreen} />
      <Tab.Screen name="Stats"   component={StatsScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <HabitsProvider>
      <TasksProvider>
        <BooksProvider>
          <NavigationContainer>
            <StatusBar style="light" />
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              <Stack.Screen name="Tabs" component={TabNavigator} />
              <Stack.Screen
                name="AddHabit"
                component={AddHabitScreen}
                options={{ presentation: 'modal' }}
              />
              <Stack.Screen
                name="Books"
                component={BooksScreen}
              />
              <Stack.Screen
                name="Week"
                component={WeekScreen}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </BooksProvider>
      </TasksProvider>
    </HabitsProvider>
  );
}

