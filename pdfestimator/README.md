# PDF Measurement Tool

A web-based tool for measuring scaled distances on PDF drawings. Load PDFs from your local filesystem, set a scale (e.g., 1"=1'), and draw lines to measure real-world distances.

## Features

- Load PDF files directly from disk
- Set custom scales (e.g., architectural scales like 1"=1', 1/4"=1')
- Draw measurement lines with mouse
- Display scaled distances in real-time
- Export measurements as JSON
- Multi-page PDF support
- Zoom and pan controls

## Setup

1. Create a `pdfs` directory in the project folder
2. Place your PDF files in the `pdfs` directory
3. Run the server:
   ```bash
   python server.py
   ```
4. Open your browser to `http://localhost:8000`

## Usage

1. **Select a PDF**: Choose from the dropdown list of available PDFs
2. **Set Scale**: Enter a scale like "1 inch = 1 foot" or use presets
3. **Draw Measurements**: Click and drag to draw measurement lines
4. **View Results**: See scaled distances on the drawing and in the side panel

## Scale Examples

- `1 inch = 1 foot` (1:12 architectural scale)
- `1/4 inch = 1 foot` (1:48 architectural scale)
- `1 inch = 10 feet` (1:120 engineering scale)
- `1 cm = 1 meter` (1:100 metric scale)

## Controls

- **Zoom In/Out**: Use + and - buttons or Fit to Page
- **Navigate Pages**: Previous/Next buttons for multi-page PDFs
- **Clear All**: Remove all measurements
- **Export**: Download measurements as JSON

## Requirements

- Python 3.6+
- Modern web browser with JavaScript enabled
- PDF files to measure