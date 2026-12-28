import React, { useRef, useState, useEffect } from 'react';
import { NavigationContainer, type LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, ActivityIndicator, StyleSheet, Image } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { FIREBASE_CONFIG } from './src/constants/env';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import AuthScreen from './src/screens/AuthScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import HomeScreen from './src/screens/HomeScreen';
import UserProfileScreen from './src/screens/UserProfileScreen';
import ScannerScreen from './src/screens/ScannerScreen';
import LeaderboardScreen from './src/screens/LeaderboardScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ForumScreen from './src/screens/ForumScreen';
import SubjectScreen from './src/screens/SubjectScreen';
import ThreadScreen from './src/screens/ThreadScreen';
import MessagesScreen from './src/screens/MessagesScreen';
import CalendarScreen from './src/screens/CalendarScreen';
import DuckUnlockedModal from './src/components/DuckUnlockedModal';
import { theme } from './src/constants/theme';
import { DEFAULT_DUCKS } from './src/constants/ducks';
import { registerForPushNotificationsAsync } from './src/services/notificationService';

const TAB_HOME = require('./assets/tab-home.png');
const TAB_LEADERBOARD = require('./assets/tab-leaderboard.png');
const TAB_PROFILE = require('./assets/tab-profile.png');

function FirebaseConfigGuard({ children }: { children: React.ReactNode }) {
  const hasConfig = FIREBASE_CONFIG.projectId && FIREBASE_CONFIG.apiKey;
  if (!hasConfig) {
    return (
      <View style={[styles.loading, { padding: 24 }]}>
        <Text style={[styles.loadingText, { textAlign: 'center', marginBottom: 12 }]}>
          Firebase not configured
        </Text>
        <Text style={[styles.loadingText, { fontSize: 14, textAlign: 'center' }]}>
          Add a .env file with EXPO_PUBLIC_FIREBASE_* vars. See .env.example.
        </Text>
      </View>
    );
  }
  return <>{children}</>;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <View style={[styles.loading, { padding: 24 }]}>
          <Text style={[styles.loadingText, { marginBottom: 8 }]}>Something went wrong</Text>
          <Text style={[styles.loadingText, { fontSize: 12 }]}>{String(this.state.error)}</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function TabIcon({ source, focused }: { source: any; focused: boolean }) {
  return (
    <Image
      source={source}
      style={{ width: 22, height: 22, tintColor: focused ? theme.accent : theme.textMuted }}
      resizeMode="contain"
    />
  );
}

function MainTabs() {
  const [showScanner, setShowScanner] = React.useState(false);
  if (showScanner) {
    return <ScannerScreen onBack={() => setShowScanner(false)} />;
  }
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
          borderTopWidth: 1,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        options={{
          title: 'Duck U',
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused }) => <TabIcon source={TAB_HOME} focused={focused} />,
        }}
      >
        {() => (
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="HomeFeed">
              {() => <HomeScreen onScanPress={() => setShowScanner(true)} />}
            </Stack.Screen>
            <Stack.Screen name="UserProfile" component={UserProfileScreen} />
          </Stack.Navigator>
        )}
      </Tab.Screen>
      <Tab.Screen
        name="Leaderboard"
        component={LeaderboardScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon source={TAB_LEADERBOARD} focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon source={TAB_PROFILE} focused={focused} />,
        }}
      >
        {(props) => (
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="Messages" component={MessagesScreen} />
          </Stack.Navigator>
        )}
      </Tab.Screen>
      <Tab.Screen
        name="Calendar"
        component={CalendarScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon source={TAB_HOME} focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Forum"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon source={TAB_HOME} focused={focused} />,
        }}
      >
        {(props) => (
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="ForumList" component={ForumScreen} />
            <Stack.Screen name="Subject" component={SubjectScreen} />
            <Stack.Screen name="Thread" component={ThreadScreen} />
          </Stack.Navigator>
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const [newDucks, setNewDucks] = useState<string[]>([]);
  const prevDucksRef = useRef<string[] | null>(null);

  useEffect(() => {
    if (!user?.uid) return;
    void registerForPushNotificationsAsync(user.uid);
  }, [user?.uid]);

  useEffect(() => {
    if (!profile) return;
    const current = profile.unlockedDucks ?? DEFAULT_DUCKS;
    const prev = prevDucksRef.current;
    if (prev !== null && current.length > prev.length) {
      const prevSet = new Set(prev);
      const fresh = current.filter((d) => !prevSet.has(d));
      if (fresh.length > 0) setNewDucks(fresh);
    }
    prevDucksRef.current = current;
  }, [profile?.unlockedDucks]);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={theme.accent} />
      </View>
    );
  }

  if (!user) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Auth" component={AuthScreen} />
      </Stack.Navigator>
    );
  }

  if (!profile?.onboarded) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Onboarding">
          {() => <OnboardingScreen onComplete={() => refreshProfile()} />}
        </Stack.Screen>
      </Stack.Navigator>
    );
  }

  return (
    <>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Main" component={MainTabs} />
      </Stack.Navigator>
      {newDucks.length > 0 ? (
        <DuckUnlockedModal duckIds={newDucks} onDismiss={() => setNewDucks([])} />
      ) : null}
    </>
  );
}

const linking: LinkingOptions<any> = {
  prefixes: ['ducku://', 'https://ducku.app'],
  config: {
    screens: {
      Auth: 'auth',
      Onboarding: 'onboarding',
      Main: {
        screens: {
          Home: 'home',
          Leaderboard: 'leaderboard',
          Profile: 'profile',
        },
      },
    },
  },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AppErrorBoundary>
        <FirebaseConfigGuard>
          <AuthProvider>
            <NavigationContainer linking={linking}>
              <RootNavigator />
            </NavigationContainer>
          </AuthProvider>
        </FirebaseConfigGuard>
      </AppErrorBoundary>
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.bg,
  },
  loadingText: { color: theme.text },
});
