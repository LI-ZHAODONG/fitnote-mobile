import React, { useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, TextInput, FlatList, Alert,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useData } from '@/lib/context'
import { C } from '@/lib/colors'
import type { FoodEntry } from '@/lib/types'

const QUICK_FOODS: Omit<FoodEntry, 'id' | 'servings'>[] = [
  { name: 'Chicken Breast', calories: 165, protein: 31, carbs: 0, fat: 3.6, servingSize: 100 },
  { name: 'White Rice', calories: 130, protein: 2.7, carbs: 28, fat: 0.3, servingSize: 100 },
  { name: 'Egg (large)', calories: 78, protein: 6, carbs: 0.6, fat: 5, servingSize: 50 },
  { name: 'Salmon', calories: 208, protein: 20, carbs: 0, fat: 13, servingSize: 100 },
  { name: 'Oatmeal', calories: 389, protein: 17, carbs: 66, fat: 7, servingSize: 100 },
  { name: 'Greek Yogurt', calories: 65, protein: 11, carbs: 4.5, fat: 0.4, servingSize: 100 },
  { name: 'Banana', calories: 89, protein: 1.1, carbs: 23, fat: 0.3, servingSize: 100 },
  { name: 'Sweet Potato', calories: 86, protein: 1.6, carbs: 20, fat: 0.1, servingSize: 100 },
  { name: 'Protein Shake', calories: 120, protein: 25, carbs: 5, fat: 1.5, servingSize: 30 },
  { name: 'Broccoli', calories: 34, protein: 2.8, carbs: 7, fat: 0.4, servingSize: 100 },
]

const GOALS = { calories: 2500, protein: 150, carbs: 250, fat: 80, water: 3000 }

function MacroCircle({ label, value, goal, color }: { label: string; value: number; goal: number; color: string }) {
  const pct = Math.min(1, value / goal)
  const size = 72
  const stroke = 6
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const dash = pct * circ
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <View style={{ width: size, height: size, position: 'relative' }}>
        <View style={[styles.circleBase, { width: size, height: size, borderRadius: size / 2, borderWidth: stroke, borderColor: C.border }]} />
        {/* Overlay arc approximation using a View + border */}
        <View style={[StyleSheet.absoluteFill, { justifyContent: 'center', alignItems: 'center' }]}>
          <Text style={[styles.circleValue, { color }]}>{Math.round(value)}</Text>
        </View>
        <View style={[styles.circleArc, { borderColor: color, width: size, height: size, borderRadius: size / 2, borderWidth: stroke, borderTopColor: 'transparent', borderLeftColor: pct > 0.75 ? color : 'transparent', borderRightColor: pct > 0.25 ? color : 'transparent', transform: [{ rotate: '-90deg' }] }]} />
      </View>
      <Text style={styles.circleLabel}>{label}</Text>
      <Text style={styles.circleGoal}>{Math.round(value)}g / {goal}g</Text>
    </View>
  )
}

function ProgressBar({ label, value, goal, unit, color }: { label: string; value: number; goal: number; unit: string; color: string }) {
  const pct = Math.min(1, value / goal)
  return (
    <View style={styles.progressRow}>
      <View style={styles.progressInfo}>
        <Text style={styles.progressLabel}>{label}</Text>
        <Text style={[styles.progressValue, { color }]}>{Math.round(value)}{unit} / {goal}{unit}</Text>
      </View>
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>
    </View>
  )
}

export default function NutritionScreen() {
  const { todayMacros, todayNutrition, addFoodEntry, updateWater } = useData()
  const [addModal, setAddModal] = useState(false)
  const [tab, setTab] = useState<'quick' | 'custom'>('quick')

  // Custom food form
  const [fname, setFname] = useState('')
  const [fcal, setFcal] = useState('')
  const [fprot, setFprot] = useState('')
  const [fcarb, setFcarb] = useState('')
  const [ffat, setFfat] = useState('')
  const [fservings, setFservings] = useState('1')

  function resetForm() {
    setFname(''); setFcal(''); setFprot(''); setFcarb(''); setFfat(''); setFservings('1')
  }

  async function handleAddCustom() {
    if (!fname.trim() || !fcal.trim()) {
      Alert.alert('Error', 'Food name and calories are required')
      return
    }
    await addFoodEntry({
      name: fname.trim(),
      calories: parseFloat(fcal) || 0,
      protein: parseFloat(fprot) || 0,
      carbs: parseFloat(fcarb) || 0,
      fat: parseFloat(ffat) || 0,
      servingSize: 100,
      servings: parseFloat(fservings) || 1,
    })
    setAddModal(false)
    resetForm()
  }

  async function handleQuickAdd(food: typeof QUICK_FOODS[0]) {
    await addFoodEntry({ ...food, servings: 1 })
    setAddModal(false)
  }

  const todayDate = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.dateLabel}>{todayDate}</Text>

        {/* Calories */}
        <View style={styles.card}>
          <View style={styles.calHeader}>
            <Text style={styles.cardTitle}>Calories</Text>
            <Text style={[styles.calValue, { color: todayMacros.calories > GOALS.calories ? C.red : C.green }]}>
              {Math.round(todayMacros.calories)} / {GOALS.calories} kcal
            </Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, {
              width: `${Math.min(100, (todayMacros.calories / GOALS.calories) * 100)}%`,
              backgroundColor: todayMacros.calories > GOALS.calories ? C.red : C.green,
            }]} />
          </View>
          <Text style={styles.remaining}>
            {Math.max(0, GOALS.calories - Math.round(todayMacros.calories))} kcal remaining
          </Text>
        </View>

        {/* Macros */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Macros</Text>
          <View style={styles.macrosRow}>
            <ProgressBar label="Protein" value={todayMacros.protein} goal={GOALS.protein} unit="g" color={C.blue} />
            <ProgressBar label="Carbs" value={todayMacros.carbs} goal={GOALS.carbs} unit="g" color={C.amber} />
            <ProgressBar label="Fat" value={todayMacros.fat} goal={GOALS.fat} unit="g" color={C.purple} />
          </View>
        </View>

        {/* Water */}
        <View style={styles.card}>
          <View style={styles.waterHeader}>
            <Text style={styles.cardTitle}>💧 Water</Text>
            <Text style={[styles.waterValue, { color: todayMacros.water >= GOALS.water ? C.blue : C.textSub }]}>
              {todayMacros.water}ml / {GOALS.water}ml
            </Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, {
              width: `${Math.min(100, (todayMacros.water / GOALS.water) * 100)}%`,
              backgroundColor: C.blue,
            }]} />
          </View>
          <View style={styles.waterBtns}>
            {[250, 500, 750].map(ml => (
              <TouchableOpacity key={ml} style={styles.waterBtn} onPress={() => updateWater(ml)}>
                <Text style={styles.waterBtnText}>+{ml}ml</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={[styles.waterBtn, { borderColor: C.red + '80' }]} onPress={() => updateWater(-250)}>
              <Text style={[styles.waterBtnText, { color: C.red }]}>-250ml</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Today's Food */}
        <View style={styles.card}>
          <View style={styles.foodHeader}>
            <Text style={styles.cardTitle}>Today's Food</Text>
            <TouchableOpacity onPress={() => setAddModal(true)} style={styles.addBtn}>
              <Ionicons name="add" size={18} color={C.white} />
              <Text style={styles.addBtnText}>Add</Text>
            </TouchableOpacity>
          </View>
          {!todayNutrition || todayNutrition.entries.length === 0 ? (
            <Text style={styles.empty}>No food logged today.</Text>
          ) : (
            todayNutrition.entries.map(entry => (
              <View key={entry.id} style={styles.foodRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.foodName}>{entry.name}</Text>
                  <Text style={styles.foodMacros}>
                    P: {Math.round(entry.protein * entry.servings)}g · C: {Math.round(entry.carbs * entry.servings)}g · F: {Math.round(entry.fat * entry.servings)}g
                  </Text>
                </View>
                <Text style={styles.foodCal}>{Math.round(entry.calories * entry.servings)} kcal</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Add Food Modal */}
      <Modal visible={addModal} animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Food</Text>
            <TouchableOpacity onPress={() => { setAddModal(false); resetForm() }}>
              <Ionicons name="close" size={24} color={C.textSub} />
            </TouchableOpacity>
          </View>

          {/* Tabs */}
          <View style={styles.tabRow}>
            <TouchableOpacity style={[styles.tabBtn, tab === 'quick' && styles.tabBtnActive]} onPress={() => setTab('quick')}>
              <Text style={[styles.tabText, tab === 'quick' && styles.tabTextActive]}>Quick Add</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.tabBtn, tab === 'custom' && styles.tabBtnActive]} onPress={() => setTab('custom')}>
              <Text style={[styles.tabText, tab === 'custom' && styles.tabTextActive]}>Custom</Text>
            </TouchableOpacity>
          </View>

          {tab === 'quick' ? (
            <FlatList
              data={QUICK_FOODS}
              keyExtractor={item => item.name}
              contentContainerStyle={{ padding: 16 }}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.quickItem} onPress={() => handleQuickAdd(item)}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.quickName}>{item.name}</Text>
                    <Text style={styles.quickMacros}>P: {item.protein}g · C: {item.carbs}g · F: {item.fat}g per {item.servingSize}g</Text>
                  </View>
                  <Text style={styles.quickCal}>{item.calories} kcal</Text>
                  <Ionicons name="add-circle" size={24} color={C.accent} />
                </TouchableOpacity>
              )}
            />
          ) : (
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
              <TextInput style={styles.input} placeholder="Food name *" placeholderTextColor={C.textMuted} value={fname} onChangeText={setFname} />
              <TextInput style={styles.input} placeholder="Calories (kcal) *" placeholderTextColor={C.textMuted} keyboardType="decimal-pad" value={fcal} onChangeText={setFcal} />
              <View style={styles.macroInputRow}>
                <TextInput style={[styles.input, { flex: 1 }]} placeholder="Protein (g)" placeholderTextColor={C.textMuted} keyboardType="decimal-pad" value={fprot} onChangeText={setFprot} />
                <TextInput style={[styles.input, { flex: 1 }]} placeholder="Carbs (g)" placeholderTextColor={C.textMuted} keyboardType="decimal-pad" value={fcarb} onChangeText={setFcarb} />
                <TextInput style={[styles.input, { flex: 1 }]} placeholder="Fat (g)" placeholderTextColor={C.textMuted} keyboardType="decimal-pad" value={ffat} onChangeText={setFfat} />
              </View>
              <TextInput style={styles.input} placeholder="Servings (default 1)" placeholderTextColor={C.textMuted} keyboardType="decimal-pad" value={fservings} onChangeText={setFservings} />
              <TouchableOpacity style={styles.accentBtn} onPress={handleAddCustom}>
                <Text style={styles.accentText}>Add Food</Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  content: { padding: 16, paddingBottom: 32 },
  dateLabel: { fontSize: 13, color: C.textMuted, marginBottom: 12 },
  card: { backgroundColor: C.card, borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: C.border },
  cardTitle: { fontSize: 15, fontWeight: '700', color: C.text, marginBottom: 10 },
  calHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  calValue: { fontSize: 14, fontWeight: '600' },
  remaining: { fontSize: 12, color: C.textMuted, marginTop: 6 },
  progressRow: { marginBottom: 8 },
  progressInfo: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  progressLabel: { fontSize: 12, color: C.textSub },
  progressValue: { fontSize: 12, fontWeight: '600' },
  progressBar: { height: 7, backgroundColor: C.border, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  macrosRow: { gap: 4 },
  waterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  waterValue: { fontSize: 13, fontWeight: '600' },
  waterBtns: { flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' },
  waterBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: C.blue + '60', backgroundColor: C.blue + '15' },
  waterBtnText: { fontSize: 13, color: C.blue, fontWeight: '600' },
  foodHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.accent, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  addBtnText: { color: C.white, fontSize: 13, fontWeight: '600' },
  foodRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.border, gap: 8 },
  foodName: { fontSize: 13, fontWeight: '600', color: C.text },
  foodMacros: { fontSize: 11, color: C.textMuted, marginTop: 2 },
  foodCal: { fontSize: 13, fontWeight: '700', color: C.amber },
  empty: { color: C.textMuted, textAlign: 'center', paddingVertical: 12, fontSize: 13 },
  circleBase: { position: 'absolute' },
  circleArc: { position: 'absolute' },
  circleValue: { fontSize: 14, fontWeight: '700' },
  circleLabel: { fontSize: 12, color: C.textSub },
  circleGoal: { fontSize: 10, color: C.textMuted },
  modalContainer: { flex: 1, backgroundColor: C.bg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 56, borderBottomWidth: 1, borderBottomColor: C.border },
  modalTitle: { fontSize: 20, fontWeight: '700', color: C.text },
  tabRow: { flexDirection: 'row', padding: 12, gap: 8 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.border },
  tabBtnActive: { backgroundColor: C.accent, borderColor: C.accent },
  tabText: { fontSize: 14, fontWeight: '600', color: C.textSub },
  tabTextActive: { color: C.white },
  quickItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 12, padding: 12, marginBottom: 8, gap: 10, borderWidth: 1, borderColor: C.border },
  quickName: { fontSize: 14, fontWeight: '600', color: C.text },
  quickMacros: { fontSize: 11, color: C.textMuted, marginTop: 2 },
  quickCal: { fontSize: 13, fontWeight: '700', color: C.amber, marginRight: 4 },
  input: { backgroundColor: C.card, borderRadius: 10, padding: 13, color: C.text, fontSize: 15, marginBottom: 10, borderWidth: 1, borderColor: C.border },
  macroInputRow: { flexDirection: 'row', gap: 8 },
  accentBtn: { padding: 14, borderRadius: 10, backgroundColor: C.accent, alignItems: 'center', marginTop: 4 },
  accentText: { color: C.white, fontWeight: '700', fontSize: 15 },
})
