import React, { useState } from 'react'
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Modal, TextInput, ScrollView, Alert,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useData } from '@/lib/context'
import { C } from '@/lib/colors'
import type { Exercise } from '@/lib/types'

const CATEGORIES: Exercise['category'][] = ['chest', 'back', 'shoulders', 'arms', 'legs', 'core', 'cardio', 'other']

type ExDraft = {
  name: string
  category: Exercise['category']
  sets: Array<{ reps: string; weight: string }>
}

function WorkoutCard({ workout, onDelete }: { workout: any; onDelete: () => void }) {
  const [expanded, setExpanded] = useState(false)
  const totalSets = workout.exercises.reduce((s: number, e: Exercise) => s + e.sets.length, 0)
  return (
    <View style={styles.card}>
      <TouchableOpacity onPress={() => setExpanded(x => !x)} activeOpacity={0.8}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.workoutName}>{workout.name}</Text>
            <Text style={styles.workoutMeta}>
              {workout.date} · {workout.duration} min · {workout.exercises.length} exercises · {totalSets} sets
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TouchableOpacity onPress={onDelete} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="trash-outline" size={18} color={C.red} />
            </TouchableOpacity>
            <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={C.textMuted} />
          </View>
        </View>
      </TouchableOpacity>
      {expanded && (
        <View style={styles.exercises}>
          {workout.exercises.map((ex: Exercise) => (
            <View key={ex.id} style={styles.exRow}>
              <View style={styles.exHeader}>
                <Text style={styles.exName}>{ex.name}</Text>
                <Text style={styles.exCategory}>{ex.category}</Text>
              </View>
              {ex.sets.map((s, i) => (
                <Text key={i} style={styles.setRow}>
                  Set {i + 1}: {s.reps} reps @ {s.weight > 0 ? `${s.weight}kg` : 'BW'}
                </Text>
              ))}
            </View>
          ))}
          {workout.notes ? <Text style={styles.notes}>📝 {workout.notes}</Text> : null}
        </View>
      )}
    </View>
  )
}

export default function WorkoutsScreen() {
  const { workouts, addWorkout, deleteWorkout, generateId } = useData()
  const [modal, setModal] = useState(false)

  // Workout form state
  const [wName, setWName] = useState('')
  const [wDate, setWDate] = useState(new Date().toISOString().split('T')[0])
  const [wDuration, setWDuration] = useState('')
  const [wNotes, setWNotes] = useState('')
  const [exercises, setExercises] = useState<ExDraft[]>([])

  // Current exercise being built
  const [exName, setExName] = useState('')
  const [exCategory, setExCategory] = useState<Exercise['category']>('chest')
  const [exSets, setExSets] = useState([{ reps: '', weight: '' }])
  const [showExForm, setShowExForm] = useState(false)

  function resetModal() {
    setWName(''); setWDate(new Date().toISOString().split('T')[0])
    setWDuration(''); setWNotes(''); setExercises([])
    setExName(''); setExCategory('chest')
    setExSets([{ reps: '', weight: '' }]); setShowExForm(false)
  }

  function addSet() {
    setExSets(s => [...s, { reps: '', weight: '' }])
  }

  function updateSet(idx: number, field: 'reps' | 'weight', val: string) {
    setExSets(s => s.map((st, i) => i === idx ? { ...st, [field]: val } : st))
  }

  function saveExercise() {
    if (!exName.trim()) { Alert.alert('Error', 'Enter exercise name'); return }
    const validSets = exSets.filter(s => s.reps.trim() !== '')
    if (validSets.length === 0) { Alert.alert('Error', 'Add at least one set'); return }
    setExercises(e => [...e, {
      name: exName.trim(),
      category: exCategory,
      sets: validSets,
    }])
    setExName(''); setExCategory('chest')
    setExSets([{ reps: '', weight: '' }]); setShowExForm(false)
  }

  async function saveWorkout() {
    if (!wName.trim()) { Alert.alert('Error', 'Enter workout name'); return }
    if (exercises.length === 0) { Alert.alert('Error', 'Add at least one exercise'); return }
    const dur = parseInt(wDuration) || 60
    await addWorkout({
      date: wDate || new Date().toISOString().split('T')[0],
      name: wName.trim(),
      duration: dur,
      notes: wNotes.trim() || undefined,
      exercises: exercises.map(e => ({
        id: generateId(),
        name: e.name,
        category: e.category,
        sets: e.sets.map(s => ({
          reps: parseInt(s.reps) || 0,
          weight: parseFloat(s.weight) || 0,
        })),
      })),
    })
    setModal(false)
    resetModal()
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
        renderItem={({ item }) => (
          <WorkoutCard workout={item} onDelete={() => handleDelete(item.id)} />
        )}
        ListEmptyComponent={<Text style={styles.empty}>No workouts yet. Tap + to add one!</Text>}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <Text style={styles.count}>{workouts.length} total workouts</Text>
          </View>
        }
      />

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setModal(true)}>
        <Ionicons name="add" size={28} color={C.white} />
      </TouchableOpacity>

      {/* Add Workout Modal */}
      <Modal visible={modal} animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>New Workout</Text>
            <TouchableOpacity onPress={() => { setModal(false); resetModal() }}>
              <Ionicons name="close" size={24} color={C.textSub} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <TextInput style={styles.input} placeholder="Workout name" placeholderTextColor={C.textMuted} value={wName} onChangeText={setWName} />
            <TextInput style={styles.input} placeholder="Date (YYYY-MM-DD)" placeholderTextColor={C.textMuted} value={wDate} onChangeText={setWDate} />
            <TextInput style={styles.input} placeholder="Duration (minutes)" placeholderTextColor={C.textMuted} keyboardType="number-pad" value={wDuration} onChangeText={setWDuration} />
            <TextInput style={styles.input} placeholder="Notes (optional)" placeholderTextColor={C.textMuted} value={wNotes} onChangeText={setWNotes} />

            {/* Exercises added so far */}
            {exercises.length > 0 && (
              <View style={styles.exList}>
                <Text style={styles.sectionLabel}>Exercises ({exercises.length})</Text>
                {exercises.map((e, i) => (
                  <View key={i} style={styles.exChip}>
                    <Text style={styles.exChipName}>{e.name}</Text>
                    <Text style={styles.exChipMeta}>{e.sets.length} sets · {e.category}</Text>
                    <TouchableOpacity onPress={() => setExercises(ex => ex.filter((_, j) => j !== i))}>
                      <Ionicons name="close-circle" size={18} color={C.red} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {/* Add exercise form */}
            {showExForm ? (
              <View style={styles.exForm}>
                <Text style={styles.sectionLabel}>Add Exercise</Text>
                <TextInput style={styles.input} placeholder="Exercise name" placeholderTextColor={C.textMuted} value={exName} onChangeText={setExName} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
                  {CATEGORIES.map(cat => (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.catChip, exCategory === cat && styles.catChipActive]}
                      onPress={() => setExCategory(cat)}
                    >
                      <Text style={[styles.catChipText, exCategory === cat && styles.catChipTextActive]}>{cat}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <Text style={[styles.sectionLabel, { marginTop: 8 }]}>Sets</Text>
                {exSets.map((s, i) => (
                  <View key={i} style={styles.setInputRow}>
                    <Text style={styles.setNum}>Set {i + 1}</Text>
                    <TextInput style={[styles.input, styles.setInput]} placeholder="Reps" placeholderTextColor={C.textMuted} keyboardType="number-pad" value={s.reps} onChangeText={v => updateSet(i, 'reps', v)} />
                    <TextInput style={[styles.input, styles.setInput]} placeholder="kg" placeholderTextColor={C.textMuted} keyboardType="decimal-pad" value={s.weight} onChangeText={v => updateSet(i, 'weight', v)} />
                  </View>
                ))}
                <TouchableOpacity style={styles.addSetBtn} onPress={addSet}>
                  <Ionicons name="add" size={16} color={C.accent} />
                  <Text style={styles.addSetText}>Add Set</Text>
                </TouchableOpacity>
                <View style={styles.rowBtns}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowExForm(false)}>
                    <Text style={styles.cancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.accentBtn} onPress={saveExercise}>
                    <Text style={styles.accentText}>Add Exercise</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity style={styles.addExBtn} onPress={() => setShowExForm(true)}>
                <Ionicons name="add-circle-outline" size={20} color={C.accent} />
                <Text style={styles.addExText}>Add Exercise</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={[styles.accentBtn, { marginTop: 16, marginBottom: 40 }]} onPress={saveWorkout}>
              <Text style={styles.accentText}>Save Workout</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  list: { padding: 16, paddingBottom: 80 },
  listHeader: { marginBottom: 8 },
  count: { fontSize: 12, color: C.textMuted },
  card: { backgroundColor: C.card, borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: C.border },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  workoutName: { fontSize: 16, fontWeight: '700', color: C.text },
  workoutMeta: { fontSize: 12, color: C.textMuted, marginTop: 3 },
  exercises: { marginTop: 12, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 10 },
  exRow: { marginBottom: 10 },
  exHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  exName: { fontSize: 13, fontWeight: '600', color: C.text },
  exCategory: { fontSize: 11, color: C.accent, backgroundColor: C.accent + '22', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  setRow: { fontSize: 12, color: C.textSub, marginLeft: 8 },
  notes: { fontSize: 12, color: C.textMuted, marginTop: 6, fontStyle: 'italic' },
  empty: { color: C.textMuted, textAlign: 'center', marginTop: 60, fontSize: 14 },
  fab: { position: 'absolute', bottom: 24, right: 20, backgroundColor: C.accent, width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', elevation: 4 },
  modalContainer: { flex: 1, backgroundColor: C.bg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 56, borderBottomWidth: 1, borderBottomColor: C.border },
  modalTitle: { fontSize: 20, fontWeight: '700', color: C.text },
  modalScroll: { flex: 1, padding: 16 },
  input: { backgroundColor: C.card, borderRadius: 10, padding: 13, color: C.text, fontSize: 15, marginBottom: 10, borderWidth: 1, borderColor: C.border },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: C.textSub, marginBottom: 8 },
  exList: { marginBottom: 8 },
  exChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.cardAlt, borderRadius: 10, padding: 10, marginBottom: 6, gap: 8, borderWidth: 1, borderColor: C.border },
  exChipName: { flex: 1, fontSize: 14, fontWeight: '600', color: C.text },
  exChipMeta: { fontSize: 12, color: C.textMuted },
  exForm: { backgroundColor: C.card, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: C.border },
  catScroll: { marginBottom: 8 },
  catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: C.cardAlt, marginRight: 6, borderWidth: 1, borderColor: C.border },
  catChipActive: { backgroundColor: C.accent, borderColor: C.accent },
  catChipText: { fontSize: 12, color: C.textSub },
  catChipTextActive: { color: C.white, fontWeight: '600' },
  setInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  setNum: { width: 40, fontSize: 12, color: C.textMuted },
  setInput: { flex: 1, marginBottom: 0, textAlign: 'center' },
  addSetBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 8 },
  addSetText: { color: C.accent, fontSize: 13, fontWeight: '600' },
  rowBtns: { flexDirection: 'row', gap: 10, marginTop: 8 },
  cancelBtn: { flex: 1, padding: 13, borderRadius: 10, borderWidth: 1, borderColor: C.border, alignItems: 'center' },
  cancelText: { color: C.textSub, fontWeight: '600' },
  accentBtn: { flex: 1, padding: 13, borderRadius: 10, backgroundColor: C.accent, alignItems: 'center' },
  accentText: { color: C.white, fontWeight: '700', fontSize: 15 },
  addExBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderRadius: 10, borderWidth: 1, borderColor: C.accent + '60', justifyContent: 'center', marginTop: 4 },
  addExText: { color: C.accent, fontSize: 14, fontWeight: '600' },
})
