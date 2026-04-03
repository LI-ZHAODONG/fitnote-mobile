import React, { useState } from 'react'
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Modal, TextInput, ScrollView, Alert,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import { useData } from '@/lib/context'
import { C } from '@/lib/colors'
import type { Exercise } from '@/lib/types'

const CATEGORIES: Exercise['category'][] = ['chest', 'back', 'shoulders', 'arms', 'legs', 'core', 'cardio', 'other']
const CAT_COLORS: Record<Exercise['category'], string> = {
  chest: C.orange, back: C.blue, shoulders: C.purple, arms: C.cyan,
  legs: C.green, core: C.amber, cardio: C.red, other: C.textSub,
}

type ExDraft = { name: string; category: Exercise['category']; sets: { reps: string; weight: string }[] }

function WorkoutCard({ workout, onDelete }: { workout: any; onDelete: () => void }) {
  const [expanded, setExpanded] = useState(false)
  const totalSets = workout.exercises.reduce((s: number, e: Exercise) => s + e.sets.length, 0)
  return (
    <View style={styles.card}>
      <TouchableOpacity onPress={() => setExpanded(x => !x)} activeOpacity={0.8}>
        <View style={styles.cardHeader}>
          <LinearGradient colors={[C.orangeDim, 'transparent']} style={styles.cardAccentBar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
          <View style={{ flex: 1, paddingLeft: 12 }}>
            <Text style={styles.workoutName}>{workout.name}</Text>
            <Text style={styles.workoutMeta}>{workout.date} · {workout.duration} min</Text>
          </View>
          <View style={styles.cardRight}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{workout.exercises.length} ex · {totalSets} sets</Text>
            </View>
            <TouchableOpacity onPress={onDelete} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={{ marginLeft: 8 }}>
              <Ionicons name="trash-outline" size={16} color={C.red} />
            </TouchableOpacity>
            <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={C.textMuted} style={{ marginLeft: 6 }} />
          </View>
        </View>
      </TouchableOpacity>
      {expanded && (
        <View style={styles.exercises}>
          {workout.exercises.map((ex: Exercise) => (
            <View key={ex.id} style={styles.exRow}>
              <View style={[styles.catDot, { backgroundColor: CAT_COLORS[ex.category] }]} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={styles.exName}>{ex.name}</Text>
                  <Text style={[styles.exCat, { color: CAT_COLORS[ex.category], backgroundColor: CAT_COLORS[ex.category] + '22' }]}>{ex.category}</Text>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                  {ex.sets.map((s, i) => (
                    <View key={i} style={styles.setChip}>
                      <Text style={styles.setChipText}>{s.reps}×{s.weight > 0 ? `${s.weight}kg` : 'BW'}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          ))}
          {workout.notes && <Text style={styles.notes}>📝 {workout.notes}</Text>}
        </View>
      )}
    </View>
  )
}

export default function WorkoutsScreen() {
  const { workouts, addWorkout, deleteWorkout, generateId } = useData()
  const [modal, setModal] = useState(false)
  const [wName, setWName] = useState('')
  const [wDate, setWDate] = useState(new Date().toISOString().split('T')[0])
  const [wDuration, setWDuration] = useState('')
  const [wNotes, setWNotes] = useState('')
  const [exercises, setExercises] = useState<ExDraft[]>([])
  const [exName, setExName] = useState('')
  const [exCategory, setExCategory] = useState<Exercise['category']>('chest')
  const [exSets, setExSets] = useState([{ reps: '', weight: '' }])
  const [showExForm, setShowExForm] = useState(false)

  function resetModal() {
    setWName(''); setWDate(new Date().toISOString().split('T')[0])
    setWDuration(''); setWNotes(''); setExercises([])
    setExName(''); setExCategory('chest'); setExSets([{ reps: '', weight: '' }]); setShowExForm(false)
  }

  function saveExercise() {
    if (!exName.trim()) { Alert.alert('Error', 'Enter exercise name'); return }
    const valid = exSets.filter(s => s.reps.trim())
    if (!valid.length) { Alert.alert('Error', 'Add at least one set'); return }
    setExercises(e => [...e, { name: exName.trim(), category: exCategory, sets: valid }])
    setExName(''); setExCategory('chest'); setExSets([{ reps: '', weight: '' }]); setShowExForm(false)
  }

  async function saveWorkout() {
    if (!wName.trim()) { Alert.alert('Error', 'Enter workout name'); return }
    if (!exercises.length) { Alert.alert('Error', 'Add at least one exercise'); return }
    await addWorkout({
      date: wDate || new Date().toISOString().split('T')[0],
      name: wName.trim(), duration: parseInt(wDuration) || 60,
      notes: wNotes.trim() || undefined,
      exercises: exercises.map(e => ({
        id: generateId(), name: e.name, category: e.category,
        sets: e.sets.map(s => ({ reps: parseInt(s.reps) || 0, weight: parseFloat(s.weight) || 0 })),
      })),
    })
    setModal(false); resetModal()
  }

  function handleDelete(id: string) {
    Alert.alert('Delete Workout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteWorkout(id) },
    ])
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={workouts}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <WorkoutCard workout={item} onDelete={() => handleDelete(item.id)} />}
        ListHeaderComponent={
          <Text style={styles.countLabel}>{workouts.length} workouts logged</Text>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="barbell-outline" size={48} color={C.textMuted} />
            <Text style={styles.emptyText}>No workouts yet</Text>
            <Text style={styles.emptyHint}>Tap + to log your first session</Text>
          </View>
        }
      />

      <TouchableOpacity style={styles.fab} onPress={() => setModal(true)}>
        <LinearGradient colors={[C.orange, C.orangeLight]} style={styles.fabGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <Ionicons name="add" size={28} color={C.white} />
        </LinearGradient>
      </TouchableOpacity>

      <Modal visible={modal} animationType="slide">
        <View style={styles.modalContainer}>
          <LinearGradient colors={[C.orangeDim, 'transparent']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 200 }} />
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>New Workout</Text>
            <TouchableOpacity onPress={() => { setModal(false); resetModal() }} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={C.textSub} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <TextInput style={styles.input} placeholder="Workout name" placeholderTextColor={C.textMuted} value={wName} onChangeText={setWName} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput style={[styles.input, { flex: 1 }]} placeholder="Date (YYYY-MM-DD)" placeholderTextColor={C.textMuted} value={wDate} onChangeText={setWDate} />
              <TextInput style={[styles.input, { flex: 1 }]} placeholder="Duration (min)" placeholderTextColor={C.textMuted} keyboardType="number-pad" value={wDuration} onChangeText={setWDuration} />
            </View>
            <TextInput style={styles.input} placeholder="Notes (optional)" placeholderTextColor={C.textMuted} value={wNotes} onChangeText={setWNotes} />

            {exercises.length > 0 && (
              <View style={{ marginBottom: 12 }}>
                <Text style={styles.sectionLabel}>Added Exercises</Text>
                {exercises.map((e, i) => (
                  <View key={i} style={styles.exChip}>
                    <View style={[styles.catDot, { backgroundColor: CAT_COLORS[e.category] }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.exChipName}>{e.name}</Text>
                      <Text style={styles.exChipMeta}>{e.sets.length} sets · {e.category}</Text>
                    </View>
                    <TouchableOpacity onPress={() => setExercises(ex => ex.filter((_, j) => j !== i))}>
                      <Ionicons name="close-circle" size={20} color={C.red} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {showExForm ? (
              <View style={styles.exForm}>
                <Text style={styles.sectionLabel}>Add Exercise</Text>
                <TextInput style={styles.input} placeholder="Exercise name" placeholderTextColor={C.textMuted} value={exName} onChangeText={setExName} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                  {CATEGORIES.map(cat => (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.catChip, exCategory === cat && { backgroundColor: CAT_COLORS[cat] + '33', borderColor: CAT_COLORS[cat] }]}
                      onPress={() => setExCategory(cat)}
                    >
                      <Text style={[styles.catChipText, exCategory === cat && { color: CAT_COLORS[cat], fontWeight: '700' }]}>{cat}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <Text style={styles.sectionLabel}>Sets</Text>
                {exSets.map((s, i) => (
                  <View key={i} style={styles.setInputRow}>
                    <Text style={styles.setNum}>Set {i + 1}</Text>
                    <TextInput style={[styles.input, styles.setInput]} placeholder="Reps" placeholderTextColor={C.textMuted} keyboardType="number-pad" value={s.reps} onChangeText={v => setExSets(sets => sets.map((st, j) => j === i ? { ...st, reps: v } : st))} />
                    <TextInput style={[styles.input, styles.setInput]} placeholder="kg" placeholderTextColor={C.textMuted} keyboardType="decimal-pad" value={s.weight} onChangeText={v => setExSets(sets => sets.map((st, j) => j === i ? { ...st, weight: v } : st))} />
                  </View>
                ))}
                <TouchableOpacity style={styles.addSetBtn} onPress={() => setExSets(s => [...s, { reps: '', weight: '' }])}>
                  <Ionicons name="add" size={15} color={C.orange} />
                  <Text style={styles.addSetText}>Add Set</Text>
                </TouchableOpacity>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowExForm(false)}>
                    <Text style={styles.cancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={{ flex: 1, borderRadius: 12, overflow: 'hidden' }} onPress={saveExercise}>
                    <LinearGradient colors={[C.orange, C.orangeLight]} style={styles.accentBtn}>
                      <Text style={styles.accentText}>Add Exercise</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity style={styles.addExBtn} onPress={() => setShowExForm(true)}>
                <Ionicons name="add-circle-outline" size={20} color={C.orange} />
                <Text style={styles.addExText}>Add Exercise</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={{ borderRadius: 14, overflow: 'hidden', marginTop: 16, marginBottom: 60 }} onPress={saveWorkout}>
              <LinearGradient colors={[C.orange, C.orangeLight]} style={[styles.accentBtn, { padding: 16 }]}>
                <Text style={[styles.accentText, { fontSize: 16 }]}>Save Workout</Text>
              </LinearGradient>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  list: { padding: 16, paddingBottom: 90 },
  countLabel: { fontSize: 12, color: C.textMuted, marginBottom: 10 },
  card: { backgroundColor: C.card, borderRadius: 16, marginBottom: 10, borderWidth: 1, borderColor: C.cardBorder, overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  cardAccentBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  cardRight: { flexDirection: 'row', alignItems: 'center' },
  badge: { backgroundColor: C.orangeDim, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: C.orangeBorder },
  badgeText: { fontSize: 10, color: C.orange, fontWeight: '700' },
  workoutName: { fontSize: 15, fontWeight: '700', color: C.text },
  workoutMeta: { fontSize: 11, color: C.textMuted, marginTop: 2 },
  exercises: { borderTopWidth: 1, borderTopColor: C.cardBorder, padding: 12, gap: 10 },
  exRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  catDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  exName: { fontSize: 13, fontWeight: '600', color: C.text },
  exCat: { fontSize: 10, fontWeight: '700', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  setChip: { backgroundColor: C.cardAlt, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: C.cardBorder },
  setChipText: { fontSize: 11, color: C.textSub, fontWeight: '600' },
  notes: { fontSize: 12, color: C.textMuted, fontStyle: 'italic', marginTop: 4 },
  emptyState: { alignItems: 'center', paddingTop: 60, gap: 10 },
  emptyText: { fontSize: 16, fontWeight: '700', color: C.textSub },
  emptyHint: { fontSize: 13, color: C.textMuted },
  fab: { position: 'absolute', bottom: 24, right: 20, borderRadius: 28, overflow: 'hidden', shadowColor: C.orangeGlow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 12, elevation: 8 },
  fabGrad: { width: 56, height: 56, justifyContent: 'center', alignItems: 'center' },
  modalContainer: { flex: 1, backgroundColor: C.bg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 60 },
  modalTitle: { fontSize: 22, fontWeight: '800', color: C.text },
  closeBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder, justifyContent: 'center', alignItems: 'center' },
  modalScroll: { flex: 1, paddingHorizontal: 16 },
  input: { backgroundColor: C.card, borderRadius: 12, padding: 13, color: C.text, fontSize: 15, marginBottom: 10, borderWidth: 1, borderColor: C.cardBorderLight },
  sectionLabel: { fontSize: 12, fontWeight: '700', color: C.textSub, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8 },
  exChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 12, padding: 10, marginBottom: 6, gap: 10, borderWidth: 1, borderColor: C.cardBorder },
  exChipName: { fontSize: 13, fontWeight: '700', color: C.text },
  exChipMeta: { fontSize: 11, color: C.textMuted },
  exForm: { backgroundColor: C.card, borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: C.cardBorder },
  catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: C.cardAlt, marginRight: 6, borderWidth: 1, borderColor: C.cardBorder },
  catChipText: { fontSize: 12, color: C.textSub },
  setInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  setNum: { width: 44, fontSize: 12, color: C.textMuted },
  setInput: { flex: 1, marginBottom: 0, textAlign: 'center' },
  addSetBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 8 },
  addSetText: { color: C.orange, fontSize: 13, fontWeight: '700' },
  cancelBtn: { flex: 1, padding: 13, borderRadius: 12, borderWidth: 1, borderColor: C.cardBorder, alignItems: 'center' },
  cancelText: { color: C.textSub, fontWeight: '600' },
  accentBtn: { alignItems: 'center', padding: 13, justifyContent: 'center' },
  accentText: { color: C.white, fontWeight: '800', fontSize: 15 },
  addExBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: C.orangeBorder, justifyContent: 'center', backgroundColor: C.orangeDim },
  addExText: { color: C.orange, fontSize: 14, fontWeight: '700' },
})
