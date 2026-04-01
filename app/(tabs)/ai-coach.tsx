import React, { useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useData } from '@/lib/context'
import { C } from '@/lib/colors'
import { getBodyPrediction, getWorkoutPlan, getNutritionAdvice } from '@/lib/ai'
import type { BodyPredictionResult, WorkoutPlanResult, NutritionAdviceResult } from '@/lib/types'

type LoadingType = 'body' | 'workout' | 'nutrition' | null

function FeatureCard({ icon, iconColor, title, description, onPress, loading }: {
  icon: string; iconColor: string; title: string; description: string
  onPress: () => void; loading: boolean
}) {
  return (
    <TouchableOpacity style={styles.featureCard} onPress={onPress} activeOpacity={0.8} disabled={loading}>
      <View style={[styles.featureIcon, { backgroundColor: iconColor + '22' }]}>
        <Ionicons name={icon as any} size={26} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureDesc}>{description}</Text>
      </View>
      {loading ? (
        <ActivityIndicator size="small" color={iconColor} />
      ) : (
        <Ionicons name="chevron-forward" size={20} color={C.textMuted} />
      )}
    </TouchableOpacity>
  )
}

function InsightItem({ text }: { text: string }) {
  return (
    <View style={styles.insightRow}>
      <View style={styles.insightDot} />
      <Text style={styles.insightText}>{text}</Text>
    </View>
  )
}

function BodyResultCard({ result }: { result: BodyPredictionResult }) {
  return (
    <View style={styles.resultCard}>
      <Text style={styles.resultTitle}>Body Composition Forecast</Text>
      <View style={styles.predGrid}>
        {[
          { label: '1M Weight', value: `${result.weightChange1m > 0 ? '+' : ''}${result.weightChange1m.toFixed(1)} kg`, color: result.weightChange1m < 0 ? C.green : C.amber },
          { label: '3M Weight', value: `${result.weightChange3m > 0 ? '+' : ''}${result.weightChange3m.toFixed(1)} kg`, color: result.weightChange3m < 0 ? C.green : C.amber },
          { label: '1M Body Fat', value: `${result.bodyFatChange1m > 0 ? '+' : ''}${result.bodyFatChange1m.toFixed(1)}%`, color: result.bodyFatChange1m < 0 ? C.green : C.red },
          { label: '1M Muscle', value: `+${result.muscleGain1m.toFixed(2)} kg`, color: C.blue },
        ].map(item => (
          <View key={item.label} style={styles.predItem}>
            <Text style={[styles.predValue, { color: item.color }]}>{item.value}</Text>
            <Text style={styles.predLabel}>{item.label}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.sectionLabel}>Key Insights</Text>
      {result.insights.map((ins, i) => <InsightItem key={i} text={ins} />)}
      {result.recommendation && (
        <View style={styles.recBox}>
          <Text style={styles.recText}>{result.recommendation}</Text>
        </View>
      )}
    </View>
  )
}

function WorkoutResultCard({ result }: { result: WorkoutPlanResult }) {
  const [expanded, setExpanded] = useState<number | null>(null)
  return (
    <View style={styles.resultCard}>
      <Text style={styles.resultTitle}>Weekly Workout Plan</Text>
      {result.weeklyPlan.map((day, i) => (
        <View key={i} style={styles.dayCard}>
          <TouchableOpacity style={styles.dayHeader} onPress={() => setExpanded(expanded === i ? null : i)}>
            <View>
              <Text style={styles.dayName}>{day.day}</Text>
              <Text style={styles.dayFocus}>{day.focus}</Text>
            </View>
            <Ionicons name={expanded === i ? 'chevron-up' : 'chevron-down'} size={16} color={C.textMuted} />
          </TouchableOpacity>
          {expanded === i && day.exercises.map((ex, j) => (
            <View key={j} style={styles.planEx}>
              <Text style={styles.planExName}>{ex.name}</Text>
              <Text style={styles.planExDetail}>{ex.sets} × {ex.reps} · Rest: {ex.rest}</Text>
              {ex.notes ? <Text style={styles.planExNote}>{ex.notes}</Text> : null}
            </View>
          ))}
        </View>
      ))}
      <Text style={styles.sectionLabel}>Principles</Text>
      {result.principles.map((p, i) => <InsightItem key={i} text={p} />)}
      <View style={styles.recBox}>
        <Text style={styles.recText}>{result.recoveryAdvice}</Text>
      </View>
    </View>
  )
}

function NutritionResultCard({ result }: { result: NutritionAdviceResult }) {
  return (
    <View style={styles.resultCard}>
      <Text style={styles.resultTitle}>Nutrition Recommendations</Text>
      <View style={styles.predGrid}>
        {[
          { label: 'Calories', value: `${result.recommendedCalories} kcal`, color: C.amber },
          { label: 'Protein', value: `${result.recommendedProtein}g`, color: C.blue },
          { label: 'Carbs', value: `${result.recommendedCarbs}g`, color: C.green },
          { label: 'Fat', value: `${result.recommendedFat}g`, color: C.purple },
        ].map(item => (
          <View key={item.label} style={styles.predItem}>
            <Text style={[styles.predValue, { color: item.color }]}>{item.value}</Text>
            <Text style={styles.predLabel}>{item.label}</Text>
          </View>
        ))}
      </View>
      <View style={styles.recBox}>
        <Text style={styles.recText}>{result.analysis}</Text>
      </View>
      <Text style={styles.sectionLabel}>Improvements</Text>
      {result.improvements.map((imp, i) => <InsightItem key={i} text={imp} />)}
      <Text style={styles.sectionLabel}>Meal Suggestions</Text>
      {result.mealSuggestions.map((meal, i) => (
        <View key={i} style={styles.mealRow}>
          <Text style={styles.mealName}>{meal.meal}</Text>
          <Text style={styles.mealDetail}>{meal.suggestion}</Text>
          <Text style={styles.mealCal}>{meal.calories} kcal · {meal.protein}g protein</Text>
        </View>
      ))}
      <Text style={styles.sectionLabel}>Supplements</Text>
      {result.supplements.map((s, i) => <InsightItem key={i} text={s} />)}
    </View>
  )
}

export default function AICoachScreen() {
  const { profile, bodyMetrics, workouts, todayMacros } = useData()
  const [loadingType, setLoadingType] = useState<LoadingType>(null)
  const [bodyResult, setBodyResult] = useState<BodyPredictionResult | null>(null)
  const [workoutResult, setWorkoutResult] = useState<WorkoutPlanResult | null>(null)
  const [nutritionResult, setNutritionResult] = useState<NutritionAdviceResult | null>(null)

  const weekStart = (() => {
    const d = new Date(); d.setDate(d.getDate() - d.getDay())
    return d.toISOString().split('T')[0]
  })()
  const workoutsPerWeek = workouts.filter(w => w.date >= weekStart).length || 3

  async function runBodyPrediction() {
    if (!profile) { Alert.alert('Profile Required', 'Please set up your profile first.'); return }
    const latestMetric = bodyMetrics[0]
    if (!latestMetric) { Alert.alert('No Data', 'Log your weight first to get a prediction.'); return }
    setLoadingType('body')
    try {
      const result = await getBodyPrediction(
        profile, latestMetric, workoutsPerWeek,
        todayMacros.calories || 2200,
        { protein: todayMacros.protein || 120, carbs: todayMacros.carbs || 200, fat: todayMacros.fat || 70 }
      )
      setBodyResult(result)
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to get prediction. Check your API key.')
    } finally {
      setLoadingType(null)
    }
  }

  async function runWorkoutPlan() {
    if (!profile) { Alert.alert('Profile Required', 'Please set up your profile first.'); return }
    setLoadingType('workout')
    try {
      const result = await getWorkoutPlan(profile, workoutsPerWeek)
      setWorkoutResult(result)
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to generate plan. Check your API key.')
    } finally {
      setLoadingType(null)
    }
  }

  async function runNutritionAdvice() {
    if (!profile) { Alert.alert('Profile Required', 'Please set up your profile first.'); return }
    const weight = bodyMetrics[0]?.weight ?? 75
    setLoadingType('nutrition')
    try {
      const result = await getNutritionAdvice(
        profile, weight, todayMacros.calories || 2200,
        { protein: todayMacros.protein || 120, carbs: todayMacros.carbs || 200, fat: todayMacros.fat || 70 },
        workoutsPerWeek
      )
      setNutritionResult(result)
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to get advice. Check your API key.')
    } finally {
      setLoadingType(null)
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.banner}>
        <Ionicons name="sparkles" size={20} color={C.accentLight} />
        <Text style={styles.bannerText}>Powered by Claude AI</Text>
      </View>

      {!process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY && (
        <View style={styles.apiWarning}>
          <Ionicons name="warning-outline" size={16} color={C.amber} />
          <Text style={styles.apiWarningText}>
            Add EXPO_PUBLIC_ANTHROPIC_API_KEY to your .env file to use AI features
          </Text>
        </View>
      )}

      <FeatureCard
        icon="body"
        iconColor={C.blue}
        title="Body Composition Forecast"
        description="Predict your weight & body fat changes over 1-3 months"
        onPress={runBodyPrediction}
        loading={loadingType === 'body'}
      />
      {bodyResult && <BodyResultCard result={bodyResult} />}

      <FeatureCard
        icon="barbell"
        iconColor={C.green}
        title="Generate Workout Plan"
        description="Get a personalized weekly training schedule"
        onPress={runWorkoutPlan}
        loading={loadingType === 'workout'}
      />
      {workoutResult && <WorkoutResultCard result={workoutResult} />}

      <FeatureCard
        icon="nutrition"
        iconColor={C.amber}
        title="Nutrition Analysis"
        description="Optimize your macros and meal timing"
        onPress={runNutritionAdvice}
        loading={loadingType === 'nutrition'}
      />
      {nutritionResult && <NutritionResultCard result={nutritionResult} />}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  content: { padding: 16, paddingBottom: 40 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.accent + '22', borderRadius: 10, padding: 10, marginBottom: 16, borderWidth: 1, borderColor: C.accent + '44' },
  bannerText: { color: C.accentLight, fontSize: 13, fontWeight: '600' },
  apiWarning: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: C.amber + '22', borderRadius: 10, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: C.amber + '44' },
  apiWarningText: { color: C.amber, fontSize: 12, flex: 1 },
  featureCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 14, padding: 16, marginBottom: 12, gap: 14, borderWidth: 1, borderColor: C.border },
  featureIcon: { width: 50, height: 50, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  featureTitle: { fontSize: 15, fontWeight: '700', color: C.text, marginBottom: 3 },
  featureDesc: { fontSize: 12, color: C.textMuted, lineHeight: 17 },
  resultCard: { backgroundColor: C.card, borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: C.border },
  resultTitle: { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 14 },
  predGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  predItem: { flex: 1, minWidth: '45%', backgroundColor: C.cardAlt, borderRadius: 10, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  predValue: { fontSize: 20, fontWeight: '700', marginBottom: 3 },
  predLabel: { fontSize: 11, color: C.textMuted },
  sectionLabel: { fontSize: 12, fontWeight: '700', color: C.textSub, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8, marginTop: 8 },
  insightRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 6 },
  insightDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.accent, marginTop: 5 },
  insightText: { flex: 1, fontSize: 13, color: C.textSub, lineHeight: 19 },
  recBox: { backgroundColor: C.cardAlt, borderRadius: 10, padding: 12, marginTop: 8, borderLeftWidth: 3, borderLeftColor: C.accent },
  recText: { fontSize: 13, color: C.text, lineHeight: 20 },
  dayCard: { backgroundColor: C.cardAlt, borderRadius: 10, marginBottom: 8, overflow: 'hidden', borderWidth: 1, borderColor: C.border },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12 },
  dayName: { fontSize: 14, fontWeight: '700', color: C.text },
  dayFocus: { fontSize: 12, color: C.accent, marginTop: 2 },
  planEx: { paddingHorizontal: 12, paddingBottom: 8, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 8 },
  planExName: { fontSize: 13, fontWeight: '600', color: C.text },
  planExDetail: { fontSize: 12, color: C.textMuted, marginTop: 1 },
  planExNote: { fontSize: 11, color: C.textMuted, fontStyle: 'italic', marginTop: 2 },
  mealRow: { backgroundColor: C.cardAlt, borderRadius: 10, padding: 12, marginBottom: 6, borderWidth: 1, borderColor: C.border },
  mealName: { fontSize: 13, fontWeight: '700', color: C.accent, marginBottom: 3 },
  mealDetail: { fontSize: 12, color: C.text, lineHeight: 18 },
  mealCal: { fontSize: 11, color: C.textMuted, marginTop: 4 },
})
