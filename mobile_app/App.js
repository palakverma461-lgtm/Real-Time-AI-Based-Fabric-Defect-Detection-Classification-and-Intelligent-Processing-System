import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, SafeAreaView, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Scan, Activity, Thermometer, ShieldCheck, Zap } from 'lucide-react-native';

const API_BASE = "http://192.168.1.100:8000"; // Replace with your laptop's Local IP

export default function App() {
  const [data, setData] = useState({ 
    status: 'OFFLINE', 
    hardware: { sensors: { line_speed: 0, temperature: 0 } },
    stats: { total: 0, defect_rate: 0 }
  });

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch(`${API_BASE}/status`);
        const stData = await res.json();
        const statsRes = await fetch(`${API_BASE}/stats`);
        const statsData = await statsRes.json();
        
        setData({ 
          status: 'ONLINE', 
          hardware: stData.hardware, 
          stats: statsData 
        });
      } catch (e) {
        setData(d => ({ ...d, status: 'OFFLINE' }));
      }
    };
    const timer = setInterval(fetchStatus, 5000);
    return () => clearInterval(timer);
  }, []);

  const StatusCard = ({ label, value, unit, icon: Icon, color }) => (
    <View style={styles.card}>
      <View style={[styles.iconContainer, { backgroundColor: color + '20' }]}>
        <Icon size={24} color={color} />
      </View>
      <View>
        <Text style={styles.cardLabel}>{label}</Text>
        <Text style={[styles.cardValue, { color }]}>{value}{unit}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>FABRIQS AI</Text>
            <Text style={styles.subtitle}>Mobile Field Monitor</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: data.status === 'ONLINE' ? '#10b981' : '#ef4444' }]}>
            <Text style={styles.statusText}>{data.status}</Text>
          </View>
        </View>

        <View style={styles.statGrid}>
          <StatusCard label="Yield" value={100 - data.stats.defect_rate} unit="%" icon={ShieldCheck} color="#10b981" />
          <StatusCard label="Defects" value={data.stats.defect_rate} unit="%" icon={Zap} color="#ef4444" />
          <StatusCard label="Speed" value={data.hardware.sensors.line_speed} unit=" m/m" icon={Activity} color="#6366f1" />
          <StatusCard label="Temp" value={data.hardware.sensors.temperature} unit="°C" icon={Thermometer} color="#f59e0b" />
        </View>

        <View style={[styles.mainCard, styles.glass]}>
          <Text style={styles.mainTitle}>Real-time Terminal</Text>
          <View style={styles.terminal}>
            <Text style={styles.terminalText}>[SYS] Connection Established...</Text>
            <Text style={styles.terminalText}>[AI ] Model Loaded Successfully</Text>
            <Text style={styles.terminalText}>[HW ] Sensors Calibrated: 24.5°C</Text>
            <Text style={[styles.terminalText, { color: '#6366f1' }]}>{`[LOG] Line Running at ${data.hardware.sensors.line_speed} m/min`}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.reportButton}>
          <Text style={styles.reportButtonText}>REQUEST QUALITY REPORT</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
  },
  scrollContent: {
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
    marginTop: 20,
  },
  title: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -1,
  },
  subtitle: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '900',
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  card: {
    backgroundColor: 'rgba(30, 41, 59, 0.4)',
    width: '48%',
    padding: 16,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cardLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  cardValue: {
    fontSize: 16,
    fontWeight: '900',
  },
  mainCard: {
    padding: 24,
    borderRadius: 32,
    marginBottom: 32,
  },
  glass: {
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  mainTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 16,
  },
  terminal: {
    backgroundColor: '#000',
    padding: 16,
    borderRadius: 16,
  },
  terminalText: {
    color: '#334155',
    fontFamily: 'monospace',
    fontSize: 12,
    marginBottom: 4,
  },
  reportButton: {
    backgroundColor: '#6366f1',
    padding: 20,
    borderRadius: 24,
    alignItems: 'center',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  reportButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 2,
  }
});
