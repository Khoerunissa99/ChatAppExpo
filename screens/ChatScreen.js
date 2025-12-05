import React, { useEffect, useState, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  Image,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

import {
  auth,
  messagesCollection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  signOut,
} from '../firebase';

const STORAGE_KEY = '@chat_history';


const getTimeString = (createdAt) => {
  if (!createdAt) return '';

  let date;

  if (createdAt.toDate) {
    date = createdAt.toDate();
  }
 
  else if (typeof createdAt === 'object' && createdAt.seconds) {
    date = new Date(createdAt.seconds * 1000);
  }
 
  else if (typeof createdAt === 'string' || typeof createdAt === 'number') {
    date = new Date(createdAt);
  } else {
    return '';
  }

  if (isNaN(date.getTime())) return '';

  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function ChatScreen() {
  const [name, setName] = useState('User');
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);

  const flatListRef = useRef(null);

  useEffect(() => {
    const loadName = async () => {
      try {
        const storedName = await AsyncStorage.getItem('displayName');
        if (storedName) setName(storedName);
      } catch (e) {
        console.log('Error loading displayName', e);
      }
    };
    loadName();
  }, []);

  useEffect(() => {
    const loadLocalHistory = async () => {
      try {
        const json = await AsyncStorage.getItem(STORAGE_KEY);
        if (json) {
          const data = JSON.parse(json);
          setMessages(data);
          console.log('Loaded chat from local storage, count =', data.length);
        }
      } catch (e) {
        console.log('Error loading local chat history', e);
      }
    };
    loadLocalHistory();
  }, []);

  useEffect(() => {
    const q = query(messagesCollection, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(
      q,
      async (snapshot) => {
        const list = [];
        snapshot.forEach((docSnap) => {
          list.push({
            id: docSnap.id,
            ...docSnap.data(),
          });
        });

      setMessages((prev) => {
        const localImages = prev.filter((m) => m.isLocalImage);
        const merged = [...list, ...localImages];

        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(merged)).catch(
          (e) => console.log('Error saving chat history locally', e)
        );

        console.log('Chat history saved locally (merged), count =', merged.length);

        return merged;
      });
      },
      (error) => {
        console.log('Firestore subscribe error:', error.message);
      }
    );

    return () => unsubscribe();
  }, []);


  const sendMessage = async () => {
    if (!message.trim()) return;

    try {
      await addDoc(messagesCollection, {
        text: message,
        user: name,
        imageUrl: '',
        createdAt: serverTimestamp(),
      });
      setMessage('');
    } catch (e) {
      console.log('Error sending message', e);
      alert('Gagal mengirim pesan (mungkin offline).');
    }
  };


  const sendImage = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        alert('Izin akses galeri diperlukan untuk upload gambar.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
      });

      if (result.canceled || !result.assets || !result.assets[0].uri) {
        return;
      }

      const uri = result.assets[0].uri;

      const newMsg = {
        id: Date.now().toString(),
        text: '',
        user: name,
        imageUri: uri,
        createdAt: Date.now(),
        isLocalImage: true,
      };

      setMessages((prev) => {
        const updated = [...prev, newMsg];
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).catch(
          (e) => console.log('Error saving image chat locally', e)
        );
        return updated;
      });
    } catch (e) {
      console.log('Error picking image', e);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      await AsyncStorage.removeItem('displayName');
    } catch (e) {
      console.log('Error logout', e);
    }
  };

  const canSend = message.trim().length > 0;

  const renderItem = ({ item, index }) => {
    const isMe = item.user === name;
    const timeStr = getTimeString(item.createdAt);

    const prevMsg = index > 0 ? messages[index - 1] : null;
    const isSameSenderAsPrev = prevMsg && prevMsg.user === item.user;

    const msgTextStyle = [
      styles.msgText,
      isMe ? styles.msgTextMe : styles.msgTextOther,
    ];
    const senderStyle = [
      styles.sender,
      isMe ? styles.senderMe : styles.senderOther,
    ];
    const timeTextStyle = [
      styles.timeText,
      isMe ? styles.timeMe : styles.timeOther,
    ];

    const msgBoxStyle = [
      styles.msgBox,
      isMe ? styles.myMsg : styles.otherMsg,
      isSameSenderAsPrev &&
        (isMe ? styles.msgBoxCompactMe : styles.msgBoxCompactOther),
    ];

    return (
      <View
        style={[
          styles.messageRow,
          isMe ? styles.rowRight : styles.rowLeft,
        ]}
      >
        {!isMe && (
          <View style={styles.avatarSmall}>
            <Text style={styles.avatarSmallText}>
              {item.user?.charAt(0)?.toUpperCase() || '?'}
            </Text>
          </View>
        )}

        <View style={msgBoxStyle}>
          <Text style={senderStyle}>{item.user}</Text>

          {item.text ? <Text style={msgTextStyle}>{item.text}</Text> : null}

          {item.imageUrl ? (
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.image}
              resizeMode="cover"
            />
          ) : null}
          {item.imageUri ? (
            <Image
              source={{ uri: item.imageUri }}
              style={styles.image}
              resizeMode="cover"
            />
          ) : null}

          {timeStr ? (
            <View style={styles.metaRow}>
              <Text style={timeTextStyle}>{timeStr}</Text>
            </View>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
      >
        <View style={styles.container}>
          {/* HEADER */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {name?.charAt(0)?.toUpperCase() || 'U'}
                </Text>
              </View>
              <View>
                <Text style={styles.headerTitle}>Chat Room</Text>
                <View style={styles.statusRow}>
                  <View style={styles.statusDot} />
                  <Text style={styles.headerSubtitle}>
                    Online • Hi, {name}
                  </Text>
                </View>
              </View>
            </View>
            <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>

          {/* LIST CHAT */}
          <View style={styles.chatArea}>
            <FlatList
              ref={flatListRef}
              data={messages}
              keyExtractor={(item) => item.id}
              renderItem={renderItem}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              onContentSizeChange={() =>
                flatListRef.current?.scrollToEnd({ animated: true })
              }
              onLayout={() =>
                flatListRef.current?.scrollToEnd({ animated: false })
              }
            />
          </View>

          {/* INPUT BAR */}
          <View style={styles.inputBarWrapper}>
            <View style={styles.inputBar}>
              <TouchableOpacity onPress={sendImage} style={styles.iconButton}>
                <Text style={styles.iconText}>📎</Text>
              </TouchableOpacity>

              <TextInput
                style={styles.input}
                placeholder="Ketik pesan..."
                placeholderTextColor="#9ca3af"
                value={message}
                onChangeText={setMessage}
              />

              <TouchableOpacity
                onPress={canSend ? sendMessage : undefined}
                style={[
                  styles.sendButton,
                  !canSend && styles.sendButtonDisabled,
                ]}
                activeOpacity={canSend ? 0.7 : 1}
              >
                <Text
                  style={[
                    styles.sendText,
                    !canSend && styles.sendTextDisabled,
                  ]}
                >
                  ➤
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#e5edf7', 
  },
  container: {
    flex: 1,
  },

  // HEADER
  header: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#1d4ed8',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#e5e7eb',
    fontWeight: '700',
    fontSize: 18,
  },
  headerTitle: {
    color: '#f9fafb',
    fontSize: 16,
    fontWeight: '700',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 4,
    marginTop: 2,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22c55e',
  },
  headerSubtitle: {
    color: '#d1d5db',
    fontSize: 12,
  },
  logoutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#f97316',
    backgroundColor: 'rgba(15,23,42,0.1)',
  },
  logoutText: {
    color: '#f97316',
    fontWeight: '600',
    fontSize: 12,
  },

  // CHAT AREA
  chatArea: {
    flex: 1,
    paddingHorizontal: 10,
    paddingTop: 8,
  },
  listContent: {
    paddingBottom: 90,
  },
  messageRow: {
    flexDirection: 'row',
    marginVertical: 2,
  },
  rowRight: {
    justifyContent: 'flex-end',
  },
  rowLeft: {
    justifyContent: 'flex-start',
  },
  avatarSmall: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginTop: 6,
  },
  avatarSmallText: {
    color: '#e5e7eb',
    fontSize: 13,
    fontWeight: '600',
  },
  msgBox: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    maxWidth: '80%',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    marginVertical: 3,
  },
  myMsg: {
    backgroundColor: '#22c55e',
    alignSelf: 'flex-end',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 6, 
    marginRight: 8,
  },
  otherMsg: {
    backgroundColor: '#ffffff',
    alignSelf: 'flex-start',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderBottomRightRadius: 18,
    borderBottomLeftRadius: 6, 
    marginLeft: 4,
  },
  msgBoxCompactMe: {
    marginTop: 1,
  },
  msgBoxCompactOther: {
    marginTop: 1,
  },

  sender: {
    marginBottom: 2,
    fontSize: 11,
  },
  senderMe: {
    color: '#ecfdf5',
    fontWeight: '600',
  },
  senderOther: {
    color: '#6b7280',
    fontWeight: '600',
  },

  msgText: {
    fontSize: 14,
    lineHeight: 19,
  },
  msgTextMe: {
    color: '#ecfdf5',
  },
  msgTextOther: {
    color: '#111827',
  },

  metaRow: {
    marginTop: 4,
    alignItems: 'flex-end',
  },
  timeText: {
    fontSize: 11,
  },
  timeMe: {
    color: '#bbf7d0',
  },
  timeOther: {
    color: '#9ca3af',
  },

  image: {
    width: 180,
    height: 180,
    marginTop: 6,
    borderRadius: 12,
  },

  // INPUT BAR
  inputBarWrapper: {
    paddingHorizontal: 10,
    paddingBottom: 10,
    paddingTop: 4,
    backgroundColor: 'transparent',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  iconButton: {
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  iconText: {
    fontSize: 20,
    color: '#64748b',
  },
  input: {
    flex: 1,
    paddingHorizontal: 10,
    color: '#111827',
    fontSize: 14,
  },
  sendButton: {
    backgroundColor: '#2563eb',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  sendText: {
    color: '#f9fafb',
    fontSize: 16,
    fontWeight: '700',
  },
  sendTextDisabled: {
    color: '#e5e7eb',
  },
});
