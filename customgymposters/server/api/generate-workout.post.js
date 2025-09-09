import OpenAI from 'openai';
import { searchExercisesByEquipment } from '../db/database.js';

export default defineEventHandler(async (event) => {
  const { text } = await readBody(event);
  
  if (!text) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Text input is required'
    });
  }

  const config = useRuntimeConfig();
  
  try {
    let equipment = [];
    
    if (config.openaiApiKey) {
      const openai = new OpenAI({
        apiKey: config.openaiApiKey
      });

      const completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `Extract gym equipment from the user's text. Return a JSON array of equipment names.
            Common equipment includes: dumbbell, barbell, kettlebell, bench, pull-up bar, resistance band, bodyweight.
            If no equipment is mentioned, assume bodyweight exercises.
            Example output: ["dumbbell", "bench"]`
          },
          {
            role: "user",
            content: text
          }
        ],
        temperature: 0.3,
        max_tokens: 100
      });

      try {
        equipment = JSON.parse(completion.choices[0].message.content);
      } catch {
        equipment = extractEquipmentFallback(text);
      }
    } else {
      equipment = extractEquipmentFallback(text);
    }

    if (equipment.length === 0) {
      equipment = ['bodyweight'];
    }

    const exercises = searchExercisesByEquipment(equipment);
    
    const limitedExercises = exercises.slice(0, 9);
    
    return {
      equipment,
      exercises: limitedExercises
    };
  } catch (error) {
    console.error('Error generating workout:', error);
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to generate workout'
    });
  }
});

function extractEquipmentFallback(text) {
  const lowerText = text.toLowerCase();
  const equipment = [];
  
  const equipmentKeywords = {
    'dumbbell': ['dumbbell', 'dumbbells', 'db'],
    'barbell': ['barbell', 'bar'],
    'kettlebell': ['kettlebell', 'kb'],
    'bench': ['bench'],
    'pull-up bar': ['pull-up', 'pullup', 'pull up'],
    'resistance band': ['band', 'resistance'],
    'bodyweight': ['bodyweight', 'no equipment', 'nothing']
  };
  
  for (const [key, keywords] of Object.entries(equipmentKeywords)) {
    if (keywords.some(keyword => lowerText.includes(keyword))) {
      equipment.push(key);
    }
  }
  
  return equipment.length > 0 ? equipment : ['bodyweight'];
}