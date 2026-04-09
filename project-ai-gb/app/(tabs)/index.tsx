import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform, Image, Dimensions, StatusBar } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { GoogleGenerativeAI } from "@google/generative-ai";
import { LinearGradient } from 'expo-linear-gradient';

// ТВОЯТ КЛЮЧ
const API_KEY = "AIzaSyAqDfu2XCUgP7wZLQWnlE7x2g__I3Ois5I";
const genAI = new GoogleGenerativeAI(API_KEY);
const { width } = Dimensions.get('window');

export default function App() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const scrollViewRef = useRef();

  useEffect(() => {
    if (scrollViewRef.current) {
      setTimeout(() => scrollViewRef.current.scrollToEnd({ animated: true }), 100);
    }
  }, [messages, loading]);

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.5,
      base64: true,
    });
    if (!result.canceled) setSelectedImage(result.assets[0]);
  };

  const sendMessage = async () => {
    if (!input.trim() && !selectedImage) return;

    const userText = input;
    const userImg = selectedImage;
    
    setInput('');
    setSelectedImage(null);
    setMessages(prev => [...prev, { text: userText, image: userImg?.uri, sender: 'user' }]);
    setLoading(true);

    try {
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
      
      let promptParts = [];
      if (userText) promptParts.push(userText);
      else promptParts.push("Опиши тази снимка накратко.");

      if (userImg?.base64) {
        promptParts.push({
          inlineData: { data: userImg.base64, mimeType: "image/jpeg" }
        });
      }

      const result = await model.generateContent(promptParts);
      const response = await result.response;
      const text = response.text();

      setMessages(prev => [...prev, { text: text, sender: 'ai' }]);
    } catch (error) {
      setMessages(prev => [...prev, { text: "⚠️ Грешка: " + error.message, sender: 'ai' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#2e1065', '#020617']} style={StyleSheet.absoluteFill} />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>✨ CyberMind AI</Text>
        <View style={styles.statusBadge}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>READY</Text>
        </View>
      </View>

      <ScrollView ref={scrollViewRef} style={styles.chatArea} contentContainerStyle={{ paddingBottom: 20 }}>
        {messages.length === 0 ? (
          <View style={styles.welcomeBox}>
            <Text style={styles.welcomeEmoji}>🛸</Text>
            <Text style={styles.welcomeTitle}>Здравей, Изследователю!</Text>
            <Text style={styles.welcomeSub}>Изпрати ми текст или снимка и ще ги анализирам светкавично.</Text>
          </View>
        ) : (
          messages.map((m, i) => (
            <View key={i} style={[styles.msgRow, m.sender === 'user' ? styles.userRow : styles.aiRow]}>
              <View style={[styles.bubble, m.sender === 'user' ? styles.userBubble : styles.aiBubble]}>
                {m.image && <Image source={{ uri: m.image }} style={styles.chatImg} />}
                <Text style={[styles.msgText, { color: m.sender === 'user' ? '#fff' : '#e2e8f0' }]}>
                  {m.text}
                </Text>
              </View>
            </View>
          ))
        )}
        {loading && (
          <View style={styles.aiRow}>
             <View style={[styles.bubble, styles.aiBubble, { flexDirection: 'row', alignItems: 'center' }]}>
                <ActivityIndicator size="small" color="#a855f7" />
                <Text style={{color: '#e2e8f0', marginLeft: 8}}>Обработвам...</Text>
             </View>
          </View>
        )}
      </ScrollView>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={80}>
        <View style={styles.inputContainer}>
          {selectedImage && (
            <View style={styles.previewContainer}>
              <Image source={{ uri: selectedImage.uri }} style={styles.previewImg} />
              <TouchableOpacity onPress={() => setSelectedImage(null)} style={styles.closeBtn}>
                <Text style={{color: '#fff', fontSize: 12}}>✕</Text>
              </TouchableOpacity>
            </View>
          )}
          <View style={styles.inputRow}>
            <TouchableOpacity onPress={pickImage} style={styles.attachBtn}>
              <Text style={{fontSize: 22}}>🌈</Text>
            </TouchableOpacity>
            <TextInput
              style={styles.input}
              placeholder="Попитай нещо..."
              placeholderTextColor="#64748b"
              value={input}
              onChangeText={setInput}
            />
            <TouchableOpacity onPress={sendMessage} style={styles.sendBtn}>
              <Text style={{color: '#fff', fontSize: 20}}>🚀</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 60, paddingBottom: 20, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  headerTitle: { color: '#fff', fontSize: 24, fontWeight: '800', letterSpacing: 1 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(16, 185, 129, 0.1)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, marginTop: 5 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10b981', marginRight: 6 },
  statusText: { color: '#10b981', fontSize: 10, fontWeight: 'bold' },
  chatArea: { flex: 1, padding: 15 },
  welcomeBox: { marginTop: 100, alignItems: 'center', padding: 20 },
  welcomeEmoji: { fontSize: 70, marginBottom: 10 },
  welcomeTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold', textAlign: 'center' },
  welcomeSub: { color: '#94a3b8', textAlign: 'center', marginTop: 10, lineHeight: 20 },
  msgRow: { marginBottom: 15, flexDirection: 'row' },
  userRow: { justifyContent: 'flex-end' },
  aiRow: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '85%', padding: 15, borderRadius: 24 },
  userBubble: { backgroundColor: '#7c3aed', borderBottomRightRadius: 4 },
  aiBubble: { backgroundColor: '#1e293b', borderBottomLeftRadius: 4 },
  msgText: { fontSize: 16, lineHeight: 22 },
  chatImg: { width: width * 0.6, height: 160, borderRadius: 16, marginBottom: 10 },
  inputContainer: { padding: 20, backgroundColor: '#0f172a', borderTopLeftRadius: 30, borderTopRightRadius: 30 },
  inputRow: { flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, backgroundColor: '#1e293b', borderRadius: 25, paddingHorizontal: 20, paddingVertical: 12, color: '#fff', fontSize: 16 },
  attachBtn: { marginRight: 15 },
  sendBtn: { marginLeft: 15, backgroundColor: '#7c3aed', width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', elevation: 5 },
  previewContainer: { marginBottom: 15, position: 'relative', width: 60 },
  previewImg: { width: 60, height: 60, borderRadius: 12 },
  closeBtn: { position: 'absolute', top: -5, right: -5, backgroundColor: '#ef4444', width: 20, height: 20, borderRadius: 10, justifyContent: 'center', alignItems: 'center' }
});