import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createStackNavigator } from "@react-navigation/stack";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSettings, SettingsProvider } from "./src/context/SettingsContext";
import { HabitsProvider }   from "./src/context/HabitsContext";
import { TasksProvider }    from "./src/context/TasksContext";
import { BooksProvider }    from "./src/context/BooksContext";
import { FinanceProvider }  from "./src/context/FinanceContext";

import HomeScreen     from "./src/screens/HomeScreen";
import StatsScreen    from "./src/screens/StatsScreen";
import WeekScreen     from "./src/screens/WeekScreen";
import SettingsScreen from "./src/screens/SettingsScreen";
import TasksScreen    from "./src/screens/TasksScreen";
import AddHabitScreen from "./src/screens/AddHabitScreen";
import BooksScreen    from "./src/screens/BooksScreen";
import FinanceScreen  from "./src/screens/FinanceScreen";
import HabitsScreen  from "./src/screens/HabitsScreen";
import OnboardingScreen from "./src/screens/OnboardingScreen";


import { colors } from "./src/theme/colors";

const Tab       = createBottomTabNavigator();
const Stack     = createStackNavigator();
const HomeStack = createStackNavigator();

function HomeStackScreen() {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen
        name="HomeMain"
        component={HomeScreen}
        initialParams={{ mode: "home" }}
      />
    </HomeStack.Navigator>
  );
}

function TabNavigator() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = Platform.OS === "ios" ? 84 : 74;
  const tabBarPaddingBottom = insets.bottom + 8;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopWidth: 0,
          paddingBottom: tabBarPaddingBottom,
          paddingTop: 8,
          paddingHorizontal: 6,
          height: tabBarHeight + insets.bottom,
          minHeight: tabBarHeight + insets.bottom,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarActiveTintColor: colors.purple,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "600",
          marginTop: 2,
          lineHeight: 12,
        },
        tabBarIconStyle: {
          marginBottom: 0,
        },
        tabBarItemStyle: {
          paddingVertical: 4,
          justifyContent: "center",
          minHeight: 56,
          borderRadius: 14,
        },
        tabBarIcon: ({ focused, color, size }) => {
          const icons = {
            Home:       focused ? "home"     : "home-outline",
            Habitos:    focused ? "list"     : "list-outline",
            Tareas:     focused ? "checkbox" : "checkbox-outline",
            Biblioteca: focused ? "book"     : "book-outline",
            Finanzas:   focused ? "wallet"   : "wallet-outline",
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >

      <Tab.Screen name="Home"       component={HomeStackScreen} />
      <Tab.Screen name="Habitos"    component={HabitsScreen} initialParams={{ mode: "habits" }} />
      <Tab.Screen name="Tareas"     component={TasksScreen} />
      <Tab.Screen name="Biblioteca" component={BooksScreen} />
      <Tab.Screen name="Finanzas"   component={FinanceScreen} />
      {/* <Tab.Screen
  name="Settings"
  component={SettingsScreen}
  options={{ tabBarItemStyle: { display: 'none' } }}
/> */}
<Tab.Screen
  name="Stats"
  component={StatsScreen}
  options={{ tabBarItemStyle: { display: 'none' } }}
/>
    </Tab.Navigator>
  );
}

function AppNavigator() {
  const { settings, loading } = useSettings();

  if (loading) {
    return null;
  }

  return (
    <NavigationContainer>
      <StatusBar style="auto" />
      <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={settings.hasCompletedOnboarding ? "Tabs" : "Onboarding"}>
        {!settings.hasCompletedOnboarding ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : null}
        <Stack.Screen name="Tabs" component={TabNavigator} />
        <Stack.Screen name="Week" component={WeekScreen} />
        <Stack.Screen name="AddHabitGlobal" component={AddHabitScreen} options={{ presentation: "modal" }} />
        <Stack.Screen name="AddHabit" component={AddHabitScreen} options={{ presentation: "modal" }} />
        <Stack.Screen name="BooksGlobal" component={BooksScreen} />
        <Stack.Screen name="Books" component={BooksScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="Stats" component={StatsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <HabitsProvider>
        <TasksProvider>
          <BooksProvider>
            <FinanceProvider>
              <AppNavigator />
            </FinanceProvider>
          </BooksProvider>
        </TasksProvider>
      </HabitsProvider>
    </SettingsProvider>
  );
}