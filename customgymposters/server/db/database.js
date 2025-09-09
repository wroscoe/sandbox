import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const db = new Database(join(__dirname, 'exercises.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS exercises (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    photo_id TEXT UNIQUE NOT NULL,
    exercise_name TEXT NOT NULL,
    exercise_aliases TEXT,
    equipment_tags TEXT NOT NULL,
    muscle_groups TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    photo_path TEXT NOT NULL,
    thumbnail_path TEXT
  )
`);

export function seedDatabase() {
  const exercises = [
    {
      photo_id: 'ex_001',
      exercise_name: 'Push-ups',
      exercise_aliases: JSON.stringify(['pushups', 'press ups']),
      equipment_tags: JSON.stringify(['bodyweight']),
      muscle_groups: JSON.stringify(['chest', 'triceps', 'shoulders']),
      difficulty: 'beginner',
      photo_path: '/images/placeholder.svg',
      thumbnail_path: '/images/placeholder.svg'
    },
    {
      photo_id: 'ex_002',
      exercise_name: 'Dumbbell Bench Press',
      exercise_aliases: JSON.stringify(['DB Press', 'Dumbbell Press']),
      equipment_tags: JSON.stringify(['dumbbell', 'bench']),
      muscle_groups: JSON.stringify(['chest', 'triceps', 'shoulders']),
      difficulty: 'intermediate',
      photo_path: '/images/placeholder.svg',
      thumbnail_path: '/images/placeholder.svg'
    },
    {
      photo_id: 'ex_003',
      exercise_name: 'Pull-ups',
      exercise_aliases: JSON.stringify(['pullups', 'chin ups']),
      equipment_tags: JSON.stringify(['pull-up bar', 'bodyweight']),
      muscle_groups: JSON.stringify(['back', 'biceps', 'lats']),
      difficulty: 'intermediate',
      photo_path: '/images/placeholder.svg',
      thumbnail_path: '/images/placeholder.svg'
    },
    {
      photo_id: 'ex_004',
      exercise_name: 'Squats',
      exercise_aliases: JSON.stringify(['bodyweight squats', 'air squats']),
      equipment_tags: JSON.stringify(['bodyweight']),
      muscle_groups: JSON.stringify(['quads', 'glutes', 'hamstrings']),
      difficulty: 'beginner',
      photo_path: '/images/placeholder.svg',
      thumbnail_path: '/images/placeholder.svg'
    },
    {
      photo_id: 'ex_005',
      exercise_name: 'Dumbbell Rows',
      exercise_aliases: JSON.stringify(['DB Rows', 'Bent Over Rows']),
      equipment_tags: JSON.stringify(['dumbbell']),
      muscle_groups: JSON.stringify(['back', 'biceps', 'lats']),
      difficulty: 'beginner',
      photo_path: '/images/placeholder.svg',
      thumbnail_path: '/images/placeholder.svg'
    },
    {
      photo_id: 'ex_006',
      exercise_name: 'Plank',
      exercise_aliases: JSON.stringify(['front plank', 'forearm plank']),
      equipment_tags: JSON.stringify(['bodyweight']),
      muscle_groups: JSON.stringify(['core', 'abs']),
      difficulty: 'beginner',
      photo_path: '/images/placeholder.svg',
      thumbnail_path: '/images/placeholder.svg'
    },
    {
      photo_id: 'ex_007',
      exercise_name: 'Dumbbell Shoulder Press',
      exercise_aliases: JSON.stringify(['DB Shoulder Press', 'Overhead Press']),
      equipment_tags: JSON.stringify(['dumbbell']),
      muscle_groups: JSON.stringify(['shoulders', 'triceps']),
      difficulty: 'intermediate',
      photo_path: '/images/placeholder.svg',
      thumbnail_path: '/images/placeholder.svg'
    },
    {
      photo_id: 'ex_008',
      exercise_name: 'Lunges',
      exercise_aliases: JSON.stringify(['walking lunges', 'forward lunges']),
      equipment_tags: JSON.stringify(['bodyweight']),
      muscle_groups: JSON.stringify(['quads', 'glutes', 'hamstrings']),
      difficulty: 'beginner',
      photo_path: '/images/placeholder.svg',
      thumbnail_path: '/images/placeholder.svg'
    },
    {
      photo_id: 'ex_009',
      exercise_name: 'Dumbbell Bicep Curls',
      exercise_aliases: JSON.stringify(['DB Curls', 'Bicep Curls']),
      equipment_tags: JSON.stringify(['dumbbell']),
      muscle_groups: JSON.stringify(['biceps']),
      difficulty: 'beginner',
      photo_path: '/images/placeholder.svg',
      thumbnail_path: '/images/placeholder.svg'
    },
    {
      photo_id: 'ex_010',
      exercise_name: 'Burpees',
      exercise_aliases: JSON.stringify(['burpee', 'squat thrust']),
      equipment_tags: JSON.stringify(['bodyweight']),
      muscle_groups: JSON.stringify(['full body', 'cardio']),
      difficulty: 'intermediate',
      photo_path: '/images/placeholder.svg',
      thumbnail_path: '/images/placeholder.svg'
    },
    {
      photo_id: 'ex_011',
      exercise_name: 'Deadlifts',
      exercise_aliases: JSON.stringify(['conventional deadlift']),
      equipment_tags: JSON.stringify(['barbell']),
      muscle_groups: JSON.stringify(['back', 'glutes', 'hamstrings']),
      difficulty: 'advanced',
      photo_path: '/images/placeholder.svg',
      thumbnail_path: '/images/placeholder.svg'
    },
    {
      photo_id: 'ex_012',
      exercise_name: 'Bench Press',
      exercise_aliases: JSON.stringify(['barbell bench press']),
      equipment_tags: JSON.stringify(['barbell', 'bench']),
      muscle_groups: JSON.stringify(['chest', 'triceps', 'shoulders']),
      difficulty: 'intermediate',
      photo_path: '/images/placeholder.svg',
      thumbnail_path: '/images/placeholder.svg'
    },
    {
      photo_id: 'ex_013',
      exercise_name: 'Kettlebell Swings',
      exercise_aliases: JSON.stringify(['KB Swings']),
      equipment_tags: JSON.stringify(['kettlebell']),
      muscle_groups: JSON.stringify(['glutes', 'hamstrings', 'core']),
      difficulty: 'intermediate',
      photo_path: '/images/placeholder.svg',
      thumbnail_path: '/images/placeholder.svg'
    },
    {
      photo_id: 'ex_014',
      exercise_name: 'Mountain Climbers',
      exercise_aliases: JSON.stringify(['climbers']),
      equipment_tags: JSON.stringify(['bodyweight']),
      muscle_groups: JSON.stringify(['core', 'cardio']),
      difficulty: 'beginner',
      photo_path: '/images/placeholder.svg',
      thumbnail_path: '/images/placeholder.svg'
    },
    {
      photo_id: 'ex_015',
      exercise_name: 'Resistance Band Rows',
      exercise_aliases: JSON.stringify(['band rows']),
      equipment_tags: JSON.stringify(['resistance band']),
      muscle_groups: JSON.stringify(['back', 'biceps']),
      difficulty: 'beginner',
      photo_path: '/images/placeholder.svg',
      thumbnail_path: '/images/placeholder.svg'
    }
  ];

  const insert = db.prepare(`
    INSERT OR REPLACE INTO exercises (
      photo_id, exercise_name, exercise_aliases, equipment_tags, 
      muscle_groups, difficulty, photo_path, thumbnail_path
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  exercises.forEach(exercise => {
    insert.run(
      exercise.photo_id,
      exercise.exercise_name,
      exercise.exercise_aliases,
      exercise.equipment_tags,
      exercise.muscle_groups,
      exercise.difficulty,
      exercise.photo_path,
      exercise.thumbnail_path
    );
  });
}

export function searchExercisesByEquipment(equipment) {
  const stmt = db.prepare(`
    SELECT * FROM exercises 
    WHERE equipment_tags LIKE ?
  `);
  
  const results = [];
  equipment.forEach(item => {
    const exercises = stmt.all(`%"${item}"%`);
    exercises.forEach(ex => {
      if (!results.find(r => r.photo_id === ex.photo_id)) {
        results.push({
          ...ex,
          exercise_aliases: JSON.parse(ex.exercise_aliases),
          equipment_tags: JSON.parse(ex.equipment_tags),
          muscle_groups: JSON.parse(ex.muscle_groups)
        });
      }
    });
  });
  
  return results;
}

seedDatabase();

export default db;