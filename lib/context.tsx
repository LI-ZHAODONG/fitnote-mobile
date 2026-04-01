import React, { createContext, useContext, useEffect, useState, useMemo } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { UserProfile, BodyMetric, WorkoutLog, NutritionLog, FoodEntry } from './types'

const KEYS = {
  profile: 'fn_profile',
  bodyMetrics: 'fn_body_metrics',
  workouts: 'fn_workouts',
  nutrition: 'fn_nutrition',
}

export interface DayMacros {
  calories: number
  protein: number
  carbs: number
  fat: number
  water: number
}

interface DataContextType {
  profile: UserProfile | null
  bodyMetrics: BodyMetric[]
  workouts: WorkoutLog[]
  nutrition: NutritionLog[]
  todayNutrition: NutritionLog | null
  todayMacros: DayMacros
  loading: boolean
  saveProfile: (p: UserProfile) => Promise<void>
  addBodyMetric: (m: Omit<BodyMetric, 'id'>) => Promise<void>
  addWorkout: (w: Omit<WorkoutLog, 'id'>) => Promise<void>
  deleteWorkout: (id: string) => Promise<void>
  addFoodEntry: (entry: Omit<FoodEntry, 'id'>) => Promise<void>
  updateWater: (ml: number) => Promise<void>
  generateId: () => string
}

const DataContext = createContext<DataContextType | null>(null)

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

function seedData() {
  const today = new Date()
  const profile: UserProfile = {
    name: 'Alex Johnson',
    age: 28,
    height: 178,
    gender: 'male',
    goal: 'muscle_gain',
    activityLevel: 'moderate',
  }

  const bodyMetrics: BodyMetric[] = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(today)
    d.setDate(d.getDate() - (11 - i) * 7)
    return {
      id: generateId(),
      date: d.toISOString().split('T')[0],
      weight: parseFloat((82 - i * 0.3 + (Math.random() - 0.5) * 0.5).toFixed(1)),
      bodyFat: parseFloat((18 - i * 0.2 + (Math.random() - 0.5) * 0.3).toFixed(1)),
    }
  })

  const exerciseNames = ['Bench Press', 'Squat', 'Deadlift', 'Pull-ups', 'OHP', 'Barbell Row']
  const workouts: WorkoutLog[] = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(today)
    d.setDate(d.getDate() - i * 3)
    const ex = exerciseNames[i % exerciseNames.length]
    return {
      id: generateId(),
      date: d.toISOString().split('T')[0],
      name: `${ex} Day`,
      duration: 45 + Math.floor(Math.random() * 30),
      exercises: [
        {
          id: generateId(),
          name: ex,
          category: 'chest' as const,
          sets: [
            { reps: 8, weight: 80 + i * 1.25 },
            { reps: 8, weight: 82.5 + i * 1.25 },
            { reps: 6, weight: 85 + i * 1.25 },
          ],
        },
      ],
    }
  })

  const nutrition: NutritionLog[] = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    return {
      id: generateId(),
      date: d.toISOString().split('T')[0],
      water: 2200 + Math.floor(Math.random() * 600),
      entries: [
        { id: generateId(), name: 'Oatmeal', calories: 350, protein: 12, carbs: 58, fat: 7, servingSize: 100, servings: 1 },
        { id: generateId(), name: 'Chicken Breast', calories: 490, protein: 92, carbs: 0, fat: 10, servingSize: 200, servings: 1 },
        { id: generateId(), name: 'Rice', calories: 400, protein: 8, carbs: 88, fat: 1, servingSize: 200, servings: 1 },
        { id: generateId(), name: 'Protein Shake', calories: 180, protein: 36, carbs: 8, fat: 2, servingSize: 1, servings: 1 },
      ],
    }
  })

  return { profile, bodyMetrics, workouts, nutrition }
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetric[]>([])
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([])
  const [nutrition, setNutrition] = useState<NutritionLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [p, bm, w, n] = await Promise.all([
          AsyncStorage.getItem(KEYS.profile),
          AsyncStorage.getItem(KEYS.bodyMetrics),
          AsyncStorage.getItem(KEYS.workouts),
          AsyncStorage.getItem(KEYS.nutrition),
        ])

        if (p) setProfile(JSON.parse(p))
        if (bm) setBodyMetrics(JSON.parse(bm))
        if (w) setWorkouts(JSON.parse(w))
        if (n) {
          setNutrition(JSON.parse(n))
        } else {
          // Seed demo data on first launch
          const seed = seedData()
          setProfile(seed.profile)
          setBodyMetrics(seed.bodyMetrics)
          setWorkouts(seed.workouts)
          setNutrition(seed.nutrition)
          await Promise.all([
            AsyncStorage.setItem(KEYS.profile, JSON.stringify(seed.profile)),
            AsyncStorage.setItem(KEYS.bodyMetrics, JSON.stringify(seed.bodyMetrics)),
            AsyncStorage.setItem(KEYS.workouts, JSON.stringify(seed.workouts)),
            AsyncStorage.setItem(KEYS.nutrition, JSON.stringify(seed.nutrition)),
          ])
        }
      } catch (e) {
        console.error('Failed to load data:', e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const today = new Date().toISOString().split('T')[0]

  const todayNutrition = useMemo(
    () => nutrition.find(n => n.date === today) ?? null,
    [nutrition, today]
  )

  const todayMacros = useMemo<DayMacros>(() => {
    if (!todayNutrition) return { calories: 0, protein: 0, carbs: 0, fat: 0, water: 0 }
    const macros = todayNutrition.entries.reduce(
      (acc, e) => ({
        calories: acc.calories + e.calories * e.servings,
        protein: acc.protein + e.protein * e.servings,
        carbs: acc.carbs + e.carbs * e.servings,
        fat: acc.fat + e.fat * e.servings,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    )
    return { ...macros, water: todayNutrition.water ?? 0 }
  }, [todayNutrition])

  const saveProfile = async (p: UserProfile) => {
    setProfile(p)
    await AsyncStorage.setItem(KEYS.profile, JSON.stringify(p))
  }

  const addBodyMetric = async (m: Omit<BodyMetric, 'id'>) => {
    const metric = { ...m, id: generateId() }
    const updated = [metric, ...bodyMetrics]
    setBodyMetrics(updated)
    await AsyncStorage.setItem(KEYS.bodyMetrics, JSON.stringify(updated))
  }

  const addWorkout = async (w: Omit<WorkoutLog, 'id'>) => {
    const workout = { ...w, id: generateId() }
    const updated = [workout, ...workouts]
    setWorkouts(updated)
    await AsyncStorage.setItem(KEYS.workouts, JSON.stringify(updated))
  }

  const deleteWorkout = async (id: string) => {
    const updated = workouts.filter(w => w.id !== id)
    setWorkouts(updated)
    await AsyncStorage.setItem(KEYS.workouts, JSON.stringify(updated))
  }

  const addFoodEntry = async (entry: Omit<FoodEntry, 'id'>) => {
    const food = { ...entry, id: generateId() }
    const existing = todayNutrition ?? { id: generateId(), date: today, entries: [], water: 0 }
    const updated = { ...existing, entries: [...existing.entries, food] }
    const allNutrition = [updated, ...nutrition.filter(n => n.date !== today)]
    setNutrition(allNutrition)
    await AsyncStorage.setItem(KEYS.nutrition, JSON.stringify(allNutrition))
  }

  const updateWater = async (ml: number) => {
    const existing = todayNutrition ?? { id: generateId(), date: today, entries: [], water: 0 }
    const updated = { ...existing, water: Math.max(0, (existing.water ?? 0) + ml) }
    const allNutrition = [updated, ...nutrition.filter(n => n.date !== today)]
    setNutrition(allNutrition)
    await AsyncStorage.setItem(KEYS.nutrition, JSON.stringify(allNutrition))
  }

  return (
    <DataContext.Provider
      value={{
        profile, bodyMetrics, workouts, nutrition,
        todayNutrition, todayMacros, loading,
        saveProfile, addBodyMetric, addWorkout, deleteWorkout,
        addFoodEntry, updateWater,
        generateId,
      }}
    >
      {children}
    </DataContext.Provider>
  )
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within DataProvider')
  return ctx
}
