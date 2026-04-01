// User Profile
export interface UserProfile {
  name: string
  age: number
  height: number // cm
  gender: 'male' | 'female' | 'other'
  goal: 'muscle_gain' | 'fat_loss' | 'strength' | 'maintenance'
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
}

// Body Metrics
export interface BodyMetric {
  id: string
  date: string // ISO date
  weight: number // kg
  bodyFat?: number // %
  measurements?: {
    waist?: number
    chest?: number
    leftArm?: number
    rightArm?: number
    leftLeg?: number
    rightLeg?: number
  }
}

// Workout
export interface Exercise {
  id: string
  name: string
  category: 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'core' | 'cardio' | 'other'
  sets: WorkoutSet[]
}

export interface WorkoutSet {
  reps: number
  weight: number // kg, 0 for bodyweight
  rpe?: number // 1-10
}

export interface WorkoutLog {
  id: string
  date: string
  name: string
  duration: number // minutes
  exercises: Exercise[]
  notes?: string
}

// Nutrition
export interface FoodEntry {
  id: string
  name: string
  calories: number
  protein: number // g
  carbs: number // g
  fat: number // g
  servingSize: number // g
  servings: number
}

export interface NutritionLog {
  id: string
  date: string
  entries: FoodEntry[]
  water?: number // ml
}

// AI
export interface BodyPredictionResult {
  weightChange1m: number
  weightChange3m: number
  bodyFatChange1m: number
  bodyFatChange3m: number
  muscleGain1m: number
  muscleGain3m: number
  insights: string[]
  recommendation: string
}

export interface WorkoutPlanDay {
  day: string
  focus: string
  exercises: Array<{
    name: string
    sets: number
    reps: string
    rest: string
    notes: string
  }>
}

export interface WorkoutPlanResult {
  weeklyPlan: WorkoutPlanDay[]
  principles: string[]
  recoveryAdvice: string
  progressionStrategy: string
}

export interface NutritionAdviceResult {
  recommendedCalories: number
  recommendedProtein: number
  recommendedCarbs: number
  recommendedFat: number
  analysis: string
  improvements: string[]
  mealSuggestions: Array<{
    meal: string
    suggestion: string
    calories: number
    protein: number
  }>
  timing: string
  supplements: string[]
}
