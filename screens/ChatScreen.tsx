// chatpbp/screens/ChatScreen.tsx

import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  Image,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  signOut,
} from "../firebase";
import { messagesCollection, auth } from "../firebase";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../App";
import {
  launchImageLibrary,
  ImageLibraryOptions,
  Asset,
} from "react-native-image-picker";

type MessageType = {
  id: string;
  text: string;
  user: string; 
  userId: string | null;
  imageUrl?: string | null;
  createdAt: { seconds: number; nanoseconds: number } | null;
};

type Props = NativeStackScreenProps<RootStackParamList, "Chat">;

function formatTime(createdAt: MessageType["createdAt"]) {
  if (!createdAt) return "";
  const date = new Date(createdAt.seconds * 1000);
  const hh = date.getHours().toString().padStart(2, "0");
  const mm = date.getMinutes().toString().padStart(2, "0");
  return `${hh}:${mm}`;
}

export default function ChatScreen({ route, navigation }: Props) {
  const { name } = route.params;
  const [message, setMessage] = useState<string>("");
  const [messages, setMessages] = useState<MessageType[]>([]);
  const [uid, setUid] = useState<string>("guest");
  const [historyKey, setHistoryKey] = useState<string>("chatpbp_history_guest");

  useEffect(() => {
    navigation.setOptions({
      headerTitle: "ChatApp",
      headerLargeTitle: false,
      headerRight: () => (
        <TouchableOpacity
          onPress={async () => {
            try {
              await signOut(auth);
            } catch (e) {
              console.log("Sign out error:", e);
            }
            await AsyncStorage.removeItem("chatpbp_username");
            navigation.reset({
              index: 0,
              routes: [{ name: "Login" }],
            });
          }}
        >
          <Text style={{ color: "#007AFF", fontSize: 16 }}>Logout</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  useEffect(() => {
    const currentUser = auth.currentUser;
    const currentUid = currentUser?.uid ?? "guest";
    setUid(currentUid);

    const key = `chatpbp_history_${currentUid}`;
    setHistoryKey(key);

    const loadLocal = async () => {
      try {
        const local = await AsyncStorage.getItem(key);
        if (local) setMessages(JSON.parse(local));
      } catch (e) {
        console.log("Error load local history:", e);
      }
    };
    loadLocal();

    const q = query(messagesCollection, orderBy("createdAt", "asc"));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list: MessageType[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data() as Omit<MessageType, "id">;
          if (data.userId === currentUid) {
            list.push({
              id: doc.id,
              ...data,
            });
          }
        });

        setMessages(list);
        AsyncStorage.setItem(key, JSON.stringify(list)).catch((e) =>
          console.log("Error save history:", e)
        );
      },
      async (error) => {
        console.log("Firestore error, fallback offline:", error);
        const local = await AsyncStorage.getItem(key);
        if (local) setMessages(JSON.parse(local));
      }
    );

    return () => unsub();
  }, []);

  const sendMessage = async () => {
    if (!message.trim()) return;

    await addDoc(messagesCollection, {
      text: message.trim(),
      user: name,
      userId: uid,
      imageUrl: null,
      createdAt: serverTimestamp(),
    });

    setMessage("");
  };

  const pickImageAndSend = () => {
    const options: ImageLibraryOptions = {
      mediaType: "photo",
      quality: 0.8,
      selectionLimit: 1,
    };

    launchImageLibrary(options, async (response) => {
      if (response.didCancel) return;
      if (response.errorCode) {
        console.log("ImagePicker Error:", response.errorMessage);
        return;
      }

      const assets = response.assets as Asset[] | undefined;
      if (!assets || assets.length === 0) return;

      const asset = assets[0];
      if (!asset.uri) return;

      try {
        await addDoc(messagesCollection, {
          text: "",
          user: name,
          userId: uid,
          imageUrl: asset.uri,
          createdAt: serverTimestamp(),
        });
      } catch (e) {
        console.log("Error tambah pesan gambar:", e);
      }
    });
  };

  const renderItem = ({ item }: { item: MessageType }) => {
    const isMe = item.userId === uid;

    return (
      <View style={[styles.row, isMe ? styles.rowRight : styles.rowLeft]}>
        <View
          style={[
            styles.bubble,
            isMe ? styles.bubbleMe : styles.bubbleOther,
          ]}
        >
          <Text
            style={[
              styles.sender,
              isMe ? styles.senderMe : styles.senderOther,
            ]}
          >
            {item.user}{" "}
            <Text style={styles.time}>{formatTime(item.createdAt)}</Text>
          </Text>
          {!!item.text && (
            <Text style={[styles.messageText, isMe && styles.messageTextMe]}>
              {item.text}
            </Text>
          )}
          {!!item.imageUrl && (
            <Image source={{ uri: item.imageUrl }} style={styles.image} />
          )}
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#F2F2F7" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
      />

      {}
      <View style={styles.inputWrapper}>
        <TouchableOpacity style={styles.circleButton} onPress={pickImageAndSend}>
          <Text style={styles.circleButtonText}>＋</Text>
        </TouchableOpacity>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Chat Message Here..."
            placeholderTextColor="#8E8E93"
            value={message}
            onChangeText={setMessage}
          />
        </View>

        <TouchableOpacity
          style={[
            styles.sendButton,
            !message.trim() && { opacity: 0.4 },
          ]}
          onPress={sendMessage}
          disabled={!message.trim()}
        >
          <Text style={styles.sendText}>↑</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 4,
  },
  row: {
    flexDirection: "row",
    marginVertical: 2,
  },
  rowRight: {
    justifyContent: "flex-end",
  },
  rowLeft: {
    justifyContent: "flex-start",
  },
  bubble: {
    maxWidth: "75%",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    marginVertical: 2,
  },
  bubbleMe: {
    backgroundColor: "#0A84FF",
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: "#E5E5EA",
    borderBottomLeftRadius: 4,
  },
  sender: {
    fontSize: 11,
    marginBottom: 2,
  },
  senderMe: {
    color: "rgba(255,255,255,0.9)",
  },
  senderOther: {
    color: "#3C3C43",
  },
  time: {
    fontSize: 10,
    color: "rgba(60,60,67,0.6)",
  },
  messageText: {
    fontSize: 15,
    color: "#000",
  },
  messageTextMe: {
    color: "#fff",
  },
  image: {
    marginTop: 6,
    width: 180,
    height: 180,
    borderRadius: 14,
  },

  // input bar
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#C6C6C8",
    backgroundColor: "#F2F2F7",
  },
  circleButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 6,
  },
  circleButtonText: {
    fontSize: 20,
    color: "#007AFF",
    lineHeight: 22,
  },
  inputContainer: {
    flex: 1,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 6,
  },
  input: {
    paddingVertical: 0,
    fontSize: 16,
  },
  sendButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#0A84FF",
    justifyContent: "center",
    alignItems: "center",
  },
  sendText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
  },
});