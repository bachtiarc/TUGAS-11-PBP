// chatpbp/screens/LoginScreen.tsx

import React, { useState } from "react";
import { View, Text, TextInput, Button, StyleSheet, Alert } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../App";
import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  auth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from "../firebase";

type Props = NativeStackScreenProps<RootStackParamList, "Login">;

export default function LoginScreen({ navigation }: Props) {
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");

  const handleLogin = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      Alert.alert("Semua field wajib diisi");
      return;
    }

    if (password.length < 6) {
      Alert.alert("Password minimal 6 karakter");
      return;
    }

    const trimmedName = name.trim();
    const loweredEmail = email.trim().toLowerCase();

    try {
      await signInWithEmailAndPassword(auth, loweredEmail, password);
      console.log("Login sukses");
    } catch (e: any) {
      console.log("LOGIN ERROR:", e.code, e.message);

      if (
        e.code === "auth/invalid-credential" ||
        e.code === "auth/user-not-found" ||
        e.code === "auth/wrong-password"
      ) {
        try {
          await createUserWithEmailAndPassword(auth, loweredEmail, password);
          console.log("Register sukses, user baru dibuat");
        } catch (regErr: any) {
          console.log("REGISTER ERROR:", regErr.code, regErr.message);

          if (regErr.code === "auth/email-already-in-use") {
            Alert.alert(
              "Login error",
              "Email sudah terdaftar dan password yang dimasukkan salah."
            );
            return;
          }

          Alert.alert(
            "Register error",
            `${regErr.code}\n${regErr.message}`
          );
          return;
        }
      } else {
        Alert.alert("Login error", `${e.code}\n${e.message}`);
        return;
      }
    }

    try {
      await AsyncStorage.setItem("chatpbp_username", trimmedName);
    } catch (err) {
      console.log("Gagal simpan nama:", err);
    }

    navigation.replace("Chat", { name: trimmedName });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Login Here!</Text>

      <TextInput
        style={styles.input}
        placeholder="Nama tampilan"
        value={name}
        onChangeText={setName}
      />

      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <TextInput
        style={styles.input}
        placeholder="Password (min 6 karakter)"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <Button title="Masuk Chat" onPress={handleLogin} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20 },
  title: { fontSize: 26, textAlign: "center", marginBottom: 20 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
});