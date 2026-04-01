import React, { useState, useEffect } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useData } from '@/lib/context'
import { C } from '@/lib/colors'
import { computeTDEE, computeBMI } from '@/lib/ai'
import type { UserProfile } from '@/lib/types'

type Goal = UserProfile['goal']
type Activity = UserProfile['activityLevel']
type Gender = UserProfile['gender']

const GOALS: { value: Goal; label: string }[] = [
  { value: 'muscle_gain', label: 'Muscle Gain' },
  { value: 'fat_loss', label: 'Fat Loss' },
  { value: 'strength', label: 'Strength' },
  { value: 'maintenance', label: 'Maintenance' },
]

const ACTIVITIES: { value: Activity; label: string }[] = [
  { value: 'sedentary', label: 'Sedentary' },
  { value: 'light', label: 'Lightly Active' },
  { value: 'moderate', label: 'Moderately Active' },
  { value: 'active', label: 'Active' },
  { value: 'very_active', label: 'Very Active' },
]

function SelectChips<T extends string>({
  options, value, onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <View style={styles.chips}>
      {options.map(o => (
        <TouchableOpacity
          key={o.value}
          style={[styles.chip, value === o.value && styles.chipActive]}
          onPress={() => onChange(o.value)}
        >
          <Text style={[styles.chipText, value === o.value && styles.chipTextActive]}>{o.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  )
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
      setName(profile.name)
      setAge(String(profile.age))
      setHeight(String(profile.height))
      setGender(profile.gender)
      setGoal(profile.goal)
      setActivity(profile.activityLevel)
    }
  }, [profile])

  const latestMetric = bodyMetrics[0]
  const weight = latestMetric?.weight ?? 75
  const bmi = height ? computeBMI(weight, parseFloat(height)) : null
  const tdee = profile ? computeTDEE(profile, weight) : null

  function getBMICategory(bmi: number) {
    if (bmi < 18.5) return { label: 'Underweight', color: C.blue }
    if (bmi < 25) return { label: 'Normal', color: C.green }
    if (bmi < 30) return { label: 'Overweight', color: C.amber }
    return { label: 'Obese', color: C.red }
  }

  async function handleSave() {
    if (!name.trim()) { Alert.alert('Error', 'Name is required'); return }
    const ageNum = parseInt(age)
    const heightNum = parseFloat(height)
    if (isNaN(ageNum) || ageNum < 10 || ageNum > 120) { Alert.alert('Error', 'Enter a valid age'); return }
    if (isNaN(heightNum) || heightNum < 100 || heightNum > 250) { Alert.alert('Error', 'Enter a valid height in cm'); return }

    await saveProfile({
      name: name.trim(),
      age: ageNum,
      height: heightNum,
      gender,
      goal,
      activityLevel: activity,
    })
    setDirty(false)
    Alert.alert('Saved', 'Profile updated successfully')
  }

  function mark() { setDirty(true) }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {/* Stats card */}
      {(bmi !== null || tdee !== null) && (
        <View style={styles.statsCard}>
          {bmi !== null && (() => {
            const cat = getBMICategory(bmi)
            return (
              <View style={styles.statItem}>
                <Text style={styles.statNum}>{bmi}</Text>
                <Text style={styles.statLabel}>BMI</Text>
                <Text style={[styles.statCat, { color: cat.color }]}>{cat.label}</Text>
              </View>
            )
          })()}
          <View style={styles.statDivider} />
          {tdee !== null && (
            <View style={styles.statItem}>
              <Text style={styles.statNum}>{tdee}</Text>
              <Text style={styles.statLabel}>TDEE</Text>
              <Text style={styles.statCat}>kcal/day</Text>
            </View>
          )}
          {latestMetric && (
            <>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNum}>{latestMetric.weight.toFixed(1)}</Text>
                <Text style={styles.statLabel}>Weight</Text>
                <Text style={styles.statCat}>kg</Text>
              </View>
            </>
          )}
        </View>
      )}

      {/* Form */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Personal Info</Text>

        <Text style={styles.fieldLabel}>Name</Text>
        <TextInput style={styles.input} value={name} onChangeText={v => { setName(v); mark() }} placeholder="Your name" placeholderTextColor={C.textMuted} />

        <View style={styles.row}>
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
        <SelectChips
          options={[
            { value: 'male' as Gender, label: 'Male' },
            { value: 'female' as Gender, label: 'Female' },
            { value: 'other' as Gender, label: 'Other' },
          ]}
          value={gender}
          onChange={v => { setGender(v); mark() }}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Fitness Goal</Text>
        <SelectChips options={GOALS} value={goal} onChange={v => { setGoal(v); mark() }} />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Activity Level</Text>
        <SelectChips options={ACTIVITIES} value={activity} onChange={v => { setActivity(v); mark() }} />
      </View>

      <TouchableOpacity
        style={[styles.saveBtn, !dirty && styles.saveBtnDisabled]}
        onPress={handleSave}
        disabled={!dirty}
      >
        <Ionicons name="checkmark" size={18} color={C.white} />
        <Text style={styles.saveBtnText}>Save Profile</Text>
      </TouchableOpacity>

      <View style={{ height: 32 }} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  content: { padding: 16 },
  statsCard: { flexDirection: 'row', backgroundColor: C.card, borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: C.border, justifyContent: 'space-around' },
  statItem: { alignItems: 'center' },
  statNum: { fontSize: 24, fontWeight: '800', color: C.text },
  statLabel: { fontSize: 12, color: C.textMuted, marginTop: 2 },
  statCat: { fontSize: 11, color: C.textSub, marginTop: 2 },
  statDivider: { width: 1, backgroundColor: C.border, marginVertical: 4 },
  section: { backgroundColor: C.card, borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: C.border },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: C.text, marginBottom: 12 },
  fieldLabel: { fontSize: 12, color: C.textMuted, marginBottom: 6, fontWeight: '600' },
  input: { backgroundColor: C.cardAlt, borderRadius: 10, padding: 12, color: C.text, fontSize: 15, marginBottom: 12, borderWidth: 1, borderColor: C.border },
  row: { flexDirection: 'row', gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: C.cardAlt },
  chipActive: { backgroundColor: C.accent, borderColor: C.accent },
  chipText: { fontSize: 13, color: C.textSub, fontWeight: '500' },
  chipTextActive: { color: C.white, fontWeight: '700' },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.accent, borderRadius: 12, padding: 16, marginTop: 4 },
  saveBtnDisabled: { opacity: 0.5 },
  saveBtnText: { color: C.white, fontSize: 16, fontWeight: '700' },
})
