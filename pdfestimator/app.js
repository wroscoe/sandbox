pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

class PDFMeasurementTool {
    constructor() {
        this.pdfDoc = null;
        this.pageNum = 1;
        this.pageRendering = false;
        this.pageNumPending = null;
        this.scale = 1.0;
        this.measurements = [];
        this.currentMeasurement = null;
        this.isDrawing = false;
        this.measureMode = true;
        
        this.scaleRatio = {
            value: 12,
            fromUnit: 'inch',
            toUnit: 'foot'
        };
        
        this.canvas = document.getElementById('pdfCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.measureCanvas = document.getElementById('measureCanvas');
        this.measureCtx = this.measureCanvas.getContext('2d');
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.loadFileList();
    }
    
    setupEventListeners() {
        document.getElementById('fileSelect').addEventListener('change', (e) => {
            if (e.target.value) {
                this.loadPDF(e.target.value);
            }
        });
        
        document.getElementById('refreshFiles').addEventListener('click', () => {
            this.loadFileList();
        });
        
        document.getElementById('prevPage').addEventListener('click', () => {
            this.onPrevPage();
        });
        
        document.getElementById('nextPage').addEventListener('click', () => {
            this.onNextPage();
        });
        
        document.getElementById('zoomIn').addEventListener('click', () => {
            this.scale *= 1.2;
            this.queueRenderPage(this.pageNum);
            document.getElementById('zoomLevel').textContent = Math.round(this.scale * 100) + '%';
        });
        
        document.getElementById('zoomOut').addEventListener('click', () => {
            this.scale *= 0.8;
            this.queueRenderPage(this.pageNum);
            document.getElementById('zoomLevel').textContent = Math.round(this.scale * 100) + '%';
        });
        
        document.getElementById('fitPage').addEventListener('click', () => {
            this.fitToPage();
        });
        
        document.getElementById('applyScale').addEventListener('click', () => {
            this.parseScale();
        });
        
        document.getElementById('presetScales').addEventListener('change', (e) => {
            const value = e.target.value;
            const scaleInput = document.getElementById('scaleInput');
            
            switch(value) {
                case '1:12':
                    scaleInput.value = '1 inch = 1 foot';
                    break;
                case '1:24':
                    scaleInput.value = '1/2 inch = 1 foot';
                    break;
                case '1:48':
                    scaleInput.value = '1/4 inch = 1 foot';
                    break;
                case '1:96':
                    scaleInput.value = '1/8 inch = 1 foot';
                    break;
            }
            
            if (value !== 'custom') {
                this.parseScale();
            }
        });
        
        document.getElementById('clearMeasurements').addEventListener('click', () => {
            this.clearMeasurements();
        });
        
        document.getElementById('toggleMeasure').addEventListener('click', (e) => {
            this.measureMode = !this.measureMode;
            e.target.classList.toggle('active');
            this.measureCanvas.style.pointerEvents = this.measureMode ? 'auto' : 'none';
        });
        
        document.getElementById('exportMeasurements').addEventListener('click', () => {
            this.exportMeasurements();
        });
        
        this.measureCanvas.addEventListener('mousedown', (e) => this.startMeasurement(e));
        this.measureCanvas.addEventListener('mousemove', (e) => this.updateMeasurement(e));
        this.measureCanvas.addEventListener('mouseup', (e) => this.endMeasurement(e));
        this.measureCanvas.addEventListener('mouseleave', (e) => {
            if (this.isDrawing) {
                this.endMeasurement(e);
            }
        });
    }
    
    async loadFileList() {
        try {
            const response = await fetch('/api/pdfs');
            const files = await response.json();
            const select = document.getElementById('fileSelect');
            
            select.innerHTML = '<option value="">Select a PDF...</option>';
            
            files.forEach(file => {
                const option = document.createElement('option');
                option.value = file;
                option.textContent = file;
                select.appendChild(option);
            });
        } catch (error) {
            console.error('Error loading file list:', error);
        }
    }
    
    async loadPDF(filename) {
        const loadingTask = pdfjsLib.getDocument(`/pdfs/${filename}`);
        
        try {
            this.pdfDoc = await loadingTask.promise;
            document.getElementById('pageCount').textContent = this.pdfDoc.numPages;
            
            this.pageNum = 1;
            this.renderPage(this.pageNum);
        } catch (error) {
            console.error('Error loading PDF:', error);
            alert('Error loading PDF. Please check the file.');
        }
    }
    
    async renderPage(num) {
        this.pageRendering = true;
        
        try {
            const page = await this.pdfDoc.getPage(num);
            const viewport = page.getViewport({ scale: this.scale });
            
            this.canvas.height = viewport.height;
            this.canvas.width = viewport.width;
            this.measureCanvas.height = viewport.height;
            this.measureCanvas.width = viewport.width;
            
            const renderContext = {
                canvasContext: this.ctx,
                viewport: viewport
            };
            
            const renderTask = page.render(renderContext);
            
            await renderTask.promise;
            
            this.pageRendering = false;
            
            if (this.pageNumPending !== null) {
                this.renderPage(this.pageNumPending);
                this.pageNumPending = null;
            }
            
            document.getElementById('pageNum').textContent = num;
            
            this.redrawMeasurements();
            
        } catch (error) {
            console.error('Error rendering page:', error);
        }
    }
    
    queueRenderPage(num) {
        if (this.pageRendering) {
            this.pageNumPending = num;
        } else {
            this.renderPage(num);
        }
    }
    
    onPrevPage() {
        if (this.pageNum <= 1) {
            return;
        }
        this.pageNum--;
        this.queueRenderPage(this.pageNum);
    }
    
    onNextPage() {
        if (this.pageNum >= this.pdfDoc.numPages) {
            return;
        }
        this.pageNum++;
        this.queueRenderPage(this.pageNum);
    }
    
    async fitToPage() {
        if (!this.pdfDoc) return;
        
        const page = await this.pdfDoc.getPage(this.pageNum);
        const viewport = page.getViewport({ scale: 1 });
        
        const container = document.querySelector('.canvas-container');
        const containerWidth = container.clientWidth;
        const containerHeight = container.clientHeight - 50;
        
        const scaleX = containerWidth / viewport.width;
        const scaleY = containerHeight / viewport.height;
        
        this.scale = Math.min(scaleX, scaleY) * 0.9;
        document.getElementById('zoomLevel').textContent = Math.round(this.scale * 100) + '%';
        
        this.queueRenderPage(this.pageNum);
    }
    
    parseScale() {
        const scaleInput = document.getElementById('scaleInput').value;
        const regex = /(\d*\.?\d+|\d+\/\d+)\s*(\w+)\s*=\s*(\d*\.?\d+)\s*(\w+)/;
        const match = scaleInput.match(regex);
        
        if (match) {
            let fromValue = match[1];
            if (fromValue.includes('/')) {
                const [num, den] = fromValue.split('/');
                fromValue = parseFloat(num) / parseFloat(den);
            } else {
                fromValue = parseFloat(fromValue);
            }
            
            const fromUnit = match[2].toLowerCase();
            const toValue = parseFloat(match[3]);
            const toUnit = match[4].toLowerCase();
            
            this.scaleRatio = {
                value: toValue / fromValue,
                fromUnit: fromUnit,
                toUnit: toUnit
            };
            
            document.getElementById('currentScaleDisplay').textContent = scaleInput;
            
            this.redrawMeasurements();
        } else {
            alert('Invalid scale format. Use format like "1 inch = 1 foot"');
        }
    }
    
    startMeasurement(e) {
        if (!this.measureMode || !this.pdfDoc) return;
        
        const rect = this.measureCanvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        this.isDrawing = true;
        this.currentMeasurement = {
            startX: x,
            startY: y,
            endX: x,
            endY: y,
            page: this.pageNum
        };
    }
    
    updateMeasurement(e) {
        if (!this.isDrawing || !this.currentMeasurement) return;
        
        const rect = this.measureCanvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        this.currentMeasurement.endX = x;
        this.currentMeasurement.endY = y;
        
        this.redrawMeasurements();
        this.drawCurrentMeasurement();
        
        const distance = this.calculateDistance(
            this.currentMeasurement.startX,
            this.currentMeasurement.startY,
            this.currentMeasurement.endX,
            this.currentMeasurement.endY
        );
        
        const tooltip = document.getElementById('distanceTooltip');
        tooltip.style.display = 'block';
        tooltip.style.left = (e.clientX + 10) + 'px';
        tooltip.style.top = (e.clientY - 30) + 'px';
        tooltip.textContent = this.formatDistance(distance);
    }
    
    endMeasurement(e) {
        if (!this.isDrawing || !this.currentMeasurement) return;
        
        const rect = this.measureCanvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        this.currentMeasurement.endX = x;
        this.currentMeasurement.endY = y;
        
        const distance = this.calculateDistance(
            this.currentMeasurement.startX,
            this.currentMeasurement.startY,
            this.currentMeasurement.endX,
            this.currentMeasurement.endY
        );
        
        if (distance > 5) {
            this.currentMeasurement.distance = distance;
            this.measurements.push({...this.currentMeasurement});
            this.updateMeasurementsList();
        }
        
        this.isDrawing = false;
        this.currentMeasurement = null;
        
        document.getElementById('distanceTooltip').style.display = 'none';
        
        this.redrawMeasurements();
    }
    
    calculateDistance(x1, y1, x2, y2) {
        const pixelDistance = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
        const dpi = 96;
        const inches = pixelDistance / dpi;
        const scaledDistance = inches * this.scaleRatio.value;
        
        return scaledDistance;
    }
    
    formatDistance(distance) {
        if (this.scaleRatio.toUnit.includes('foot') || this.scaleRatio.toUnit.includes('feet')) {
            const feet = Math.floor(distance);
            const inches = Math.round((distance - feet) * 12);
            if (inches === 0) {
                return `${feet}'`;
            } else if (feet === 0) {
                return `${inches}"`;
            } else {
                return `${feet}' ${inches}"`;
            }
        } else {
            return `${distance.toFixed(2)} ${this.scaleRatio.toUnit}`;
        }
    }
    
    drawCurrentMeasurement() {
        if (!this.currentMeasurement) return;
        
        this.drawLine(
            this.currentMeasurement.startX,
            this.currentMeasurement.startY,
            this.currentMeasurement.endX,
            this.currentMeasurement.endY,
            '#0066ff',
            true
        );
    }
    
    drawLine(x1, y1, x2, y2, color = '#ff0000', isDashed = false) {
        this.measureCtx.strokeStyle = color;
        this.measureCtx.lineWidth = 2;
        
        if (isDashed) {
            this.measureCtx.setLineDash([5, 5]);
        } else {
            this.measureCtx.setLineDash([]);
        }
        
        this.measureCtx.beginPath();
        this.measureCtx.moveTo(x1, y1);
        this.measureCtx.lineTo(x2, y2);
        this.measureCtx.stroke();
        
        this.measureCtx.fillStyle = color;
        this.measureCtx.beginPath();
        this.measureCtx.arc(x1, y1, 4, 0, 2 * Math.PI);
        this.measureCtx.fill();
        this.measureCtx.beginPath();
        this.measureCtx.arc(x2, y2, 4, 0, 2 * Math.PI);
        this.measureCtx.fill();
    }
    
    drawLabel(x1, y1, x2, y2, text) {
        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;
        
        const angle = Math.atan2(y2 - y1, x2 - x1);
        
        this.measureCtx.save();
        this.measureCtx.translate(midX, midY);
        
        if (Math.abs(angle) > Math.PI / 2) {
            this.measureCtx.rotate(angle + Math.PI);
        } else {
            this.measureCtx.rotate(angle);
        }
        
        this.measureCtx.fillStyle = 'white';
        this.measureCtx.fillRect(-30, -12, 60, 20);
        
        this.measureCtx.fillStyle = '#333';
        this.measureCtx.font = '14px Arial';
        this.measureCtx.textAlign = 'center';
        this.measureCtx.textBaseline = 'middle';
        this.measureCtx.fillText(text, 0, 0);
        
        this.measureCtx.restore();
    }
    
    redrawMeasurements() {
        this.measureCtx.clearRect(0, 0, this.measureCanvas.width, this.measureCanvas.height);
        
        this.measurements.forEach(m => {
            if (m.page === this.pageNum) {
                this.drawLine(m.startX, m.startY, m.endX, m.endY, '#ff0000');
                const distance = this.calculateDistance(m.startX, m.startY, m.endX, m.endY);
                this.drawLabel(m.startX, m.startY, m.endX, m.endY, this.formatDistance(distance));
            }
        });
    }
    
    clearMeasurements() {
        this.measurements = [];
        this.redrawMeasurements();
        this.updateMeasurementsList();
    }
    
    updateMeasurementsList() {
        const list = document.getElementById('measurementsList');
        list.innerHTML = '';
        
        this.measurements.forEach((m, index) => {
            const li = document.createElement('li');
            const distance = this.calculateDistance(m.startX, m.startY, m.endX, m.endY);
            li.innerHTML = `
                <span>Line ${index + 1} (Page ${m.page}): ${this.formatDistance(distance)}</span>
                <button onclick="app.removeMeasurement(${index})">Remove</button>
            `;
            list.appendChild(li);
        });
    }
    
    removeMeasurement(index) {
        this.measurements.splice(index, 1);
        this.redrawMeasurements();
        this.updateMeasurementsList();
    }
    
    exportMeasurements() {
        const data = this.measurements.map((m, index) => {
            const distance = this.calculateDistance(m.startX, m.startY, m.endX, m.endY);
            return {
                line: index + 1,
                page: m.page,
                distance: this.formatDistance(distance),
                rawDistance: distance,
                unit: this.scaleRatio.toUnit
            };
        });
        
        const jsonStr = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = 'measurements.json';
        a.click();
        
        URL.revokeObjectURL(url);
    }
}

const app = new PDFMeasurementTool();