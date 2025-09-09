# Product Requirements Document: Custom Workout Photo Generator

## 1. Product Overview

### Product Name
Custom Workout Generator with Images

### Vision Statement
Create an intuitive, single-input application that allows users to describe the gym that they have with the equipment and the output is a clean poster-like tile of images that shows the workouts that are possible with only the equipment they have.

### Problem Statement
People in their home gym want to quickly see workouts they can do with only they equipment they have. Current solutions give all possible workouts regardless of equipment. 

### Solution
A streamlined web application with a single text input that intelligently generates tiled photo layouts of exercises, automatically matching the users decription of their workout into a query that matches photos of exercises that use the equipment they have.

## 2. User Personas

### Primary Users

1. **Fitness Enthusiasts**
   - Users have a home gym with limited equipment.
   - Want quick visual references for workouts.

## 3. Core Features

### 3.1 Text Input Interface
- **Single text box** for workout description input
- **Smart parsing** Use openai api to extract standard names of equipment.
- **Search database of workouts** based on extracted equipment.


### 3.3 Layout Generation
- **Automatic tiling** based on number of exercises
- **Responsive grid layouts**:
  - 1-2 exercises: 1x2 or 2x1 layout
  - 3-4 exercises: 2x2 grid
  - 5-6 exercises: 2x3 or 3x2 grid
  - 7-9 exercises: 3x3 grid
  - 10+ exercises: Dynamic optimal tiling
- **Consistent photo sizing** and aspect ratio handling
- **Clean, professional spacing** between tiles



## 4. Technical Requirements

### 4.1 Frontend
- **Framework**: Nuxt.js for responsive UI
- **Styling**: Tailwind CSS for consistent design
- **Image Processing**: Canvas API for layout generation

### 4.2 Backend
- **API Framework**: Nuxt.js for api using openai api.
- **Database**: Sqlite
- **Image Storage**: Filesystem

### 4.3 Photo Database Structure
```json
{
  "photo_id": "unique_identifier",
  "exercise_name": "Dumbbell Bench Press",
  "exercise_aliases": ["DB Press", "Dumbbell Press"],
  "equipment_tags": ["dumbbell", "bench"],
  "muscle_groups": ["chest", "triceps", "shoulders"],
  "difficulty": "intermediate",
  "photo_path": "https://storage.url/photo.jpg",
  "thumbnail_path": "https://storage.url/thumb.jpg"
}
```

### 4.4 Natural Language Processing
- **Exercise extraction** from free text
- **Equipment identification** from context
- **Workout structure parsing** (sets, reps, supersets)

## 5. User Interface Specifications

### 5.1 Main Screen Layout
```
+----------------------------------+
|          APP HEADER              |
+----------------------------------+
|                                  |
|     [Text Input Box]             |
|     "Enter your workout..."      |
|                                  |
|     [Generate] [Clear]           |
|                                  |
+----------------------------------+
|                                  |
|     Generated Photo Grid         |
|                                  |
|     +------+  +------+           |
|     | Photo|  | Photo|           |
|     | Tag  |  | Tag  |           |
|     +------+  +------+           |
|                                  |
|     +------+  +------+           |
|     | Photo|  | Photo|           |
|     | Tag  |  | Tag  |           |
|     +------+  +------+           |
|                                  |
+----------------------------------+
|   [Download] [Share] [New]       |
+----------------------------------+
```

### 5.3 Visual Design Principles
- **Minimalist interface** focusing on content
- **High contrast** for readability
- **Consistent spacing** and alignment
- **Mobile-first** responsive design

## 6. MVP Scope

### Phase 1 (MVP)
- Basic text input processing
- 10-20 common exercises with photos
- Simple grid layouts (up to 3x3)
- Image download functionality
- Basic equipment tags

### Phase 2
- Extended exercise library (500+ exercises)
- Advanced layout options
- PDF export
