import React, { useState, useEffect } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import { useData } from '@/lib/context'
import { C } from '@/lib/colors'
import { computeTDEE, computeBMI } from '@/lib/ai'
import type { UserProfile } from '@/lib/types'

type Goal = UserProfile['goal']
type Activity = UserProfile['activityLevel']
type Gender = UserProfile['gender']

const GOALS: { value: Goal; label: string; icon: string; color: string }[] = [
  { value: 'muscle_gain', label: 'Muscle Gain', icon: 'barbell', color: C.blue },
  { value: 'fat_loss', label: 'Fat Loss', icon: 'flame', color: C.orange },
  { value: 'strength', label: 'Strength', icon: 'trophy', color: C.amber },
  { value: 'maintenance', label: 'Maintenance', icon: 'checkmark-circle', color: C.green },
]

const ACTIVITIES: { value: Activity; label: string; desc: string }[] = [
  { value: 'sedentary', label: 'Sedentary', desc: 'Little or no exercise' },
  { value: 'light', label: 'Lightly Active', desc: '1–3 days/week' },
  { value: 'moderate', label: 'Moderate', desc: '3–5 days/week' },
  { value: 'active', label: 'Active', desc: '6–7 days/week' },
  { value: 'very_active', label: 'Very Active', desc: 'Hard exercise daily' },
]

function getBMIInfo(bmi: number) {
  if (bmi < 18.5) return { label: 'Underweight', color: C.blue }
  if (bmi < 25) return { label: 'Normal', color: C.green }
  if (bmi < 30) return { label: 'Overweight', color: C.amber }
  return { label: 'Obese', color: C.red }
}

export default function ProfileScreen() {
  const { profile, bodyMetrics, saveProfile } = useData()
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [height, setHeight] = useState('')
  const [gender, setGender] = useState<Gender>('male')
  const [goal, setGoal] = useState<Goal>('muscle_gain')
  const [activity, setActivity] = useState<Activity>('moderate')
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (profile) {
      setName(profile.name); setAge(String(profile.age))
      setHeight(String(profile.height)); setGender(profile.gender)
      setGoal(profile.goal); setActivity(profile.activityLevel)
    }
  }, [profile])

  const latestMetric = bodyMetrics[0]
  const weight = latestMetric?.weight ?? 75
  const bmi = height ? computeBMI(weight, parseFloat(height)) : null
  const bmiInfo = bmi ? getBMIInfo(bmi) : null
  const tdee = profile ? computeTDEE(profile, weight) : null

  function mark() { setDirty(true) }

  async function handleSave() {
    if (!name.trim()) { Alert.alert('Error', 'Name is required'); return }
    const ageNum = parseInt(age); const heightNum = parseFloat(height)
    if (isNaN(ageNum) || ageNum < 10) { Alert.alert('Error', 'Enter a valid age'); return }
    if (isNaN(heightNum) || heightNum < 100) { Alert.alert('Error', 'Enter a valid height in cm'); return }
    await saveProfile({ name: name.trim(), age: ageNum, height: heightNum, gender, goal, activityLevel: activity })
    setDirty(false)
    Alert.alert('Saved', 'Profile updated!')
  }

  const selectedGoal = GOALS.find(g => g.value === goal)

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

      {/* Stats Banner */}
      <View style={styles.statsBanner}>
        <LinearGradient colors={[C.orangeDim, C.purpleDim, C.blueDim]} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
        {[
          { label: 'Weight', value: latestMetric ? `${latestMetric.weight.toFixed(1)}` : '--', unit: 'kg', color: C.orange },
          { label: 'BMI', value: bmi ? `${bmi}` : '--', unit: bmiInfo?.label, color: bmiInfo?.color ?? C.textSub },
          { label: 'TDEE', value: tdee ? `${tdee}` : '--', unit: 'kcal', color: C.blue },
        ].map((stat, i) => (
          <React.Fragment key={stat.label}>
            {i > 0 && <View style={styles.divider} />}
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: stat.color, textShadowColor: stat.color + '80', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10 }]}>
                {stat.value}
              </Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
              {stat.unit && <Text style={[styles.statUnit, { color: stat.color + 'aa' }]}>{stat.unit}</Text>}
            </View>
          </React.Fragment>
        ))}
      </View>

      {/* Personal Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Personal Info</Text>
        <Text style={styles.fieldLabel}>Full Name</Text>
        <TextInput style={styles.input} value={name} onChangeText={v => { setName(v); mark() }} placeholder="Your name" placeholderTextColor={C.textMuted} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldLabel}>Age</Text>
            <TextInput style={styles.input} value={age} onChangeText={v => { setAge(v); mark() }} placeholder="28" placeholderTextColor={C.textMuted} keyboardType="number-pad" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldLabel}>Height (cm)</Text>
            <TextInput style={styles.input} value={height} onChangeText={v => { setHeight(v); mark() }} placeholder="178" placeholderTextColor={C.textMuted} keyboardType="decimal-pad" />
          </View>
        </View>
        <Text style={styles.fieldLabel}>Gender</Text>
        <View style={styles.chipRow}>
          {(['male', 'female', 'other'] as Gender[]).map(g => (
            <TouchableOpacity key={g} style={[styles.chip, gender === g && styles.chipActive]} onPress={() => { setGender(g); mark() }}>
              {gender === g && <LinearGradient colors={[C.orange, C.orangeLight]} style={StyleSheet.absoluteFill} />}
              <Text style={[styles.chipText, gender === g && styles.chipTextActive]}>{g}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Fitness Goal */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Fitness Goal</Text>
        <View style={styles.goalGrid}>
          {GOALS.map(g => (
            <TouchableOpacity key={g.value} style={[styles.goalCard, goal === g.value && { borderColor: g.color, backgroundColor: g.color + '18' }]} onPress={() => { setGoal(g.value); mark() }}>
              <View style={[styles.goalIcon, { backgroundColor: g.color + '22', borderColor: g.color + '44' }]}>
                <Ionicons name={g.icon as any} size={20} color={g.color} />
              </View>
              <Text style={[styles.goalLabel, goal === g.value && { color: g.color, fontWeight: '700' }]}>{g.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Activity Level */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Activity Level</Text>
        {ACTIVITIES.map(a => (
          <TouchableOpacity key={a.value} style={[styles.activityRow, activity === a.value && styles.activityRowActive]} onPress={() => { setActivity(a.value); mark() }}>
            {activity === a.value && <LinearGradient colors={[C.orangeDim, 'transparent']} style={StyleSheet.absoluteFill} />}
            <View style={[styles.activityRadio, activity === a.value && { backgroundColor: C.orange, borderColor: C.orange }]}>
              {activity === a.value && <Ionicons name="checkmark" size={12} color={C.white} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.activityLabel, activity === a.value && { color: C.orange }]}>{a.label}</Text>
              <Text style={styles.activityDesc}>{a.desc}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Save */}
      <TouchableOpacity disabled={!dirty} onPress={handleSave} style={{ borderRadius: 14, overflow: 'hidden', opacity: dirty ? 1 : 0.45, marginBottom: 40 }}>
        <LinearGradient colors={[C.orange, C.orangeLight]} style={styles.saveBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
          <Ionicons name="checkmark" size={20} color={C.white} />
          <Text style={styles.saveBtnText}>Save Profile</Text>
        </LinearGradient>
      </TouchableOpacity>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  content: { padding: 16 },
  statsBanner: { flexDirection: 'row', borderRadius: 18, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: C.orangeBorder, overflow: 'hidden', justifyContent: 'space-around', alignItems: 'center' },
  statItem: { alignItems: 'center', flex: 1 },
  statValue: { fontSize: 26, fontWeight: '800' },
  statLabel: { fontSize: 11, color: C.textMuted, marginTop: 3, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  statUnit: { fontSize: 11, marginTop: 2, fontWeight: '600' },
  divider: { width: 1, height: 40, backgroundColor: C.cardBorder },
  section: { backgroundColor: C.card, borderRadius: 18, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: C.cardBorder },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: C.text, marginBottom: 14 },
  fieldLabel: { fontSize: 11, color: C.textMuted, marginBottom: 6, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  input: { backgroundColor: C.cardAlt, borderRadius: 12, padding: 13, color: C.text, fontSize: 15, marginBottom: 12, borderWidth: 1, borderColor: C.cardBorderLight },
  chipRow: { flexDirection: 'row', gap: 8 },
  chip: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: C.cardBorder, alignItems: 'center', overflow: 'hidden', backgroundColor: C.cardAlt },
  chipActive: { borderColor: C.orange },
  chipText: { fontSize: 13, color: C.textSub, fontWeight: '600' },
  chipTextActive: { color: C.white, fontWeight: '800' },
  goalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  goalCard: { flex: 1, minWidth: '45%', backgroundColor: C.cardAlt, borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: C.cardBorder, gap: 8 },
  goalIcon: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  goalLabel: { fontSize: 12, color: C.textSub, fontWeight: '600', textAlign: 'center' },
  activityRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, marginBottom: 6, borderWidth: 1, borderColor: 'transparent', overflow: 'hidden' },
  activityRowActive: { borderColor: C.orangeBorder },
  activityRadio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: C.textMuted, justifyContent: 'center', alignItems: 'center' },
  activityLabel: { fontSize: 14, fontWeight: '600', color: C.text },
  activityDesc: { fontSize: 11, color: C.textMuted, marginTop: 1 },
  saveBtn: { padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  saveBtnText: { color: C.white, fontSize: 16, fontWeight: '800' },
})
