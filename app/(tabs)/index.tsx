import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';

import LoginScreen from '../../screens/LoginScreen';
import ChatScreen from '../../screens/ChatScreen';
import { auth, onAuthStateChanged } from '../../firebase';

export default function HomeScreen() {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<any | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (initializing) setInitializing(false);
    });

    return () => unsubscribe();
  }, [initializing]);

  if (initializing) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <ActivityIndicator size="large" />
      </View>
    );
  }

  // Kalau belum login tampilkan halaman login
  if (!user) {
    return <LoginScreen />;
  }

  // Kalau sudah login langsung tampilkan ChatScreen global
  return <ChatScreen />;
}
