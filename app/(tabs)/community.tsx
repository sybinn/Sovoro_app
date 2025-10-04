import React, { useState, useEffect, useCallback, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Alert } from "react-native";
import axios from '../api/axios';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const tabs = [
  { key: "notice", label: "공지사항" },
  { key: "suggestion", label: "건의사항" },
  { key: "cardNews", label: "카드뉴스" },
];

export default function Community() {
  const [category, setCategory] = useState("notice");
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState(null); 
  const router = useRouter();
  const alertShown = useRef(false);

  useFocusEffect(
    useCallback(() => {
      const checkLoginStatus = async () => {
        if (alertShown.current) {
          return;
        }
        const userToken = await AsyncStorage.getItem('token');
        setToken(userToken);
        if (!userToken) {
          alertShown.current = true;
          Alert.alert(
            "인증 오류", 
            "이 페이지에 접근하려면 로그인이 필요합니다.",
            [
              { text: "확인", onPress: () => router.replace('/login') }
            ]
          );
        }
      };
      checkLoginStatus();
      return () => {
        alertShown.current = false;
      };
    }, [router])
  );
  useEffect(() => {
    if (token && category === "suggestion") {
      fetchPosts();
    }
  }, [category, token]);


  const fetchPosts = async () => {
    setLoading(true);
    try {
      const response = await axios.get("/api/community-posts", {
        headers: { 
          'Authorization': `Bearer ${token}` 
        }
      });
      setPosts(response.data);
    } catch (error) {
      console.error("게시글을 불러오는 중 오류 발생:", error);
    } finally {
      setLoading(false);
    }
  };

  // 게시물 불러오기
  const renderPostItem = ({ item }) => (
    <View style={styles.postItem}>
      <Text style={styles.postTitle}>{item.title}</Text>
      <Text style={styles.postUser}>작성자: {item.nickname}</Text>
      <Text style={styles.postDate}>작성일: {new Date(item.createdAt).toLocaleDateString()}</Text>
    </View>
  );

  const renderTabContent = () => {
    switch (category) {
      case "notice":
        return <Text style={styles.contentText}>공지사항 내용</Text>;
      case "suggestion":
        if (loading) {
          return <ActivityIndicator size="large" color="#0000ff" />;
        }
        return (
          <FlatList
            data={posts}
            renderItem={renderPostItem}
            keyExtractor={(item) => item.id}
            style={styles.listContainer}
            ListEmptyComponent={<Text>게시글이 없습니다.</Text>}
          />
        );
      case "cardNews":
        return <Text style={styles.contentText}>카드뉴스 내용</Text>;
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tabButton, category === tab.key && styles.activeTab]}
            onPress={() => setCategory(tab.key)}
          >
            <Text style={[styles.tabLabel, category === tab.key && styles.activeTabLabel]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.contentBox}>
        {renderTabContent()}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    justifyContent: "flex-start"
  },
  tabBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    marginVertical: 20,
    marginHorizontal: 12,
    backgroundColor: "#ffff",
    borderRadius: 16,
    height: 50,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 2,
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 14,
  },
  activeTab: {
    backgroundColor: "#f2f2f2",
  },
  tabLabel: {
    fontSize: 17,
    fontWeight: "500",
    color: "#000",
  },
  activeTabLabel: {
    fontWeight: "bold",
    color: "#000",
  },
  contentBox: {
    flex: 1,
    backgroundColor: "#f2f2f2",
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 2,
  },
  contentText: {
    fontSize: 19,
    color: "#444",
    textAlign: "center"
  },
  listContainer: {
    width: '100%',
  },
  postItem: {
    backgroundColor: "#fff",
    padding: 15,
    marginVertical: 8,
    borderRadius: 10,
    width: "100%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  postTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
    color: "#333",
  },
  postUser: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  postDate: {
    fontSize: 12,
    color: "#999",
  },
});
