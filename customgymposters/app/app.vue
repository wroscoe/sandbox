<template>
  <div class="min-h-screen bg-gray-50">
    <header class="bg-white shadow-sm border-b">
      <div class="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
        <h1 class="text-2xl font-bold text-gray-900">Custom Gym Poster Generator</h1>
      </div>
    </header>

    <main class="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div class="bg-white rounded-lg shadow p-6">
        <div class="space-y-4">
          <div>
            <label for="workout-input" class="block text-sm font-medium text-gray-700 mb-2">
              Describe your gym equipment
            </label>
            <textarea
              id="workout-input"
              v-model="workoutText"
              placeholder="Enter your equipment (e.g., 'I have dumbbells and a pull-up bar')"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              rows="3"
            ></textarea>
          </div>
          
          <div class="flex gap-3">
            <button
              @click="generatePoster"
              :disabled="!workoutText || loading"
              class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {{ loading ? 'Generating...' : 'Generate' }}
            </button>
            <button
              @click="clearAll"
              class="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      <div v-if="error" class="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
        <p class="text-red-600">{{ error }}</p>
      </div>

      <div v-if="exercises.length > 0" class="mt-8 bg-white rounded-lg shadow p-6">
        <h2 class="text-lg font-semibold mb-4">Your Workout Poster</h2>
        
        <div ref="posterContainer" class="poster-container bg-gray-100 p-4 rounded">
          <div :class="gridClass">
            <div
              v-for="exercise in exercises"
              :key="exercise.photo_id"
              class="exercise-tile bg-white rounded shadow-sm overflow-hidden"
            >
              <div class="aspect-w-4 aspect-h-3 bg-gray-200">
                <img
                  :src="exercise.photo_path"
                  :alt="exercise.exercise_name"
                  class="w-full h-48 object-cover"
                  @error="handleImageError"
                />
              </div>
              <div class="p-3">
                <h3 class="font-medium text-gray-900">{{ exercise.exercise_name }}</h3>
                <p class="text-sm text-gray-500 mt-1">{{ exercise.muscle_groups.join(', ') }}</p>
              </div>
            </div>
          </div>
        </div>

        <div class="mt-4 flex gap-3">
          <button
            @click="downloadPoster"
            class="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
          >
            Download
          </button>
          <button
            @click="clearAll"
            class="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
          >
            New Poster
          </button>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import html2canvas from 'html2canvas'

const workoutText = ref('')
const exercises = ref([])
const loading = ref(false)
const error = ref('')
const posterContainer = ref(null)

const gridClass = computed(() => {
  const count = exercises.value.length
  if (count <= 2) return 'grid grid-cols-1 sm:grid-cols-2 gap-4'
  if (count <= 4) return 'grid grid-cols-2 gap-4'
  if (count <= 6) return 'grid grid-cols-2 sm:grid-cols-3 gap-4'
  if (count <= 9) return 'grid grid-cols-3 gap-4'
  return 'grid grid-cols-3 sm:grid-cols-4 gap-4'
})

const generatePoster = async () => {
  if (!workoutText.value) return
  
  loading.value = true
  error.value = ''
  
  try {
    const response = await fetch('/api/generate-workout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ text: workoutText.value })
    })
    
    if (!response.ok) {
      throw new Error('Failed to generate workout')
    }
    
    const data = await response.json()
    exercises.value = data.exercises
  } catch (err) {
    error.value = err.message || 'An error occurred while generating the poster'
  } finally {
    loading.value = false
  }
}

const clearAll = () => {
  workoutText.value = ''
  exercises.value = []
  error.value = ''
}

const downloadPoster = async () => {
  if (!posterContainer.value) return
  
  try {
    const canvas = await html2canvas(posterContainer.value, {
      backgroundColor: '#f3f4f6',
      scale: 2
    })
    
    const link = document.createElement('a')
    link.download = `workout-poster-${Date.now()}.png`
    link.href = canvas.toDataURL()
    link.click()
  } catch (err) {
    error.value = 'Failed to download poster'
  }
}

const handleImageError = (event) => {
  event.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"%3E%3Crect width="400" height="300" fill="%23e5e7eb"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%236b7280" font-family="sans-serif" font-size="20"%3EExercise Image%3C/text%3E%3C/svg%3E'
}
</script>

<style scoped>
.poster-container {
  max-width: 900px;
  margin: 0 auto;
}

.exercise-tile {
  transition: transform 0.2s;
}

.exercise-tile:hover {
  transform: translateY(-2px);
}
</style>