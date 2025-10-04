import React, { useEffect, useState, useMemo } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Dimensions } from "react-native";
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from "../api/axios";
import { LineChart } from "react-native-chart-kit";

const screenWidth = Dimensions.get("window").width;

export default function SelfTest() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState();
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState(null);
  const [data, setData] = useState(null);

  useEffect(() => {
    const fetchUserInfo = async () => {
      const email = await AsyncStorage.getItem('userEmail');
      const token = await AsyncStorage.getItem('token');
      if (email) setUserEmail(email);
      if (token) setToken(token);
    };
    fetchUserInfo();
  }, []);

  useEffect(() => {
    if (!token) return;

    setLoading(true);
    axios.get('/api/diagnosis/history', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => setData(res.data))
      .catch(() => Alert.alert("오류", "내역을 불러오지 못했습니다."))
      .finally(() => setLoading(false));
  }, [token]);

  const groupedData = useMemo(() => {
    if (!data) return {};
    return data.reduce((acc, item) => {
      const key = item.diagnosisType || "기타";
      if (!acc[key]) acc[key] = [];
      acc[key].push(item);
      return acc;
    }, {});
  }, [data]);

  // 모든 진단 날짜 모으기 및 정렬 (x축)
  const allDates = useMemo(() => {
    if (!data) return [];
    const dateSet = new Set(data.map(item => item.diagnosisDate));
    return Array.from(dateSet).sort((a, b) => new Date(a) - new Date(b));
  }, [data]);

  // 각 그룹별 차트 데이터 생성하는 함수
  const getChartDataForType = (items) => {
    const scoreMap = {};
    items.forEach(item => {
      scoreMap[item.diagnosisDate] = Number(item.diagnosisScore) || 0;
    });

    const dataArr = allDates.map(date => scoreMap[date] ?? 0);
    return {
      labels: allDates,
      datasets: [
        {
          data : dataArr,
          strokeWidth: 2,
        }
      ]
    };
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>호전상태 차트</Text>
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace('../profile')}>
        <Text style={styles.backButtonText}>← 뒤로가기</Text>
      </TouchableOpacity>

      <ScrollView style={{ flex: 1 }}>
        <View style={styles.infoBox}>
          <Text style={styles.infoLabel}>이메일</Text>
          <Text style={styles.infoText}>{userEmail || '정보 없음'}</Text>
        </View>

        {loading && <Text>로딩중...</Text>}
        
        {
          data && data.length > 0
            ? Object.entries(groupedData).map(([type, items]) => (
                <View key={type} style={{ marginBottom: 30 }}>
                  <Text style={styles.chartTitle}>{type}</Text>
                  <LineChart
                    data={getChartDataForType(items)}
                    width={screenWidth-32}
                    height={220}
                    chartConfig={{
                      backgroundColor: '#fff',
                      backgroundGradientFrom: '#fff',
                      backgroundGradientTo: '#fff',
                      decimalPlaces: 1,
                      color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                      labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                      style: {
                        marginVertical: 8,
                        borderRadius: 16,
                      },
                      propsForLabels: {
                        fontSize: 8,
                      },
                      propsForDots: {
                        r: '4',
                        strokeWidth: '2',
                        stroke: '#fff',
                      },
                    }}
                    bezier
                    style={{
                      marginVertical: 8,
                      borderRadius: 16,
                    }}
                  />
                  <View>
                    {items.map((item, index) => (
                      <View key={index} style={styles.itemBox}>
                        <Text>날짜: {item.diagnosisDate}</Text>
                        <Text>점수: {item.diagnosisScore}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ))
            : !loading && <Text>조회 가능한 내역이 없습니다.</Text>
        }

{/* 
        <Text style={styles.sectionTitle}>상세 내역</Text>
        {data && data.length > 0 ? (
          Object.entries(groupedData).map(([type, items]) => (
            <View key={type} style={{ marginBottom: 20 }}>
              <Text style={styles.sectionTitle}>{type}</Text>
              {items.map((item, index) => (
                <View key={index} style={styles.itemBox}>
                  <Text>날짜: {item.diagnosisDate}</Text>
                  <Text>점수: {item.diagnosisScore}</Text>
                </View>
              ))}
            </View>
          ))
        ) : (
          !loading && <Text>조회 가능한 내역이 없습니다.</Text>
        )} */}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  
  container: {
    flex: 1,
    backgroundColor: "#ffff",
    paddingHorizontal: 16,
    paddingTop: 20,
  },

  backButton: {
    marginBottom: 16,
  },

  backButtonText: {
    fontSize: 16,
    color: "#000",
  },

  infoBox: {
    marginBottom: 20,
  },

  infoLabel: {
    fontSize: 16,
    color: '#888',
  },

  infoText: {
    fontSize: 20,
    marginTop: 4,
  },

  title: {
      fontSize: 28,
      fontWeight: 'bold',
      marginBottom: 30,
  },

  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },

  itemBox: {
    padding: 12,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    marginBottom: 10,
    backgroundColor: '#f9f9f9',
  },

});
