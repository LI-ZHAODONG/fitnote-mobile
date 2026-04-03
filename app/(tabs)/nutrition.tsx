import React, { useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, TextInput, FlatList,Alert,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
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

function MacroBar({ label, value, goal, color, glow, dim }: {
  label: string; value: number; goal: number; color: string; glow: string; dim: string
}) {
  const pct = Math.min(1, value / goal)
  return (
    <View style={styles.macroBar}>
      <View style={styles.macroBarInfo}>
        <Text style={styles.macroBarLabel}>{label}</Text>
        <Text style={[styles.macroBarValue, { color, textShadowColor: glow, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 8 }]}>
          {Math.round(value)}g
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: dim }]}>
        <LinearGradient
          colors={[color, color + 'aa']}
          style={[styles.fill, { width: `${pct * 100}%` }]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        />
      </View>
      <Text style={styles.macroGoal}>{Math.round(value)}/{goal}g</Text>
    </View>
  )
}

export default function NutritionScreen() {
  const { todayMacros, todayNutrition, addFoodEntry, updateWater } = useData()
  const [addModal, setAddModal] = useState(false)
  const [tab, setTab] = useState<'quick' | 'custom'>('quick')
  const [fname, setFname] = useState('')
  const [fcal, setFcal] = useState('')
  const [fprot, setFprot] = useState('')
  const [fcarb, setFcarb] = useState('')
  const [ffat, setFfat] = useState('')
  const [fservings, setFservings] = useState('1')

  function resetForm() { setFname(''); setFcal(''); setFprot(''); setFcarb(''); setFfat(''); setFservings('1') }

  async function handleAddCustom() {
    if (!fname.trim() || !fcal.trim()) { Alert.alert('Error', 'Name and calories required'); return }
    await addFoodEntry({ name: fname.trim(), calories: parseFloat(fcal) || 0, protein: parseFloat(fprot) || 0, carbs: parseFloat(fcarb) || 0, fat: parseFloat(ffat) || 0, servingSize: 100, servings: parseFloat(fservings) || 1 })
    setAddModal(false); resetForm()
  }

  async function handleQuickAdd(food: typeof QUICK_FOODS[0]) {
    await addFoodEntry({ ...food, servings: 1 })
    setAddModal(false)
  }

  const calPct = Math.min(1, todayMacros.calories / GOALS.calories)
  const waterPct = Math.min(1, todayMacros.water / GOALS.water)
  const todayDate = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.dateLabel}>{todayDate}</Text>

        {/* Calorie Card */}
        <View style={styles.calCard}>
          <LinearGradient colors={[C.orangeDim, 'transparent']} style={StyleSheet.absoluteFill} />
          <View style={styles.calCardHeader}>
            <View>
              <Text style={styles.calCardLabel}>Daily Calories</Text>
              <Text style={[styles.calCardValue, { color: calPct > 1 ? C.red : C.orange }]}>
                {Math.round(todayMacros.calories)}
                <Text style={styles.calCardGoal}> / {GOALS.calories} kcal</Text>
              </Text>
            </View>
            <View style={[styles.calRingWrap, { borderColor: calPct > 1 ? C.red : C.orange }]}>
              <Text style={[styles.calRingPct, { color: calPct > 1 ? C.red : C.orange }]}>{Math.round(calPct * 100)}%</Text>
            </View>
          </View>
          <View style={[styles.calTrack, { backgroundColor: C.orangeDim }]}>
            <LinearGradient
              colors={calPct > 1 ? [C.red, C.red + 'aa'] : [C.orange, C.orangeLight]}
              style={[styles.calFill, { width: `${Math.min(100, calPct * 100)}%` }]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            />
          </View>
          <Text style={styles.calRemain}>
            {Math.max(0, GOALS.calories - Math.round(todayMacros.calories))} kcal remaining
          </Text>
        </View>

        {/* Macros */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Macros</Text>
          <MacroBar label="Protein" value={todayMacros.protein} goal={GOALS.protein} color={C.blue} glow={C.blueGlow} dim={C.blueDim} />
          <MacroBar label="Carbs" value={todayMacros.carbs} goal={GOALS.carbs} color={C.amber} glow={C.amberGlow} dim={C.amberDim} />
          <MacroBar label="Fat" value={todayMacros.fat} goal={GOALS.fat} color={C.purple} glow={C.purpleGlow} dim={C.purpleDim} />
        </View>

        {/* Water */}
        <View style={styles.card}>
          <View style={styles.waterHeader}>
            <Text style={styles.cardTitle}>💧 Water</Text>
            <Text style={[styles.waterValue, { color: waterPct >= 1 ? C.cyan : C.textSub }]}>
              {todayMacros.water}ml / {GOALS.water}ml
            </Text>
          </View>
          <View style={[styles.calTrack, { backgroundColor: C.cyanDim, marginBottom: 12 }]}>
            <LinearGradient
              colors={[C.cyan, C.blue]}
              style={[styles.calFill, { width: `${Math.min(100, waterPct * 100)}%` }]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            />
          </View>
          <View style={styles.waterBtns}>
            {[250, 500, 750].map(ml => (
              <TouchableOpacity key={ml} style={styles.waterBtn} onPress={() => updateWater(ml)}>
                <Text style={styles.waterBtnText}>+{ml}ml</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={[styles.waterBtn, { borderColor: C.redDim, backgroundColor: C.redDim }]} onPress={() => updateWater(-250)}>
              <Text style={[styles.waterBtnText, { color: C.red }]}>-250ml</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Food Log */}
        <View style={styles.card}>
          <View style={styles.foodHeader}>
            <Text style={styles.cardTitle}>Today's Food</Text>
            <TouchableOpacity onPress={() => setAddModal(true)} style={styles.addFoodBtn}>
              <LinearGradient colors={[C.orange, C.orangeLight]} style={styles.addFoodBtnGrad}>
                <Ionicons name="add" size={16} color={C.white} />
                <Text style={styles.addFoodText}>Add</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
          {!todayNutrition || todayNutrition.entries.length === 0 ? (
            <View style={styles.emptyFood}>
              <Ionicons name="restaurant-outline" size={32} color={C.textMuted} />
              <Text style={styles.emptyFoodText}>No food logged today</Text>
            </View>
          ) : (
            todayNutrition.entries.map(entry => (
              <View key={entry.id} style={styles.foodRow}>
                <View style={[styles.foodDot, { backgroundColor: C.orange }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.foodName}>{entry.name}</Text>
                  <Text style={styles.foodMacros}>P {Math.round(entry.protein * entry.servings)}g · C {Math.round(entry.carbs * entry.servings)}g · F {Math.round(entry.fat * entry.servings)}g</Text>
                </View>
                <Text style={[styles.foodCal, { color: C.amber }]}>{Math.round(entry.calories * entry.servings)}</Text>
                <Text style={styles.foodCalUnit}> kcal</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Add Food Modal */}
      <Modal visible={addModal} animationType="slide">
        <View style={styles.modalContainer}>
          <LinearGradient colors={[C.orangeDim, 'transparent']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 160 }} />
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Food</Text>
            <TouchableOpacity onPress={() => { setAddModal(false); resetForm() }} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={C.textSub} />
            </TouchableOpacity>
          </View>
          <View style={styles.tabRow}>
            {(['quick', 'custom'] as const).map(t => (
              <TouchableOpacity key={t} style={[styles.tabBtn, tab === t && styles.tabBtnActive]} onPress={() => setTab(t)}>
                {tab === t ? (
                  <LinearGradient colors={[C.orange, C.orangeLight]} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
                ) : null}
                <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t === 'quick' ? 'Quick Add' : 'Custom'}</Text>
              </TouchableOpacity>
            ))}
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
                    <Text style={styles.quickMacros}>P:{item.protein}g · C:{item.carbs}g · F:{item.fat}g per {item.servingSize}g</Text>
                  </View>
                  <Text style={[styles.quickCal, { color: C.amber }]}>{item.calories}</Text>
                  <Text style={styles.quickCalUnit}> kcal</Text>
                  <View style={styles.addCircle}>
                    <Ionicons name="add" size={16} color={C.orange} />
                  </View>
                </TouchableOpacity>
              )}
            />
          ) : (
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
              <TextInput style={styles.input} placeholder="Food name *" placeholderTextColor={C.textMuted} value={fname} onChangeText={setFname} />
              <TextInput style={styles.input} placeholder="Calories (kcal) *" placeholderTextColor={C.textMuted} keyboardType="decimal-pad" value={fcal} onChangeText={setFcal} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput style={[styles.input, { flex: 1 }]} placeholder="Protein (g)" placeholderTextColor={C.textMuted} keyboardType="decimal-pad" value={fprot} onChangeText={setFprot} />
                <TextInput style={[styles.input, { flex: 1 }]} placeholder="Carbs (g)" placeholderTextColor={C.textMuted} keyboardType="decimal-pad" value={fcarb} onChangeText={setFcarb} />
                <TextInput style={[styles.input, { flex: 1 }]} placeholder="Fat (g)" placeholderTextColor={C.textMuted} keyboardType="decimal-pad" value={ffat} onChangeText={setFfat} />
              </View>
              <TextInput style={styles.input} placeholder="Servings (default 1)" placeholderTextColor={C.textMuted} keyboardType="decimal-pad" value={fservings} onChangeText={setFservings} />
              <TouchableOpacity style={{ borderRadius: 14, overflow: 'hidden' }} onPress={handleAddCustom}>
                <LinearGradient colors={[C.orange, C.orangeLight]} style={styles.accentBtn}>
                  <Text style={styles.accentText}>Add Food</Text>
                </LinearGradient>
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
  dateLabel: { fontSize: 12, color: C.textMuted, marginBottom: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8 },
  calCard: { borderRadius: 18, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: C.orangeBorder, overflow: 'hidden', backgroundColor: C.card },
  calCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  calCardLabel: { fontSize: 12, color: C.textMuted, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 },
  calCardValue: { fontSize: 28, fontWeight: '800' },
  calCardGoal: { fontSize: 14, fontWeight: '500', color: C.textSub },
  calRingWrap: { width: 56, height: 56, borderRadius: 28, borderWidth: 3, justifyContent: 'center', alignItems: 'center' },
  calRingPct: { fontSize: 14, fontWeight: '800' },
  calTrack: { height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 6 },
  calFill: { height: '100%', borderRadius: 4 },
  calRemain: { fontSize: 12, color: C.textMuted },
  card: { backgroundColor: C.card, borderRadius: 18, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: C.cardBorder },
  cardTitle: { fontSize: 15, fontWeight: '700', color: C.text, marginBottom: 14 },
  macroBar: { marginBottom: 12 },
  macroBarInfo: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  macroBarLabel: { fontSize: 13, color: C.textSub, fontWeight: '500' },
  macroBarValue: { fontSize: 14, fontWeight: '800' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 3 },
  fill: { height: '100%', borderRadius: 4 },
  macroGoal: { fontSize: 10, color: C.textMuted, textAlign: 'right' },
  waterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  waterValue: { fontSize: 14, fontWeight: '700' },
  waterBtns: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  waterBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: C.cyanDim, backgroundColor: C.cyanDim },
  waterBtnText: { fontSize: 13, color: C.cyan, fontWeight: '700' },
  foodHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  addFoodBtn: { borderRadius: 20, overflow: 'hidden' },
  addFoodBtnGrad: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7 },
  addFoodText: { color: C.white, fontSize: 13, fontWeight: '700' },
  foodRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderTopWidth: 1, borderTopColor: C.cardBorder, gap: 10 },
  foodDot: { width: 3, height: 32, borderRadius: 2 },
  foodName: { fontSize: 13, fontWeight: '600', color: C.text },
  foodMacros: { fontSize: 11, color: C.textMuted, marginTop: 2 },
  foodCal: { fontSize: 15, fontWeight: '800' },
  foodCalUnit: { fontSize: 11, color: C.textMuted },
  emptyFood: { alignItems: 'center', paddingVertical: 20, gap: 8 },
  emptyFoodText: { color: C.textMuted, fontSize: 13 },
  modalContainer: { flex: 1, backgroundColor: C.bg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 60 },
  modalTitle: { fontSize: 22, fontWeight: '800', color: C.text },
  closeBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder, justifyContent: 'center', alignItems: 'center' },
  tabRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 4 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder, overflow: 'hidden' },
  tabBtnActive: { borderColor: C.orange },
  tabText: { fontSize: 14, fontWeight: '700', color: C.textSub },
  tabTextActive: { color: C.white },
  quickItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 14, padding: 12, marginBottom: 8, gap: 10, borderWidth: 1, borderColor: C.cardBorder },
  quickName: { fontSize: 14, fontWeight: '700', color: C.text },
  quickMacros: { fontSize: 11, color: C.textMuted, marginTop: 2 },
  quickCal: { fontSize: 16, fontWeight: '800' },
  quickCalUnit: { fontSize: 11, color: C.textMuted },
  addCircle: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.orangeDim, borderWidth: 1, borderColor: C.orangeBorder, justifyContent: 'center', alignItems: 'center' },
  input: { backgroundColor: C.card, borderRadius: 12, padding: 13, color: C.text, fontSize: 15, marginBottom: 10, borderWidth: 1, borderColor: C.cardBorderLight },
  accentBtn: { padding: 15, alignItems: 'center' },
  accentText: { color: C.white, fontWeight: '800', fontSize: 15 },
})
