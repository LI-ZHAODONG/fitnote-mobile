import React, { useMemo, useState } from 'react'
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Modal, TextInput, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, { Path, Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg'
import { Ionicons } from '@expo/vector-icons'
import { useData } from '@/lib/context'
import { C } from '@/lib/colors'

function GlowCard({
  color, glow, border, dim, icon, label, value, unit, sub,
}: {
  color: string; glow: string; border: string; dim: string
  icon: string; label: string; value: string | number; unit?: string; sub?: string
}) {
  return (
    <View style={[styles.statCard, { borderColor: border, shadowColor: glow }]}>
      <LinearGradient
        colors={[dim, 'transparent']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      <View style={[styles.statIconWrap, { backgroundColor: dim, borderColor: border }]}>
        <Ionicons name={icon as any} size={17} color={color} />
      </View>
      <Text style={[styles.statValue, { color, textShadowColor: glow, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 12 }]}>
        {value}<Text style={[styles.statUnit, { color: color + 'aa' }]}>{unit}</Text>
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
      {sub && <Text style={[styles.statSub, { color: color + '99' }]}>{sub}</Text>}
    </View>
  )
}

function LineChart({ data, width = 260, height = 80 }: { data: number[]; width?: number; height?: number }) {
  if (data.length < 2) return <View style={{ width, height }} />
  const pad = 12
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const pts = data.map((v, i) => ({
    x: pad + (i / (data.length - 1)) * (width - pad * 2),
    y: pad + (1 - (v - min) / range) * (height - pad * 2),
  }))
  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const area = `${d} L ${pts[pts.length-1].x} ${height} L ${pts[0].x} ${height} Z`
  const last = pts[pts.length - 1]
  return (
    <Svg width={width} height={height}>
      <Defs>
        <SvgGradient id="fill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={C.orange} stopOpacity="0.3" />
          <Stop offset="1" stopColor={C.orange} stopOpacity="0" />
        </SvgGradient>
      </Defs>
      <Path d={area} fill="url(#fill)" />
      <Path d={d} stroke={C.orange} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={last.x} cy={last.y} r={5} fill={C.orange} />
      <Circle cx={last.x} cy={last.y} r={9} fill={C.orangeDim} />
    </Svg>
  )
}

export default function DashboardScreen() {
  const { profile, bodyMetrics, workouts, todayMacros, addBodyMetric } = useData()
  const [logModal, setLogModal] = useState(false)
  const [weightInput, setWeightInput] = useState('')
  const [bodyFatInput, setBodyFatInput] = useState('')

  const latestMetric = bodyMetrics[0]
  const weightHistory = useMemo(
    () => [...bodyMetrics].sort((a, b) => a.date.localeCompare(b.date)).slice(-10).map(m => m.weight),
    [bodyMetrics]
  )

  const weekStart = useMemo(() => {
    const d = new Date(); d.setDate(d.getDate() - d.getDay())
    return d.toISOString().split('T')[0]
  }, [])
  const workoutsThisWeek = workouts.filter(w => w.date >= weekStart).length
  const recentWorkouts = workouts.slice(0, 4)

  const greeting = useMemo(() => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  }, [])
  const dateStr = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })

  async function handleLogWeight() {
    const w = parseFloat(weightInput)
    if (isNaN(w) || w <= 0) { Alert.alert('Invalid', 'Enter a valid weight'); return }
    await addBodyMetric({
      date: new Date().toISOString().split('T')[0],
      weight: w,
      bodyFat: bodyFatInput ? parseFloat(bodyFatInput) : undefined,
    })
    setLogModal(false); setWeightInput(''); setBodyFatInput('')
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.appName}>Fitnote</Text>
              <Text style={styles.greeting}>
                {greeting}{profile ? `, ${profile.name.split(' ')[0]}` : ''}
              </Text>
              <Text style={styles.date}>{dateStr}</Text>
            </View>
            <TouchableOpacity onPress={() => setLogModal(true)} style={styles.logBtn}>
              <LinearGradient colors={[C.orange, C.orangeLight]} style={styles.logBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <Ionicons name="add" size={22} color={C.white} />
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Stat Cards */}
          <View style={styles.statsGrid}>
            <GlowCard
              color={C.orange} glow={C.orangeGlow} border={C.orangeBorder} dim={C.orangeDim}
              icon="scale" label="Weight"
              value={latestMetric ? latestMetric.weight.toFixed(1) : '--'} unit=" kg"
            />
            <GlowCard
              color={C.purple} glow={C.purpleGlow} border={C.purpleBorder} dim={C.purpleDim}
              icon="body" label="Body Fat"
              value={latestMetric?.bodyFat ? latestMetric.bodyFat.toFixed(1) : '--'} unit="%"
            />
            <GlowCard
              color={C.blue} glow={C.blueGlow} border={C.blueBorder} dim={C.blueDim}
              icon="barbell" label="Workouts"
              value={workoutsThisWeek} unit="/wk"
            />
            <GlowCard
              color={C.green} glow={C.greenGlow} border={C.greenBorder} dim={C.greenDim}
              icon="flame" label="Calories"
              value={Math.round(todayMacros.calories)} unit=" kcal"
            />
          </View>

          {/* Weight Trend */}
          {weightHistory.length >= 2 && (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Weight Trend</Text>
                {latestMetric && (
                  <Text style={[styles.cardBadge, { color: C.orange, backgroundColor: C.orangeDim, borderColor: C.orangeBorder }]}>
                    {latestMetric.weight.toFixed(1)} kg
                  </Text>
                )}
              </View>
              <View style={{ alignItems: 'center', marginTop: 8 }}>
                <LineChart data={weightHistory} />
              </View>
              <View style={styles.chartFooter}>
                <Text style={styles.chartMeta}>↓ {Math.min(...weightHistory).toFixed(1)} kg</Text>
                <Text style={styles.chartMeta}>{weightHistory.length} readings</Text>
                <Text style={styles.chartMeta}>↑ {Math.max(...weightHistory).toFixed(1)} kg</Text>
              </View>
            </View>
          )}

          {/* Macros */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Today's Macros</Text>
              <Text style={[styles.cardBadge, { color: C.green, backgroundColor: C.greenDim, borderColor: C.greenBorder }]}>
                {Math.round(todayMacros.calories)} kcal
              </Text>
            </View>
            {[
              { label: 'Protein', value: todayMacros.protein, goal: 150, color: C.blue },
              { label: 'Carbs', value: todayMacros.carbs, goal: 250, color: C.amber },
              { label: 'Fat', value: todayMacros.fat, goal: 80, color: C.purple },
            ].map(m => (
              <View key={m.label} style={styles.macroRow}>
                <Text style={styles.macroLabel}>{m.label}</Text>
                <View style={styles.macroTrack}>
                  <View style={[styles.macroFill, { width: `${Math.min(100, (m.value / m.goal) * 100)}%`, backgroundColor: m.color }]} />
                </View>
                <Text style={[styles.macroVal, { color: m.color }]}>{Math.round(m.value)}g</Text>
              </View>
            ))}
          </View>

          {/* Recent Workouts */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Recent Workouts</Text>
              <Text style={[styles.cardBadge, { color: C.textSub, backgroundColor: C.cardAlt, borderColor: C.cardBorder }]}>
                {workouts.length} total
              </Text>
            </View>
            {recentWorkouts.length === 0 ? (
              <Text style={styles.empty}>No workouts yet — start logging!</Text>
            ) : (
              recentWorkouts.map((w, i) => (
                <View key={w.id} style={[styles.workoutRow, i === recentWorkouts.length - 1 && { borderBottomWidth: 0 }]}>
                  <View style={[styles.workoutAccent, { backgroundColor: C.orange }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.workoutName}>{w.name}</Text>
                    <Text style={styles.workoutMeta}>{w.date} · {w.duration} min · {w.exercises.length} exercises</Text>
                  </View>
                  <Text style={[styles.workoutDur, { color: C.orange }]}>{w.duration}m</Text>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      </SafeAreaView>

      {/* Log Weight Modal */}
      <Modal visible={logModal} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={styles.modalBox}>
            <LinearGradient colors={[C.orangeDim, 'transparent']} style={StyleSheet.absoluteFill} />
            <Text style={styles.modalTitle}>Log Body Metrics</Text>
            <TextInput style={styles.input} placeholder="Weight (kg)" placeholderTextColor={C.textMuted} keyboardType="decimal-pad" value={weightInput} onChangeText={setWeightInput} />
            <TextInput style={styles.input} placeholder="Body Fat % (optional)" placeholderTextColor={C.textMuted} keyboardType="decimal-pad" value={bodyFatInput} onChangeText={setBodyFatInput} />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setLogModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleLogWeight} style={{ flex: 1, borderRadius: 12, overflow: 'hidden' }}>
                <LinearGradient colors={[C.orange, C.orangeLight]} style={styles.saveBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                  <Text style={styles.saveBtnText}>Save</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  content: { padding: 18, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22 },
  appName: { fontSize: 28, fontWeight: '800', color: C.text, letterSpacing: -0.5 },
  greeting: { fontSize: 14, color: C.textSub, marginTop: 2 },
  date: { fontSize: 12, color: C.textMuted, marginTop: 1 },
  logBtn: { borderRadius: 14, overflow: 'hidden' },
  logBtnGrad: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  statCard: {
    flex: 1, minWidth: '46%',
    backgroundColor: C.card,
    borderRadius: 16, borderWidth: 1,
    padding: 14, overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 12,
    elevation: 8,
  },
  statIconWrap: { width: 32, height: 32, borderRadius: 9, borderWidth: 1, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  statValue: { fontSize: 24, fontWeight: '800', color: C.text },
  statUnit: { fontSize: 13, fontWeight: '500' },
  statLabel: { fontSize: 11, color: C.textSub, marginTop: 2, fontWeight: '500' },
  statSub: { fontSize: 10, marginTop: 1 },
  card: {
    backgroundColor: C.card, borderRadius: 18, padding: 16,
    marginBottom: 14, borderWidth: 1, borderColor: C.cardBorder,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: C.text },
  cardBadge: { fontSize: 11, fontWeight: '700', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 20, borderWidth: 1 },
  chartFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  chartMeta: { fontSize: 11, color: C.textMuted },
  macroRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 10 },
  macroLabel: { width: 52, fontSize: 12, color: C.textSub, fontWeight: '500' },
  macroTrack: { flex: 1, height: 7, backgroundColor: C.cardAlt, borderRadius: 4, overflow: 'hidden' },
  macroFill: { height: '100%', borderRadius: 4 },
  macroVal: { width: 42, fontSize: 12, fontWeight: '700', textAlign: 'right' },
  workoutRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.cardBorder, gap: 10 },
  workoutAccent: { width: 3, height: 36, borderRadius: 2 },
  workoutName: { fontSize: 13, fontWeight: '600', color: C.text },
  workoutMeta: { fontSize: 11, color: C.textMuted, marginTop: 2 },
  workoutDur: { fontSize: 13, fontWeight: '700' },
  empty: { color: C.textMuted, textAlign: 'center', paddingVertical: 16, fontSize: 13 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 44, overflow: 'hidden', borderWidth: 1, borderColor: C.orangeBorder },
  modalTitle: { fontSize: 19, fontWeight: '800', color: C.text, marginBottom: 18 },
  input: { backgroundColor: C.cardAlt, borderRadius: 12, padding: 14, color: C.text, fontSize: 15, marginBottom: 12, borderWidth: 1, borderColor: C.cardBorderLight },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 6 },
  cancelBtn: { flex: 1, padding: 15, borderRadius: 12, borderWidth: 1, borderColor: C.cardBorderLight, alignItems: 'center' },
  cancelBtnText: { color: C.textSub, fontWeight: '600' },
  saveBtn: { padding: 15, alignItems: 'center', justifyContent: 'center' },
  saveBtnText: { color: C.white, fontWeight: '800', fontSize: 15 },
})
