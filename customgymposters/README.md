# Custom Gym Poster Generator

A web application that generates custom workout posters based on your available gym equipment.

## Features

- Single text input for describing gym equipment
- Smart parsing to identify equipment (with optional OpenAI integration)
- Automatic generation of exercise grid layouts
- Responsive design with Tailwind CSS
- Download generated posters as images
- SQLite database with 15 pre-loaded exercises

## Setup

1. Install dependencies:
```bash
npm install
```

2. (Optional) Add OpenAI API key for enhanced equipment detection:
```bash
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY
```

## Running the App

Start the development server:
```bash
npm run dev
```

The app will be available at `http://localhost:3000`

## Usage

1. Enter your available equipment in the text box (e.g., "I have dumbbells and a pull-up bar")
2. Click "Generate" to create your workout poster
3. View the generated grid of exercises
4. Click "Download" to save the poster as an image

## Phase 1 MVP Features

- ✅ Basic text input processing
- ✅ 15 common exercises with placeholder images
- ✅ Simple grid layouts (up to 3x3)
- ✅ Image download functionality
- ✅ Basic equipment tags
- ✅ SQLite database integration
- ✅ Responsive UI with Tailwind CSS