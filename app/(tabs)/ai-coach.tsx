import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import { useData } from '@/lib/context'
import { C } from '@/lib/colors'
import { getBodyPrediction, getWorkoutPlan, getNutritionAdvice } from '@/lib/ai'
import type { BodyPredictionResult, WorkoutPlanResult, NutritionAdviceResult } from '@/lib/types'

type LoadingType = 'body' | 'workout' | 'nutrition' | null

function FeatureCard({ icon, color, glow, dim, border, title, desc, onPress, loading }: {
  icon: string; color: string; glow: string; dim: string; border: string
  title: string; desc: string; onPress: () => void; loading: boolean
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} disabled={loading} style={[styles.featureCard, { borderColor: border, shadowColor: glow }]}>
      <LinearGradient colors={[dim, 'transparent']} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
      <View style={[styles.featureIconWrap, { backgroundColor: dim, borderColor: border }]}>
        {loading ? <ActivityIndicator size="small" color={color} /> : <Ionicons name={icon as any} size={24} color={color} />}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.featureTitle, { color }]}>{title}</Text>
        <Text style={styles.featureDesc}>{desc}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={color + '88'} />
    </TouchableOpacity>
  )
}

function InsightRow({ text }: { text: string }) {
  return (
    <View style={styles.insightRow}>
      <View style={styles.insightDot} />
      <Text style={styles.insightText}>{text}</Text>
    </View>
  )
}

function StatBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={[styles.statBox, { borderColor: color + '40' }]}>
      <Text style={[styles.statBoxValue, { color, textShadowColor: color + '80', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 8 }]}>{value}</Text>
      <Text style={styles.statBoxLabel}>{label}</Text>
    </View>
  )
}

function BodyResult({ r }: { r: BodyPredictionResult }) {
  return (
    <View style={styles.resultCard}>
      <View style={styles.resultHeader}>
        <Ionicons name="body" size={18} color={C.blue} />
        <Text style={styles.resultTitle}>Body Composition Forecast</Text>
      </View>
      <View style={styles.statGrid}>
        <StatBox label="1M Weight" value={`${r.weightChange1m > 0 ? '+' : ''}${r.weightChange1m.toFixed(1)}kg`} color={r.weightChange1m < 0 ? C.green : C.amber} />
        <StatBox label="3M Weight" value={`${r.weightChange3m > 0 ? '+' : ''}${r.weightChange3m.toFixed(1)}kg`} color={r.weightChange3m < 0 ? C.green : C.amber} />
        <StatBox label="1M Body Fat" value={`${r.bodyFatChange1m > 0 ? '+' : ''}${r.bodyFatChange1m.toFixed(1)}%`} color={r.bodyFatChange1m < 0 ? C.green : C.red} />
        <StatBox label="Muscle Gain" value={`+${r.muscleGain1m.toFixed(2)}kg`} color={C.blue} />
      </View>
      <Text style={styles.sectionLabel}>Insights</Text>
      {r.insights.map((ins, i) => <InsightRow key={i} text={ins} />)}
      {r.recommendation && (
        <View style={styles.recBox}>
          <Text style={styles.recText}>{r.recommendation}</Text>
        </View>
      )}
    </View>
  )
}

function WorkoutResult({ r }: { r: WorkoutPlanResult }) {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <View style={styles.resultCard}>
      <View style={styles.resultHeader}>
        <Ionicons name="barbell" size={18} color={C.green} />
        <Text style={styles.resultTitle}>Weekly Workout Plan</Text>
      </View>
      {r.weeklyPlan.map((day, i) => (
        <TouchableOpacity key={i} style={styles.dayCard} onPress={() => setOpen(open === i ? null : i)} activeOpacity={0.8}>
          <View style={styles.dayCardHeader}>
            <View style={[styles.dayDot, { backgroundColor: C.green }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.dayName}>{day.day}</Text>
              <Text style={styles.dayFocus}>{day.focus}</Text>
            </View>
            <Ionicons name={open === i ? 'chevron-up' : 'chevron-down'} size={15} color={C.textMuted} />
          </View>
          {open === i && day.exercises.map((ex, j) => (
            <View key={j} style={styles.planEx}>
              <Text style={styles.planExName}>{ex.name}</Text>
              <Text style={styles.planExDetail}>{ex.sets} × {ex.reps} · Rest {ex.rest}</Text>
              {ex.notes ? <Text style={styles.planExNote}>{ex.notes}</Text> : null}
            </View>
          ))}
        </TouchableOpacity>
      ))}
      <Text style={styles.sectionLabel}>Principles</Text>
      {r.principles.map((p, i) => <InsightRow key={i} text={p} />)}
      <View style={styles.recBox}><Text style={styles.recText}>{r.recoveryAdvice}</Text></View>
    </View>
  )
}

function NutritionResult({ r }: { r: NutritionAdviceResult }) {
  return (
    <View style={styles.resultCard}>
      <View style={styles.resultHeader}>
        <Ionicons name="nutrition" size={18} color={C.amber} />
        <Text style={styles.resultTitle}>Nutrition Recommendations</Text>
      </View>
      <View style={styles.statGrid}>
        <StatBox label="Calories" value={`${r.recommendedCalories}`} color={C.orange} />
        <StatBox label="Protein" value={`${r.recommendedProtein}g`} color={C.blue} />
        <StatBox label="Carbs" value={`${r.recommendedCarbs}g`} color={C.amber} />
        <StatBox label="Fat" value={`${r.recommendedFat}g`} color={C.purple} />
      </View>
      <View style={styles.recBox}><Text style={styles.recText}>{r.analysis}</Text></View>
      <Text style={styles.sectionLabel}>Improvements</Text>
      {r.improvements.map((imp, i) => <InsightRow key={i} text={imp} />)}
      <Text style={styles.sectionLabel}>Meal Suggestions</Text>
      {r.mealSuggestions.map((meal, i) => (
        <View key={i} style={styles.mealCard}>
          <Text style={[styles.mealName, { color: C.amber }]}>{meal.meal}</Text>
          <Text style={styles.mealDetail}>{meal.suggestion}</Text>
          <Text style={styles.mealMeta}>{meal.calories} kcal · {meal.protein}g protein</Text>
        </View>
      ))}
      <Text style={styles.sectionLabel}>Supplements</Text>
      {r.supplements.map((s, i) => <InsightRow key={i} text={s} />)}
    </View>
  )
}

export default function AICoachScreen() {
  const { profile, bodyMetrics, workouts, todayMacros } = useData()
  const [loading, setLoading] = useState<LoadingType>(null)
  const [bodyResult, setBodyResult] = useState<BodyPredictionResult | null>(null)
  const [workoutResult, setWorkoutResult] = useState<WorkoutPlanResult | null>(null)
  const [nutritionResult, setNutritionResult] = useState<NutritionAdviceResult | null>(null)

  const weekStart = (() => { const d = new Date(); d.setDate(d.getDate() - d.getDay()); return d.toISOString().split('T')[0] })()
  const wPerWeek = Math.max(workouts.filter(w => w.date >= weekStart).length, 3)

  async function run(type: LoadingType, fn: () => Promise<any>, set: (r: any) => void) {
    if (!profile) { Alert.alert('Profile Required', 'Set up your profile first.'); return }
    setLoading(type)
    try { set(await fn()) }
    catch (e: any) { Alert.alert('Error', e.message || 'Check your API key in .env') }
    finally { setLoading(null) }
  }

  const macros = { protein: todayMacros.protein || 120, carbs: todayMacros.carbs || 200, fat: todayMacros.fat || 70 }
  const weight = bodyMetrics[0]?.weight ?? 75

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Banner */}
      <View style={styles.banner}>
        <LinearGradient colors={[C.orangeDim, C.purpleDim]} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
        <Ionicons name="sparkles" size={18} color={C.orange} />
        <Text style={styles.bannerText}>Powered by Claude AI</Text>
        <View style={[styles.bannerBadge, { backgroundColor: C.orangeDim, borderColor: C.orangeBorder }]}>
          <Text style={[styles.bannerBadgeText, { color: C.orange }]}>claude-opus-4-6</Text>
        </View>
      </View>

      {!process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY && (
        <View style={styles.apiWarn}>
          <Ionicons name="warning" size={16} color={C.amber} />
          <Text style={styles.apiWarnText}>Add EXPO_PUBLIC_ANTHROPIC_API_KEY to .env to enable AI features</Text>
        </View>
      )}

      <FeatureCard icon="body" color={C.blue} glow={C.blueGlow} dim={C.blueDim} border={C.blueBorder}
        title="Body Composition Forecast" desc="Predict weight & body fat changes over 1–3 months"
        loading={loading === 'body'}
        onPress={() => run('body', () => getBodyPrediction(profile!, bodyMetrics[0] ?? { id: '', date: '', weight: 75 }, wPerWeek, todayMacros.calories || 2200, macros), setBodyResult)}
      />
      {bodyResult && <BodyResult r={bodyResult} />}

      <FeatureCard icon="barbell" color={C.green} glow={C.greenGlow} dim={C.greenDim} border={C.greenBorder}
        title="Generate Workout Plan" desc="Personalized weekly training schedule"
        loading={loading === 'workout'}
        onPress={() => run('workout', () => getWorkoutPlan(profile!, wPerWeek), setWorkoutResult)}
      />
      {workoutResult && <WorkoutResult r={workoutResult} />}

      <FeatureCard icon="nutrition" color={C.amber} glow={C.amberGlow} dim={C.amberDim} border={C.amberBorder}
        title="Nutrition Analysis" desc="Optimize macros, meal timing & supplements"
        loading={loading === 'nutrition'}
        onPress={() => run('nutrition', () => getNutritionAdvice(profile!, weight, todayMacros.calories || 2200, macros, wPerWeek), setNutritionResult)}
      />
      {nutritionResult && <NutritionResult r={nutritionResult} />}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  content: { padding: 16, paddingBottom: 48 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: C.orangeBorder, overflow: 'hidden' },
  bannerText: { flex: 1, color: C.text, fontSize: 13, fontWeight: '700' },
  bannerBadge: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1 },
  bannerBadgeText: { fontSize: 10, fontWeight: '700' },
  apiWarn: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: C.amberDim, borderRadius: 12, padding: 12, marginBottom: 14, borderWidth: 1, borderColor: C.amberBorder },
  apiWarnText: { color: C.amber, fontSize: 12, flex: 1, lineHeight: 18 },
  featureCard: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 16, marginBottom: 10, gap: 14,
    borderWidth: 1, overflow: 'hidden', backgroundColor: C.card,
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 6,
  },
  featureIconWrap: { width: 52, height: 52, borderRadius: 14, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  featureTitle: { fontSize: 15, fontWeight: '800', marginBottom: 3 },
  featureDesc: { fontSize: 12, color: C.textMuted, lineHeight: 17 },
  resultCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: C.cardBorder },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  resultTitle: { fontSize: 15, fontWeight: '700', color: C.text },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  statBox: { flex: 1, minWidth: '45%', backgroundColor: C.cardAlt, borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1 },
  statBoxValue: { fontSize: 20, fontWeight: '800', marginBottom: 3 },
  statBoxLabel: { fontSize: 11, color: C.textMuted, fontWeight: '500' },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: C.textSub, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8, marginTop: 10 },
  insightRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 6 },
  insightDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.orange, marginTop: 5 },
  insightText: { flex: 1, fontSize: 13, color: C.textSub, lineHeight: 19 },
  recBox: { backgroundColor: C.cardAlt, borderRadius: 12, padding: 12, marginTop: 8, borderLeftWidth: 3, borderLeftColor: C.orange },
  recText: { fontSize: 13, color: C.text, lineHeight: 20 },
  dayCard: { backgroundColor: C.cardAlt, borderRadius: 12, marginBottom: 6, overflow: 'hidden', borderWidth: 1, borderColor: C.cardBorder },
  dayCardHeader: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10 },
  dayDot: { width: 8, height: 8, borderRadius: 4 },
  dayName: { fontSize: 14, fontWeight: '700', color: C.text },
  dayFocus: { fontSize: 12, color: C.green, marginTop: 1 },
  planEx: { paddingHorizontal: 30, paddingBottom: 10, borderTopWidth: 1, borderTopColor: C.cardBorder, paddingTop: 8 },
  planExName: { fontSize: 13, fontWeight: '600', color: C.text },
  planExDetail: { fontSize: 12, color: C.textMuted, marginTop: 1 },
  planExNote: { fontSize: 11, color: C.textMuted, fontStyle: 'italic', marginTop: 2 },
  mealCard: { backgroundColor: C.cardAlt, borderRadius: 12, padding: 12, marginBottom: 6, borderWidth: 1, borderColor: C.cardBorder },
  mealName: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  mealDetail: { fontSize: 13, color: C.text, lineHeight: 18 },
  mealMeta: { fontSize: 11, color: C.textMuted, marginTop: 4 },
})
