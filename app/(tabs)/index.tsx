import React, { useMemo, useState } from 'react'
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Modal, TextInput, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Path, Circle } from 'react-native-svg'
import { Ionicons } from '@expo/vector-icons'
import { useData } from '@/lib/context'
import { C } from '@/lib/colors'

function MiniLineChart({ data, color = C.accent, width = 280, height = 80 }: {
  data: number[]; color?: string; width?: number; height?: number
}) {
  if (data.length < 2) return <View style={{ width, height }} />
  const pad = 10
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const pts = data.map((v, i) => ({
    x: pad + (i / (data.length - 1)) * (width - pad * 2),
    y: pad + (1 - (v - min) / range) * (height - pad * 2),
  }))
  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const last = pts[pts.length - 1]
  return (
    <Svg width={width} height={height}>
      <Path d={d} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={last.x} cy={last.y} r={4} fill={color} />
    </Svg>
  )
}

function StatCard({ label, value, unit, color = C.accent, icon }: {
  label: string; value: string | number; unit?: string; color?: string; icon: string
}) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: color + '22' }]}>
        <Ionicons name={icon as any} size={18} color={color} />
      </View>
      <Text style={styles.statValue}>
        {value}<Text style={styles.statUnit}>{unit}</Text>
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  )
}

export default function DashboardScreen() {
  const { profile, bodyMetrics, workouts, todayMacros, addBodyMetric, generateId } = useData()
  const [logModal, setLogModal] = useState(false)
  const [weightInput, setWeightInput] = useState('')
  const [bodyFatInput, setBodyFatInput] = useState('')

  const latestMetric = bodyMetrics[0]
  const weightHistory = useMemo(
    () => [...bodyMetrics].sort((a, b) => a.date.localeCompare(b.date)).slice(-10).map(m => m.weight),
    [bodyMetrics]
  )

  const weekStart = useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() - d.getDay())
    return d.toISOString().split('T')[0]
  }, [])
  const workoutsThisWeek = workouts.filter(w => w.date >= weekStart).length
  const recentWorkouts = workouts.slice(0, 5)

  const greeting = useMemo(() => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  }, [])

  const dateStr = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  async function handleLogWeight() {
    const w = parseFloat(weightInput)
    if (isNaN(w) || w <= 0) {
      Alert.alert('Invalid', 'Please enter a valid weight')
      return
    }
    await addBodyMetric({
      date: new Date().toISOString().split('T')[0],
      weight: w,
      bodyFat: bodyFatInput ? parseFloat(bodyFatInput) : undefined,
    })
    setLogModal(false)
    setWeightInput('')
    setBodyFatInput('')
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.appName}>Fitnote</Text>
            <Text style={styles.greeting}>{greeting}{profile ? `, ${profile.name.split(' ')[0]}` : ''}</Text>
            <Text style={styles.date}>{dateStr}</Text>
          </View>
          <TouchableOpacity style={styles.logBtn} onPress={() => setLogModal(true)}>
            <Ionicons name="add" size={22} color={C.white} />
          </TouchableOpacity>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <StatCard
            label="Weight"
            value={latestMetric ? latestMetric.weight.toFixed(1) : '--'}
            unit=" kg"
            color={C.blue}
            icon="scale"
          />
          <StatCard
            label="Body Fat"
            value={latestMetric?.bodyFat ? latestMetric.bodyFat.toFixed(1) : '--'}
            unit="%"
            color={C.purple}
            icon="body"
          />
          <StatCard
            label="Workouts"
            value={workoutsThisWeek}
            unit="/wk"
            color={C.green}
            icon="barbell"
          />
          <StatCard
            label="Calories"
            value={Math.round(todayMacros.calories)}
            unit=" kcal"
            color={C.amber}
            icon="flame"
          />
        </View>

        {/* Weight Trend */}
        {weightHistory.length >= 2 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Weight Trend</Text>
            <View style={styles.chartRow}>
              <Text style={styles.chartLabel}>{Math.max(...weightHistory).toFixed(1)}</Text>
              <MiniLineChart data={weightHistory} color={C.blue} width={230} height={70} />
              <Text style={styles.chartLabel}>{Math.min(...weightHistory).toFixed(1)}</Text>
            </View>
            <View style={styles.chartFooter}>
              <Text style={styles.chartSub}>{weightHistory.length} readings</Text>
              {latestMetric && (
                <Text style={[styles.chartSub, { color: C.blue }]}>
                  Latest: {latestMetric.weight.toFixed(1)} kg
                </Text>
              )}
            </View>
          </View>
        )}

        {/* Today's Macros */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Today's Nutrition</Text>
          {[
            { label: 'Protein', value: todayMacros.protein, goal: 150, color: C.blue },
            { label: 'Carbs', value: todayMacros.carbs, goal: 250, color: C.amber },
            { label: 'Fat', value: todayMacros.fat, goal: 80, color: C.purple },
          ].map(m => (
            <View key={m.label} style={styles.macroRow}>
              <Text style={styles.macroLabel}>{m.label}</Text>
              <View style={styles.macroBar}>
                <View style={[styles.macroFill, { width: `${Math.min(100, (m.value / m.goal) * 100)}%`, backgroundColor: m.color }]} />
              </View>
              <Text style={styles.macroValue}>{Math.round(m.value)}g</Text>
            </View>
          ))}
        </View>

        {/* Recent Workouts */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Recent Workouts</Text>
          {recentWorkouts.length === 0 ? (
            <Text style={styles.empty}>No workouts yet. Start logging!</Text>
          ) : (
            recentWorkouts.map(w => (
              <View key={w.id} style={styles.workoutRow}>
                <View style={styles.workoutDot} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.workoutName}>{w.name}</Text>
                  <Text style={styles.workoutMeta}>{w.date} · {w.duration} min · {w.exercises.length} exercises</Text>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Log Weight Modal */}
      <Modal visible={logModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Log Body Metrics</Text>
            <TextInput
              style={styles.input}
              placeholder="Weight (kg)"
              placeholderTextColor={C.textMuted}
              keyboardType="decimal-pad"
              value={weightInput}
              onChangeText={setWeightInput}
            />
            <TextInput
              style={styles.input}
              placeholder="Body Fat % (optional)"
              placeholderTextColor={C.textMuted}
              keyboardType="decimal-pad"
              value={bodyFatInput}
              onChangeText={setBodyFatInput}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setLogModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleLogWeight}>
                <Text style={styles.saveBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  appName: { fontSize: 26, fontWeight: '800', color: C.text, letterSpacing: -0.5 },
  greeting: { fontSize: 15, color: C.textSub, marginTop: 2 },
  date: { fontSize: 12, color: C.textMuted, marginTop: 2 },
  logBtn: { backgroundColor: C.accent, width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  statCard: { flex: 1, minWidth: '45%', backgroundColor: C.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.border },
  statIcon: { width: 34, height: 34, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  statValue: { fontSize: 22, fontWeight: '700', color: C.text },
  statUnit: { fontSize: 13, fontWeight: '400', color: C.textSub },
  statLabel: { fontSize: 12, color: C.textMuted, marginTop: 2 },
  card: { backgroundColor: C.card, borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: C.border },
  cardTitle: { fontSize: 15, fontWeight: '700', color: C.text, marginBottom: 12 },
  chartRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chartLabel: { fontSize: 10, color: C.textMuted, width: 28, textAlign: 'right' },
  chartFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  chartSub: { fontSize: 11, color: C.textMuted },
  macroRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
  macroLabel: { width: 52, fontSize: 12, color: C.textSub },
  macroBar: { flex: 1, height: 6, backgroundColor: C.border, borderRadius: 3, overflow: 'hidden' },
  macroFill: { height: '100%', borderRadius: 3 },
  macroValue: { width: 40, fontSize: 12, color: C.text, textAlign: 'right' },
  workoutRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 10 },
  workoutDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.accent },
  workoutName: { fontSize: 13, fontWeight: '600', color: C.text },
  workoutMeta: { fontSize: 11, color: C.textMuted, marginTop: 1 },
  empty: { color: C.textMuted, fontSize: 13, textAlign: 'center', paddingVertical: 8 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: C.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, paddingBottom: 40 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: C.text, marginBottom: 16 },
  input: { backgroundColor: C.cardAlt, borderRadius: 10, padding: 12, color: C.text, fontSize: 15, marginBottom: 12, borderWidth: 1, borderColor: C.border },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: { flex: 1, padding: 14, borderRadius: 10, borderWidth: 1, borderColor: C.border, alignItems: 'center' },
  cancelBtnText: { color: C.textSub, fontWeight: '600' },
  saveBtn: { flex: 1, padding: 14, borderRadius: 10, backgroundColor: C.accent, alignItems: 'center' },
  saveBtnText: { color: C.white, fontWeight: '700' },
})
