import type { BodyPredictionResult, WorkoutPlanResult, NutritionAdviceResult, UserProfile, BodyMetric, NutritionLog } from './types'

const API_URL = 'https://api.anthropic.com/v1/messages'

async function callClaude(prompt: string): Promise<string> {
  const apiKey = process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY
  if (!apiKey) throw new Error('EXPO_PUBLIC_ANTHROPIC_API_KEY is not set in .env')

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-opus-4-6',
      max_tokens: 1500,
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Claude API error ${res.status}: ${err}`)
  }

  const data = await res.json()
  return data.content[0].text
}

export async function getBodyPrediction(
  profile: UserProfile,
  latestMetric: BodyMetric,
  recentWorkoutsPerWeek: number,
  dailyCalories: number,
  macros: { protein: number; carbs: number; fat: number }
): Promise<BodyPredictionResult> {
  const tdee = computeTDEE(profile, latestMetric.weight)
  const totalCals = dailyCalories || 2200
  const proteinPct = totalCals > 0 ? Math.round((macros.protein * 4 / totalCals) * 100) : 30
  const carbsPct = totalCals > 0 ? Math.round((macros.carbs * 4 / totalCals) * 100) : 45
  const fatPct = totalCals > 0 ? Math.round((macros.fat * 9 / totalCals) * 100) : 25

  const prompt = `You are a fitness AI coach. Based on the following user data, provide a detailed body composition forecast.

User Data:
- Current Weight: ${latestMetric.weight}kg
- Body Fat: ${latestMetric.bodyFat ?? 'unknown'}%
- Training Frequency: ${recentWorkoutsPerWeek} days/week
- Daily Calories: ${totalCals} kcal
- Protein: ${proteinPct}% of calories
- Carbs: ${carbsPct}% of calories
- Fat: ${fatPct}% of calories
- Primary Goal: ${profile.goal}
- TDEE: ${tdee} kcal

Provide a JSON response with exactly this structure:
{
  "weightChange1m": number,
  "weightChange3m": number,
  "bodyFatChange1m": number,
  "bodyFatChange3m": number,
  "muscleGain1m": number,
  "muscleGain3m": number,
  "insights": ["insight 1","insight 2","insight 3","insight 4","insight 5"],
  "recommendation": "2-3 sentence personalized recommendation"
}

Be realistic and scientifically accurate. Return ONLY valid JSON, no markdown.`

  const text = await callClaude(prompt)
  return JSON.parse(text.trim()) as BodyPredictionResult
}

export async function getWorkoutPlan(
  profile: UserProfile,
  recentWorkoutsPerWeek: number
): Promise<WorkoutPlanResult> {
  const prompt = `You are an expert personal trainer. Create a weekly workout plan based on:

- Goal: ${profile.goal}
- Training Frequency: ${recentWorkoutsPerWeek} days/week
- Experience Level: intermediate
- Available Equipment: full gym
- Activity Level: ${profile.activityLevel}

Provide a JSON response with exactly this structure:
{
  "weeklyPlan": [
    {
      "day": "Monday",
      "focus": "Push / Chest & Triceps",
      "exercises": [
        { "name": "Bench Press", "sets": 4, "reps": "6-8", "rest": "2-3 min", "notes": "Progressive overload" }
      ]
    }
  ],
  "principles": ["principle 1","principle 2","principle 3"],
  "recoveryAdvice": "Recovery recommendation",
  "progressionStrategy": "How to progress over time"
}

Return ONLY valid JSON, no markdown.`

  const text = await callClaude(prompt)
  return JSON.parse(text.trim()) as WorkoutPlanResult
}

export async function getNutritionAdvice(
  profile: UserProfile,
  weight: number,
  dailyCalories: number,
  macros: { protein: number; carbs: number; fat: number },
  recentWorkoutsPerWeek: number
): Promise<NutritionAdviceResult> {
  const tdee = computeTDEE(profile, weight)
  const totalCals = dailyCalories || 2200
  const proteinPct = totalCals > 0 ? Math.round((macros.protein * 4 / totalCals) * 100) : 30
  const carbsPct = totalCals > 0 ? Math.round((macros.carbs * 4 / totalCals) * 100) : 45
  const fatPct = totalCals > 0 ? Math.round((macros.fat * 9 / totalCals) * 100) : 25

  const prompt = `You are a sports nutritionist. Analyze the diet and provide recommendations:

- Daily Calories: ${totalCals} kcal
- Protein: ${macros.protein}g (${proteinPct}%)
- Carbs: ${macros.carbs}g (${carbsPct}%)
- Fat: ${macros.fat}g (${fatPct}%)
- Body Goal: ${profile.goal}
- Training Intensity: ${recentWorkoutsPerWeek} days/week
- Current Weight: ${weight}kg
- TDEE: ${tdee} kcal

Provide a JSON response with exactly this structure:
{
  "recommendedCalories": number,
  "recommendedProtein": number,
  "recommendedCarbs": number,
  "recommendedFat": number,
  "analysis": "2-3 sentence analysis",
  "improvements": ["improvement 1","improvement 2","improvement 3","improvement 4"],
  "mealSuggestions": [
    { "meal": "Breakfast", "suggestion": "description", "calories": number, "protein": number }
  ],
  "timing": "nutrient timing advice",
  "supplements": ["supplement 1 - reason","supplement 2 - reason"]
}

Return ONLY valid JSON, no markdown.`

  const text = await callClaude(prompt)
  return JSON.parse(text.trim()) as NutritionAdviceResult
}

export function computeTDEE(profile: UserProfile, weight: number): number {
  let bmr: number
  if (profile.gender === 'male') {
    bmr = 10 * weight + 6.25 * profile.height - 5 * profile.age + 5
  } else {
    bmr = 10 * weight + 6.25 * profile.height - 5 * profile.age - 161
  }
  const multipliers: Record<string, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  }
  return Math.round(bmr * (multipliers[profile.activityLevel] ?? 1.55))
}

export function computeBMI(weight: number, heightCm: number): number {
  const h = heightCm / 100
  return parseFloat((weight / (h * h)).toFixed(1))
}
