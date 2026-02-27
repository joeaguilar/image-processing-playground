/**
 * Image Processing Playground - Demo Implementations
 * Individual demo logic for each section
 */

(function() {
    'use strict';

    // Wait for App to be ready
    const initDemos = () => {
        if (typeof App === 'undefined') {
            setTimeout(initDemos, 50);
            return;
        }

        // Initialize all demos with error handling
        const demos = [
            { name: 'Kernel', demo: KernelDemo },
            { name: 'FFT', demo: FFTDemo },
            { name: 'Zigzag', demo: ZigzagDemo },
            { name: 'Displacement', demo: DisplacementDemo },
            { name: 'Channel', demo: ChannelDemo },
            { name: 'Quantization', demo: QuantizationDemo },
            { name: 'Logarithmic', demo: LogarithmicDemo },
            { name: 'Bezier', demo: BezierDemo },
            { name: 'Keystone', demo: KeystoneDemo },
            { name: 'Edge', demo: EdgeDemo },
            { name: 'PixelSort', demo: PixelSortDemo }
        ];

        demos.forEach(({ name, demo }) => {
            try {
                demo.init();
                console.log(`${name} demo initialized`);
            } catch (e) {
                console.error(`Error initializing ${name} demo:`, e);
            }
        });
    };

    // =====================================================
    // Kernel Convolution Demo
    // =====================================================
    const KernelDemo = {
        animationId: null,
        isAnimating: false,
        animX: 0,
        animY: 0,
        sourceSmall: null,
        lastTime: 0,

        init() {
            this.bindControls();
            App.registerDemo('kernel', () => this.update());
            this.update();
        },

        bindControls() {
            const typeSelect = document.getElementById('kernelType');
            const speedSlider = document.getElementById('kernelSpeed');
            const animateBtn = document.getElementById('kernelAnimate');
            const intensitySlider = document.getElementById('kernelIntensity');

            if (typeSelect) typeSelect.addEventListener('change', () => this.update());
            if (intensitySlider) intensitySlider.addEventListener('input', () => this.update());
            if (animateBtn) {
                animateBtn.addEventListener('click', () => this.toggleAnimation());
            }
        },

        update() {
            const type = document.getElementById('kernelType')?.value || 'blur';
            const intensity = (document.getElementById('kernelIntensity')?.value || 100) / 100;
            const kernel = ConvolutionUtils.kernels[type];

            if (!kernel) return;

            const source = App.getSourceImageData();
            const processed = ConvolutionUtils.convolve(source, kernel);

            // Blend based on intensity
            if (intensity < 1) {
                const srcData = source.data;
                const procData = processed.data;
                for (let i = 0; i < srcData.length; i += 4) {
                    procData[i] = srcData[i] * (1 - intensity) + procData[i] * intensity;
                    procData[i + 1] = srcData[i + 1] * (1 - intensity) + procData[i + 1] * intensity;
                    procData[i + 2] = srcData[i + 2] * (1 - intensity) + procData[i + 2] * intensity;
                }
            }

            App.drawToCanvas('kernelAfter', processed);
            if (!this.isAnimating) {
                this.drawDiagram(kernel, type);
            }
        },

        drawDiagram(kernel, type, highlightX = -1, highlightY = -1) {
            const ctx = App.getContext('kernelDiagram');
            if (!ctx) return;

            const w = ctx.canvas.width;
            const h = ctx.canvas.height;

            ctx.fillStyle = '#0a0a0f';
            ctx.fillRect(0, 0, w, h);

            const kSize = kernel.length;

            if (this.isAnimating && this.sourceSmall) {
                // Animation mode: show image grid with kernel overlay
                const gridSize = 10;
                const cellSize = Math.min((w - 40) / gridSize, (h - 80) / gridSize);
                const startX = (w - gridSize * cellSize) / 2;
                const startY = 40;

                // Draw pixel grid from source image
                for (let y = 0; y < gridSize; y++) {
                    for (let x = 0; x < gridSize; x++) {
                        const px = startX + x * cellSize;
                        const py = startY + y * cellSize;
                        const imgX = Math.floor(x * this.sourceSmall.width / gridSize);
                        const imgY = Math.floor(y * this.sourceSmall.height / gridSize);
                        const idx = (imgY * this.sourceSmall.width + imgX) * 4;

                        const r = this.sourceSmall.data[idx];
                        const g = this.sourceSmall.data[idx + 1];
                        const b = this.sourceSmall.data[idx + 2];

                        ctx.fillStyle = `rgb(${r},${g},${b})`;
                        ctx.fillRect(px + 1, py + 1, cellSize - 2, cellSize - 2);

                        ctx.strokeStyle = '#2a2a3a';
                        ctx.strokeRect(px + 1, py + 1, cellSize - 2, cellSize - 2);
                    }
                }

                // Draw kernel overlay at current position
                const kHalf = Math.floor(kSize / 2);
                for (let ky = 0; ky < kSize; ky++) {
                    for (let kx = 0; kx < kSize; kx++) {
                        const gridX = this.animX + kx - kHalf;
                        const gridY = this.animY + ky - kHalf;

                        if (gridX >= 0 && gridX < gridSize && gridY >= 0 && gridY < gridSize) {
                            const px = startX + gridX * cellSize;
                            const py = startY + gridY * cellSize;
                            const val = kernel[ky][kx];

                            // Highlight overlay
                            if (val > 0) {
                                ctx.fillStyle = `rgba(99, 102, 241, 0.6)`;
                            } else if (val < 0) {
                                ctx.fillStyle = `rgba(239, 68, 68, 0.6)`;
                            } else {
                                ctx.fillStyle = `rgba(255, 255, 255, 0.2)`;
                            }
                            ctx.fillRect(px + 1, py + 1, cellSize - 2, cellSize - 2);

                            // Center pixel highlight
                            if (kx === kHalf && ky === kHalf) {
                                ctx.strokeStyle = '#22c55e';
                                ctx.lineWidth = 3;
                                ctx.strokeRect(px + 1, py + 1, cellSize - 2, cellSize - 2);
                                ctx.lineWidth = 1;
                            }

                            // Show weight
                            ctx.fillStyle = '#fff';
                            ctx.font = 'bold 10px monospace';
                            ctx.textAlign = 'center';
                            ctx.textBaseline = 'middle';
                            const displayVal = val === Math.floor(val) ? val.toString() : val.toFixed(2);
                            ctx.fillText(displayVal, px + cellSize / 2, py + cellSize / 2);
                        }
                    }
                }

                // Show output pixel calculation
                const outY = startY + gridSize * cellSize + 20;
                ctx.fillStyle = '#9090a0';
                ctx.font = '12px system-ui';
                ctx.textAlign = 'center';
                ctx.fillText(`Processing pixel (${this.animX}, ${this.animY}) - Multiplying neighbors by kernel weights`, w / 2, outY);

            } else {
                // Static mode: show kernel matrix
                const cellSize = 50;
                const matrixStartX = (w - kSize * cellSize) / 2;
                const matrixStartY = (h - kSize * cellSize) / 2;

                for (let y = 0; y < kSize; y++) {
                    for (let x = 0; x < kSize; x++) {
                        const val = kernel[y][x];
                        const px = matrixStartX + x * cellSize;
                        const py = matrixStartY + y * cellSize;

                        const intensity = Math.abs(val) * 255;
                        if (val > 0) {
                            ctx.fillStyle = `rgba(99, 102, 241, ${Math.min(1, intensity / 2)})`;
                        } else if (val < 0) {
                            ctx.fillStyle = `rgba(239, 68, 68, ${Math.min(1, intensity / 2)})`;
                        } else {
                            ctx.fillStyle = '#1a1a25';
                        }
                        ctx.fillRect(px, py, cellSize - 2, cellSize - 2);

                        ctx.strokeStyle = '#2a2a3a';
                        ctx.strokeRect(px, py, cellSize - 2, cellSize - 2);

                        ctx.fillStyle = '#e8e8f0';
                        ctx.font = '12px monospace';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        const displayVal = val === Math.floor(val) ? val.toString() : val.toFixed(3);
                        ctx.fillText(displayVal, px + cellSize / 2 - 1, py + cellSize / 2 - 1);
                    }
                }
            }

            // Title
            ctx.fillStyle = '#9090a0';
            ctx.font = '14px system-ui';
            ctx.textAlign = 'center';
            ctx.fillText(`${type.charAt(0).toUpperCase() + type.slice(1)} Kernel (${kSize}×${kSize})`, w / 2, 20);
        },

        toggleAnimation() {
            const btn = document.getElementById('kernelAnimate');
            this.isAnimating = !this.isAnimating;

            if (this.isAnimating) {
                btn.textContent = '⏹ Stop';
                btn.classList.add('active');
                this.animX = 1;
                this.animY = 1;
                this.sourceSmall = App.getSourceImageDataScaled(50, 50);
                this.lastTime = performance.now();
                this.animate();
            } else {
                btn.textContent = '▶ Animate';
                btn.classList.remove('active');
                if (this.animationId) {
                    cancelAnimationFrame(this.animationId);
                }
                this.update();
            }
        },

        animate() {
            if (!this.isAnimating) return;

            const now = performance.now();
            const speed = parseInt(document.getElementById('kernelSpeed')?.value || 5);
            const interval = 500 / speed;

            if (now - this.lastTime > interval) {
                this.lastTime = now;
                const type = document.getElementById('kernelType')?.value || 'blur';
                const kernel = ConvolutionUtils.kernels[type];

                this.drawDiagram(kernel, type, this.animX, this.animY);

                // Move to next pixel
                this.animX++;
                if (this.animX >= 9) {
                    this.animX = 1;
                    this.animY++;
                    if (this.animY >= 9) {
                        this.animY = 1;
                    }
                }
            }

            this.animationId = requestAnimationFrame(() => this.animate());
        }
    };

    // =====================================================
    // FFT Demo
    // =====================================================
    const FFTDemo = {
        cachedFFT: null,
        cacheKey: null,
        initialized: false,
        animationId: null,
        isAnimating: false,
        animationProgress: 0,
        lastTime: 0,

        init() {
            this.bindControls();
            App.registerDemo('fft', () => this.reset());
            // Don't compute FFT on load - show placeholder instead
            this.drawPlaceholder();
        },

        drawPlaceholder() {
            const ctx = App.getContext('fftDiagram');
            if (!ctx) return;
            ctx.fillStyle = '#0a0a0f';
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            ctx.fillStyle = '#9090a0';
            ctx.font = '14px system-ui';
            ctx.textAlign = 'center';
            ctx.fillText('Click any control to compute FFT', ctx.canvas.width / 2, ctx.canvas.height / 2);

            // Also show source in After canvas
            const source = App.getSourceImageData();
            if (source) App.drawToCanvas('fftAfter', source);
        },

        reset() {
            this.initialized = false;
            this.cachedFFT = null;
            if (this.isAnimating) {
                this.toggleAnimation();
            }
            this.drawPlaceholder();
        },

        bindControls() {
            const modeSelect = document.getElementById('fftMode');
            const logScale = document.getElementById('fftLogScale');
            const filterSelect = document.getElementById('fftFilter');
            const cutoffSlider = document.getElementById('fftCutoff');
            const animateBtn = document.getElementById('fftAnimate');

            const ensureComputed = () => {
                if (!this.initialized) {
                    this.initialized = true;
                    this.computeFFT();
                }
            };

            if (modeSelect) modeSelect.addEventListener('change', () => { ensureComputed(); this.drawDiagram(); });
            if (logScale) logScale.addEventListener('change', () => { ensureComputed(); this.drawDiagram(); });
            if (filterSelect) filterSelect.addEventListener('change', () => { ensureComputed(); this.applyFilter(); });
            if (cutoffSlider) cutoffSlider.addEventListener('input', () => { ensureComputed(); this.applyFilter(); });
            if (animateBtn) animateBtn.addEventListener('click', () => { ensureComputed(); this.toggleAnimation(); });
        },

        toggleAnimation() {
            const btn = document.getElementById('fftAnimate');
            this.isAnimating = !this.isAnimating;

            if (this.isAnimating) {
                btn.textContent = '⏹ Stop';
                btn.classList.add('active');
                this.animationProgress = 0;
                this.lastTime = performance.now();
                this.animate();
            } else {
                btn.textContent = '▶ Show Decomposition';
                btn.classList.remove('active');
                if (this.animationId) {
                    cancelAnimationFrame(this.animationId);
                }
                this.drawDiagram();
                this.applyFilter();
            }
        },

        animate() {
            if (!this.isAnimating || !this.cachedFFT) return;

            const now = performance.now();
            if (now - this.lastTime > 50) { // Update every 50ms
                this.lastTime = now;
                this.animationProgress += 0.02;
                if (this.animationProgress > 1) {
                    this.animationProgress = 0;
                }
                this.drawDecomposition(this.animationProgress);
            }

            this.animationId = requestAnimationFrame(() => this.animate());
        },

        drawDecomposition(progress) {
            if (!this.cachedFFT || !this.cachedFFT.channels) return;

            const { channels, size, originalWidth, originalHeight, real, imag } = this.cachedFFT;

            // Draw the spectrum with current frequency cutoff highlighted
            const ctx = App.getContext('fftDiagram');
            if (ctx) {
                const w = ctx.canvas.width;
                const h = ctx.canvas.height;

                ctx.fillStyle = '#0a0a0f';
                ctx.fillRect(0, 0, w, h);

                // Draw magnitude spectrum
                const logScale = document.getElementById('fftLogScale')?.checked !== false;
                this.drawSpectrum(ctx, real, imag, size, 20, 30, w - 40, h - 70, logScale, 'magnitude');

                // Draw circular indicator showing current frequency inclusion
                const centerX = 20 + (w - 40) / 2;
                const centerY = 30 + (h - 70) / 2;
                const maxRadius = Math.min((w - 40), (h - 70)) / 2;
                const currentRadius = progress * maxRadius;

                ctx.strokeStyle = '#22c55e';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(centerX, centerY, currentRadius, 0, Math.PI * 2);
                ctx.stroke();

                // Title
                ctx.fillStyle = '#9090a0';
                ctx.font = '14px system-ui';
                ctx.textAlign = 'center';
                ctx.fillText(`Frequency Decomposition - ${Math.round(progress * 100)}% of frequencies`, w / 2, 20);
                ctx.fillText('Green circle shows included frequencies (low → high)', w / 2, h - 10);
            }

            // Reconstruct image with limited frequencies
            const centerX = size / 2;
            const centerY = size / 2;
            const maxDist = Math.sqrt(centerX * centerX + centerY * centerY);
            const threshold = progress;

            const outputChannels = channels.map(channel => {
                const filteredReal = new Float64Array(channel.unshiftedReal);
                const filteredImag = new Float64Array(channel.unshiftedImag);

                for (let y = 0; y < size; y++) {
                    for (let x = 0; x < size; x++) {
                        const shiftedX = (x + size / 2) % size;
                        const shiftedY = (y + size / 2) % size;
                        const dx = shiftedX - centerX;
                        const dy = shiftedY - centerY;
                        const dist = Math.sqrt(dx * dx + dy * dy) / maxDist;

                        const factor = dist < threshold ? 1 : 0;
                        const idx = y * size + x;
                        filteredReal[idx] *= factor;
                        filteredImag[idx] *= factor;
                    }
                }

                FFTUtils.fft2D(filteredReal, filteredImag, size, size, true);
                return filteredReal;
            });

            // Convert to image
            const output = new ImageData(originalWidth, originalHeight);
            for (let y = 0; y < originalHeight; y++) {
                for (let x = 0; x < originalWidth; x++) {
                    const srcX = Math.floor(x * size / originalWidth);
                    const srcY = Math.floor(y * size / originalHeight);
                    const srcIdx = srcY * size + srcX;
                    const idx = (y * originalWidth + x) * 4;

                    output.data[idx] = MathUtils.clamp(Math.round(outputChannels[0][srcIdx]), 0, 255);
                    output.data[idx + 1] = MathUtils.clamp(Math.round(outputChannels[1][srcIdx]), 0, 255);
                    output.data[idx + 2] = MathUtils.clamp(Math.round(outputChannels[2][srcIdx]), 0, 255);
                    output.data[idx + 3] = 255;
                }
            }

            App.drawToCanvas('fftAfter', output);
        },

        update() {
            try {
                this.cachedFFT = null;
                this.cacheKey = null;
                this.computeFFT();
                this.drawDiagram();
                this.applyFilter();
            } catch (e) {
                console.error('FFT update error:', e);
            }
        },

        computeFFT() {
            const source = App.getSourceImageData();
            if (!source) {
                console.error('FFT: No source image');
                return;
            }
            const { width, height, data } = source;

            // Ensure power of 2 dimensions (use smaller size for performance)
            const size = Math.min(128, MathUtils.nextPow2(Math.max(width, height)));

            // Process each color channel separately
            const channels = [];
            for (let c = 0; c < 3; c++) {
                // Resample channel to power of 2
                const resampled = new Float64Array(size * size);
                for (let y = 0; y < size; y++) {
                    for (let x = 0; x < size; x++) {
                        const srcX = Math.floor(x * width / size);
                        const srcY = Math.floor(y * height / size);
                        resampled[y * size + x] = data[(srcY * width + srcX) * 4 + c];
                    }
                }

                // Prepare complex arrays
                const real = new Float64Array(resampled);
                const imag = new Float64Array(size * size);

                // Apply 2D FFT
                FFTUtils.fft2D(real, imag, size, size, false);

                // Shift to center (for visualization)
                const shiftedReal = FFTUtils.fftShift(real, size, size);
                const shiftedImag = FFTUtils.fftShift(imag, size, size);

                channels.push({
                    real: shiftedReal,
                    imag: shiftedImag,
                    unshiftedReal: real,
                    unshiftedImag: imag
                });
            }

            // For diagram visualization, use grayscale (average of channels)
            const gray = ImageUtils.toGrayscale(source);
            const grayResampled = new Float64Array(size * size);
            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    const srcX = Math.floor(x * width / size);
                    const srcY = Math.floor(y * height / size);
                    grayResampled[y * size + x] = gray[srcY * width + srcX];
                }
            }
            const grayReal = new Float64Array(grayResampled);
            const grayImag = new Float64Array(size * size);
            FFTUtils.fft2D(grayReal, grayImag, size, size, false);

            this.cachedFFT = {
                // Grayscale for visualization
                real: FFTUtils.fftShift(grayReal, size, size),
                imag: FFTUtils.fftShift(grayImag, size, size),
                // Per-channel data for filtering
                channels: channels,
                size: size,
                originalWidth: width,
                originalHeight: height
            };
        },

        drawDiagram() {
            const ctx = App.getContext('fftDiagram');
            if (!ctx || !this.cachedFFT) return;

            const w = ctx.canvas.width;
            const h = ctx.canvas.height;
            const mode = document.getElementById('fftMode')?.value || 'magnitude';
            const logScale = document.getElementById('fftLogScale')?.checked !== false;

            const { real, imag, size } = this.cachedFFT;

            ctx.fillStyle = '#0a0a0f';
            ctx.fillRect(0, 0, w, h);

            if (mode === 'both') {
                // Split view
                this.drawSpectrum(ctx, real, imag, size, 10, 30, (w - 30) / 2, h - 50, logScale, 'magnitude');
                this.drawSpectrum(ctx, real, imag, size, w / 2 + 10, 30, (w - 30) / 2, h - 50, logScale, 'phase');

                ctx.fillStyle = '#9090a0';
                ctx.font = '12px system-ui';
                ctx.textAlign = 'center';
                ctx.fillText('Magnitude', w / 4, 20);
                ctx.fillText('Phase', 3 * w / 4, 20);
            } else {
                this.drawSpectrum(ctx, real, imag, size, 20, 30, w - 40, h - 50, logScale, mode);

                ctx.fillStyle = '#9090a0';
                ctx.font = '14px system-ui';
                ctx.textAlign = 'center';
                ctx.fillText(`${mode.charAt(0).toUpperCase() + mode.slice(1)} Spectrum${logScale ? ' (log scale)' : ''}`, w / 2, 20);
            }
        },

        drawSpectrum(ctx, real, imag, size, x, y, w, h, logScale, type) {
            const imageData = ctx.createImageData(Math.floor(w), Math.floor(h));
            const data = imageData.data;

            // Compute spectrum values
            const values = new Float64Array(size * size);
            let maxVal = 0;

            for (let i = 0; i < size * size; i++) {
                if (type === 'magnitude') {
                    values[i] = Math.sqrt(real[i] * real[i] + imag[i] * imag[i]);
                    if (logScale) values[i] = Math.log(1 + values[i]);
                } else {
                    values[i] = Math.atan2(imag[i], real[i]);
                }
                if (Math.abs(values[i]) > maxVal) maxVal = Math.abs(values[i]);
            }

            // Draw to image data
            for (let py = 0; py < h; py++) {
                for (let px = 0; px < w; px++) {
                    const sx = Math.floor(px * size / w);
                    const sy = Math.floor(py * size / h);
                    const val = values[sy * size + sx];

                    const idx = (py * Math.floor(w) + px) * 4;
                    let brightness;

                    if (type === 'magnitude') {
                        brightness = (val / maxVal) * 255;
                        data[idx] = brightness;
                        data[idx + 1] = brightness;
                        data[idx + 2] = brightness;
                    } else {
                        // Phase: map to hue
                        const hue = ((val + Math.PI) / (2 * Math.PI)) * 360;
                        const [r, g, b] = ColorUtils.hslToRgb(hue, 80, 50);
                        data[idx] = r;
                        data[idx + 1] = g;
                        data[idx + 2] = b;
                    }
                    data[idx + 3] = 255;
                }
            }

            ctx.putImageData(imageData, x, y);

            // Draw border
            ctx.strokeStyle = '#2a2a3a';
            ctx.strokeRect(x, y, w, h);
        },

        applyFilter() {
            if (!this.cachedFFT || !this.cachedFFT.channels) return;

            const filterType = document.getElementById('fftFilter')?.value || 'lowpass';
            const cutoff = parseInt(document.getElementById('fftCutoff')?.value || 50) / 100;

            const { channels, size, originalWidth, originalHeight } = this.cachedFFT;

            // Pre-compute filter factors for each position
            const centerX = size / 2;
            const centerY = size / 2;
            const maxDist = Math.sqrt(centerX * centerX + centerY * centerY);
            const factors = new Float64Array(size * size);

            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    const shiftedX = (x + size / 2) % size;
                    const shiftedY = (y + size / 2) % size;
                    const dx = shiftedX - centerX;
                    const dy = shiftedY - centerY;
                    const dist = Math.sqrt(dx * dx + dy * dy) / maxDist;

                    let factor = 1;
                    const threshold = cutoff;

                    switch (filterType) {
                        case 'lowpass':
                            factor = dist < threshold ? 1 : 0;
                            if (dist >= threshold * 0.8 && dist < threshold) {
                                factor = 1 - (dist - threshold * 0.8) / (threshold * 0.2);
                            }
                            break;
                        case 'highpass':
                            factor = dist > (1 - threshold) ? 1 : 0;
                            if (dist > (1 - threshold) * 0.8 && dist <= (1 - threshold)) {
                                factor = (dist - (1 - threshold) * 0.8) / ((1 - threshold) * 0.2);
                            }
                            break;
                        case 'bandpass':
                            const low = (1 - threshold) * 0.5;
                            const high = threshold;
                            factor = (dist > low && dist < high) ? 1 : 0;
                            break;
                    }
                    factors[y * size + x] = factor;
                }
            }

            // Process each color channel
            const outputChannels = channels.map(channel => {
                const filteredReal = new Float64Array(channel.unshiftedReal);
                const filteredImag = new Float64Array(channel.unshiftedImag);

                // Apply filter
                for (let i = 0; i < size * size; i++) {
                    filteredReal[i] *= factors[i];
                    filteredImag[i] *= factors[i];
                }

                // Inverse FFT
                FFTUtils.fft2D(filteredReal, filteredImag, size, size, true);
                return filteredReal;
            });

            // Convert back to color image
            const output = new ImageData(originalWidth, originalHeight);

            for (let y = 0; y < originalHeight; y++) {
                for (let x = 0; x < originalWidth; x++) {
                    const srcX = Math.floor(x * size / originalWidth);
                    const srcY = Math.floor(y * size / originalHeight);
                    const srcIdx = srcY * size + srcX;
                    const idx = (y * originalWidth + x) * 4;

                    output.data[idx] = MathUtils.clamp(Math.round(outputChannels[0][srcIdx]), 0, 255);
                    output.data[idx + 1] = MathUtils.clamp(Math.round(outputChannels[1][srcIdx]), 0, 255);
                    output.data[idx + 2] = MathUtils.clamp(Math.round(outputChannels[2][srcIdx]), 0, 255);
                    output.data[idx + 3] = 255;
                }
            }

            App.drawToCanvas('fftAfter', output);
        }
    };

    // =====================================================
    // Zig-Zag Demo
    // =====================================================
    const ZigzagDemo = {
        animationId: null,
        isAnimating: false,
        animIndex: 0,
        lastTime: 0,
        initialized: false,

        init() {
            this.bindControls();
            App.registerDemo('zigzag', () => this.reset());
            // Don't compute DCT on load - show placeholder instead
            this.drawPlaceholder();
        },

        drawPlaceholder() {
            // Draw diagram without computing compression
            this.drawDiagram();

            // Show source in After canvas
            const source = App.getSourceImageData();
            if (source) App.drawToCanvas('zigzagAfter', source);
        },

        reset() {
            this.initialized = false;
            this.drawPlaceholder();
        },

        bindControls() {
            const sizeSelect = document.getElementById('zigzagSize');
            const valuesCheck = document.getElementById('zigzagValues');
            const qualitySlider = document.getElementById('zigzagQuality');
            const animateBtn = document.getElementById('zigzagAnimate');

            const ensureComputed = () => {
                if (!this.initialized) {
                    this.initialized = true;
                }
                this.update();
            };

            if (sizeSelect) sizeSelect.addEventListener('change', () => { this.drawDiagram(); });
            if (valuesCheck) valuesCheck.addEventListener('change', () => { this.drawDiagram(); });
            if (qualitySlider) qualitySlider.addEventListener('input', () => ensureComputed());
            if (animateBtn) animateBtn.addEventListener('click', () => this.toggleAnimation());
        },

        update() {
            if (!this.isAnimating) {
                this.drawDiagram();
            }
            this.applyCompression();
        },

        drawDiagram(highlightUpTo = -1) {
            const ctx = App.getContext('zigzagDiagram');
            if (!ctx) return;

            const size = parseInt(document.getElementById('zigzagSize')?.value || 8);
            const showValues = document.getElementById('zigzagValues')?.checked !== false;
            const quality = parseInt(document.getElementById('zigzagQuality')?.value || 32);
            const order = ZigZagUtils.generateOrder(size);

            const w = ctx.canvas.width;
            const h = ctx.canvas.height;

            ctx.fillStyle = '#0a0a0f';
            ctx.fillRect(0, 0, w, h);

            const cellSize = Math.min((w - 60) / size, (h - 60) / size);
            const startX = (w - size * cellSize) / 2;
            const startY = (h - size * cellSize) / 2;

            // Draw cells
            order.forEach(({ x, y, index }) => {
                const px = startX + x * cellSize;
                const py = startY + y * cellSize;

                // Color based on index (frequency) and whether it's kept
                const kept = index < quality;
                const hue = (index / (size * size)) * 240;

                if (highlightUpTo >= 0) {
                    // Animation mode
                    if (index < highlightUpTo) {
                        ctx.fillStyle = `hsl(${hue}, 70%, 40%)`;
                    } else if (index === highlightUpTo) {
                        ctx.fillStyle = '#22c55e';
                    } else {
                        ctx.fillStyle = '#1a1a25';
                    }
                } else {
                    // Static mode
                    if (kept) {
                        ctx.fillStyle = `hsl(${hue}, 60%, 35%)`;
                    } else {
                        ctx.fillStyle = '#1a1a25';
                    }
                }

                ctx.fillRect(px + 1, py + 1, cellSize - 2, cellSize - 2);

                ctx.strokeStyle = kept ? '#3b82f6' : '#2a2a3a';
                ctx.lineWidth = kept ? 2 : 1;
                ctx.strokeRect(px + 1, py + 1, cellSize - 2, cellSize - 2);
                ctx.lineWidth = 1;

                if (showValues && cellSize > 25) {
                    ctx.fillStyle = kept ? '#e8e8f0' : '#606070';
                    ctx.font = `${Math.min(12, cellSize / 3)}px monospace`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(index.toString(), px + cellSize / 2, py + cellSize / 2);
                }
            });

            // Draw path up to highlight point or quality cutoff
            const pathEnd = highlightUpTo >= 0 ? highlightUpTo + 1 : quality;
            ctx.strokeStyle = '#6366f1';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < Math.min(pathEnd, order.length); i++) {
                const { x, y } = order[i];
                const px = startX + x * cellSize + cellSize / 2;
                const py = startY + y * cellSize + cellSize / 2;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.stroke();

            // Title and info
            ctx.fillStyle = '#9090a0';
            ctx.font = '14px system-ui';
            ctx.textAlign = 'center';
            ctx.fillText(`Zig-Zag Pattern (${size}×${size})`, w / 2, 20);

            ctx.font = '12px system-ui';
            ctx.fillText(`Keeping ${quality} of ${size * size} coefficients (${Math.round(quality / (size * size) * 100)}%)`, w / 2, h - 10);
        },

        toggleAnimation() {
            const btn = document.getElementById('zigzagAnimate');
            this.isAnimating = !this.isAnimating;

            if (this.isAnimating) {
                btn.textContent = '⏹ Stop';
                btn.classList.add('active');
                this.animIndex = 0;
                this.lastTime = performance.now();
                this.animate();
            } else {
                btn.textContent = '▶ Animate Path';
                btn.classList.remove('active');
                if (this.animationId) {
                    cancelAnimationFrame(this.animationId);
                }
                this.drawDiagram();
            }
        },

        animate() {
            if (!this.isAnimating) return;

            const now = performance.now();
            const size = parseInt(document.getElementById('zigzagSize')?.value || 8);
            const total = size * size;

            if (now - this.lastTime > 80) {
                this.lastTime = now;
                this.drawDiagram(this.animIndex);
                this.animIndex++;
                if (this.animIndex >= total) {
                    this.animIndex = 0;
                }
            }

            this.animationId = requestAnimationFrame(() => this.animate());
        },

        // DCT-II for 8x8 block
        dct2D(block) {
            const N = block.length;
            const result = Array(N).fill().map(() => Array(N).fill(0));

            for (let u = 0; u < N; u++) {
                for (let v = 0; v < N; v++) {
                    let sum = 0;
                    for (let x = 0; x < N; x++) {
                        for (let y = 0; y < N; y++) {
                            sum += block[x][y] *
                                Math.cos((2 * x + 1) * u * Math.PI / (2 * N)) *
                                Math.cos((2 * y + 1) * v * Math.PI / (2 * N));
                        }
                    }
                    const cu = u === 0 ? 1 / Math.sqrt(2) : 1;
                    const cv = v === 0 ? 1 / Math.sqrt(2) : 1;
                    result[u][v] = 0.25 * cu * cv * sum;
                }
            }
            return result;
        },

        // Inverse DCT-II for 8x8 block
        idct2D(coeffs) {
            const N = coeffs.length;
            const result = Array(N).fill().map(() => Array(N).fill(0));

            for (let x = 0; x < N; x++) {
                for (let y = 0; y < N; y++) {
                    let sum = 0;
                    for (let u = 0; u < N; u++) {
                        for (let v = 0; v < N; v++) {
                            const cu = u === 0 ? 1 / Math.sqrt(2) : 1;
                            const cv = v === 0 ? 1 / Math.sqrt(2) : 1;
                            sum += cu * cv * coeffs[u][v] *
                                Math.cos((2 * x + 1) * u * Math.PI / (2 * N)) *
                                Math.cos((2 * y + 1) * v * Math.PI / (2 * N));
                        }
                    }
                    result[x][y] = 0.25 * sum;
                }
            }
            return result;
        },

        applyCompression() {
            try {
                const source = App.getSourceImageData();
                if (!source) {
                    console.error('Zigzag: No source image');
                    return;
                }
                const { width, height, data } = source;
                const quality = parseInt(document.getElementById('zigzagQuality')?.value || 32);
                const blockSize = 8;

                const output = new ImageData(width, height);
                const order = ZigZagUtils.generateOrder(blockSize);

                // Process each color channel separately to preserve color
                const channels = [
                    new Float32Array(width * height), // R
                    new Float32Array(width * height), // G
                    new Float32Array(width * height)  // B
                ];

                // Extract channels from source
                for (let i = 0; i < width * height; i++) {
                    channels[0][i] = data[i * 4];
                    channels[1][i] = data[i * 4 + 1];
                    channels[2][i] = data[i * 4 + 2];
                }

                // Process each channel through DCT compression
                const outputChannels = channels.map(channel => {
                    const result = new Float32Array(width * height);

                    // Process image in 8x8 blocks
                    for (let by = 0; by < height; by += blockSize) {
                        for (let bx = 0; bx < width; bx += blockSize) {
                            // Extract block
                            const block = Array(blockSize).fill().map(() => Array(blockSize).fill(0));
                            for (let y = 0; y < blockSize; y++) {
                                for (let x = 0; x < blockSize; x++) {
                                    const px = Math.min(bx + x, width - 1);
                                    const py = Math.min(by + y, height - 1);
                                    block[y][x] = channel[py * width + px] - 128; // Center around 0
                                }
                            }

                            // Apply DCT
                            const dctBlock = this.dct2D(block);

                            // Zig-zag scan and truncate
                            const coeffs = ZigZagUtils.scan(dctBlock, order);

                            // Zero out high-frequency coefficients
                            for (let i = quality; i < coeffs.length; i++) {
                                coeffs[i] = 0;
                            }

                            // Inverse zig-zag
                            const truncated = ZigZagUtils.inverseScan(coeffs, order, blockSize);

                            // Inverse DCT
                            const reconstructed = this.idct2D(truncated);

                            // Write back to result
                            for (let y = 0; y < blockSize; y++) {
                                for (let x = 0; x < blockSize; x++) {
                                    const px = bx + x;
                                    const py = by + y;
                                    if (px < width && py < height) {
                                        result[py * width + px] = reconstructed[y][x] + 128;
                                    }
                                }
                            }
                        }
                    }
                    return result;
                });

                // Combine channels back into output
                for (let i = 0; i < width * height; i++) {
                    const idx = i * 4;
                    output.data[idx] = MathUtils.clamp(Math.round(outputChannels[0][i]), 0, 255);
                    output.data[idx + 1] = MathUtils.clamp(Math.round(outputChannels[1][i]), 0, 255);
                    output.data[idx + 2] = MathUtils.clamp(Math.round(outputChannels[2][i]), 0, 255);
                    output.data[idx + 3] = 255;
                }

                App.drawToCanvas('zigzagAfter', output);
            } catch (e) {
                console.error('Zigzag compression error:', e);
            }
        }
    };

    // =====================================================
    // Displacement Demo
    // =====================================================
    const DisplacementDemo = {
        animationId: null,
        isAnimating: false,
        particles: [],
        cachedDispMap: null,

        init() {
            this.bindControls();
            App.registerDemo('displacement', () => this.update());
            this.update();
        },

        bindControls() {
            const mapSelect = document.getElementById('displacementMap');
            const scaleSlider = document.getElementById('displacementScale');
            const animateBtn = document.getElementById('displacementAnimate');

            if (mapSelect) mapSelect.addEventListener('change', () => this.update());
            if (scaleSlider) scaleSlider.addEventListener('input', () => this.update());
            if (animateBtn) animateBtn.addEventListener('click', () => this.toggleAnimation());
        },

        update() {
            const mapType = document.getElementById('displacementMap')?.value || 'noise';
            const scale = parseInt(document.getElementById('displacementScale')?.value || 20);

            if (!this.isAnimating) {
                this.drawDiagram(mapType);
            }
            this.applyDisplacement(mapType, scale);
        },

        toggleAnimation() {
            const btn = document.getElementById('displacementAnimate');
            this.isAnimating = !this.isAnimating;

            if (this.isAnimating) {
                btn.textContent = '⏹ Stop';
                btn.classList.add('active');
                this.initParticles();
                this.animate();
            } else {
                btn.textContent = '▶ Show Flow';
                btn.classList.remove('active');
                if (this.animationId) {
                    cancelAnimationFrame(this.animationId);
                }
                this.update();
            }
        },

        initParticles() {
            const ctx = App.getContext('displacementDiagram');
            if (!ctx) return;

            const w = ctx.canvas.width;
            const h = ctx.canvas.height;
            const mapType = document.getElementById('displacementMap')?.value || 'noise';

            // Cache the displacement map
            this.cachedDispMap = DefaultImageGenerator.generateDisplacementMap(w, h, mapType, 42);

            // Create particles in a grid
            this.particles = [];
            const numParticles = 200;
            for (let i = 0; i < numParticles; i++) {
                this.particles.push({
                    x: Math.random() * w,
                    y: Math.random() * h,
                    originX: 0,
                    originY: 0,
                    life: Math.random() * 100
                });
                this.particles[i].originX = this.particles[i].x;
                this.particles[i].originY = this.particles[i].y;
            }
        },

        animate() {
            if (!this.isAnimating) return;

            const ctx = App.getContext('displacementDiagram');
            if (!ctx || !this.cachedDispMap) return;

            const w = ctx.canvas.width;
            const h = ctx.canvas.height;
            const scale = parseInt(document.getElementById('displacementScale')?.value || 20) / 10;

            // Draw displacement map as background
            ctx.putImageData(this.cachedDispMap, 0, 0);

            // Draw and update particles
            ctx.fillStyle = '#22c55e';

            this.particles.forEach(p => {
                // Get displacement at particle position
                const px = Math.floor(MathUtils.clamp(p.x, 0, w - 1));
                const py = Math.floor(MathUtils.clamp(p.y, 0, h - 1));
                const idx = (py * w + px) * 4;

                const dx = (this.cachedDispMap.data[idx] / 127.5 - 1) * scale;
                const dy = (this.cachedDispMap.data[idx + 1] / 127.5 - 1) * scale;

                // Draw particle trail
                ctx.globalAlpha = 0.8;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
                ctx.fill();

                // Draw motion vector
                ctx.strokeStyle = '#22c55e';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(p.x + dx * 3, p.y + dy * 3);
                ctx.stroke();

                // Update particle position
                p.x += dx * 0.5;
                p.y += dy * 0.5;
                p.life--;

                // Reset particle if it goes out of bounds or life ends
                if (p.x < 0 || p.x >= w || p.y < 0 || p.y >= h || p.life <= 0) {
                    p.x = Math.random() * w;
                    p.y = Math.random() * h;
                    p.life = 50 + Math.random() * 50;
                }
            });

            ctx.globalAlpha = 1;

            this.animationId = requestAnimationFrame(() => this.animate());
        },

        drawDiagram(mapType) {
            const ctx = App.getContext('displacementDiagram');
            if (!ctx) return;

            const w = ctx.canvas.width;
            const h = ctx.canvas.height;

            // Generate and display displacement map
            const dispMap = DefaultImageGenerator.generateDisplacementMap(w, h, mapType, 42);
            ctx.putImageData(dispMap, 0, 0);

            // Draw vector field overlay
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.lineWidth = 1;

            const step = 20;
            for (let y = step; y < h; y += step) {
                for (let x = step; x < w; x += step) {
                    const idx = (y * w + x) * 4;
                    const dx = (dispMap.data[idx] / 127.5 - 1) * 10;
                    const dy = (dispMap.data[idx + 1] / 127.5 - 1) * 10;

                    ctx.beginPath();
                    ctx.moveTo(x, y);
                    ctx.lineTo(x + dx, y + dy);
                    ctx.stroke();

                    // Arrow head
                    const angle = Math.atan2(dy, dx);
                    ctx.beginPath();
                    ctx.moveTo(x + dx, y + dy);
                    ctx.lineTo(x + dx - 4 * Math.cos(angle - 0.5), y + dy - 4 * Math.sin(angle - 0.5));
                    ctx.moveTo(x + dx, y + dy);
                    ctx.lineTo(x + dx - 4 * Math.cos(angle + 0.5), y + dy - 4 * Math.sin(angle + 0.5));
                    ctx.stroke();
                }
            }
        },

        applyDisplacement(mapType, scale) {
            const source = App.getSourceImageData();
            const dispMap = DefaultImageGenerator.generateDisplacementMap(source.width, source.height, mapType, 42);

            const output = new ImageData(source.width, source.height);
            const srcData = source.data;
            const mapData = dispMap.data;
            const outData = output.data;

            for (let y = 0; y < source.height; y++) {
                for (let x = 0; x < source.width; x++) {
                    const idx = (y * source.width + x) * 4;
                    const dx = (mapData[idx] / 127.5 - 1) * scale;
                    const dy = (mapData[idx + 1] / 127.5 - 1) * scale;

                    const sx = Math.max(0, Math.min(source.width - 1, Math.round(x + dx)));
                    const sy = Math.max(0, Math.min(source.height - 1, Math.round(y + dy)));
                    const srcIdx = (sy * source.width + sx) * 4;

                    outData[idx] = srcData[srcIdx];
                    outData[idx + 1] = srcData[srcIdx + 1];
                    outData[idx + 2] = srcData[srcIdx + 2];
                    outData[idx + 3] = 255;
                }
            }

            App.drawToCanvas('displacementAfter', output);
        }
    };

    // =====================================================
    // Channel Shifting Demo
    // =====================================================
    const ChannelDemo = {
        init() {
            this.bindControls();
            App.registerDemo('channel', () => this.update());
            this.update();
        },

        bindControls() {
            const redSlider = document.getElementById('redOffset');
            const greenSlider = document.getElementById('greenOffset');
            const blueSlider = document.getElementById('blueOffset');
            const dirSelect = document.getElementById('shiftDirection');

            [redSlider, greenSlider, blueSlider].forEach(el => {
                if (el) el.addEventListener('input', () => this.update());
            });
            if (dirSelect) dirSelect.addEventListener('change', () => this.update());
        },

        update() {
            const rOffset = parseInt(document.getElementById('redOffset')?.value || -10);
            const gOffset = parseInt(document.getElementById('greenOffset')?.value || 0);
            const bOffset = parseInt(document.getElementById('blueOffset')?.value || 10);
            const direction = document.getElementById('shiftDirection')?.value || 'horizontal';

            this.drawDiagram(rOffset, gOffset, bOffset);
            this.applyShift(rOffset, gOffset, bOffset, direction);
        },

        drawDiagram(rOffset, gOffset, bOffset) {
            const ctx = App.getContext('channelDiagram');
            if (!ctx) return;

            const w = ctx.canvas.width;
            const h = ctx.canvas.height;

            ctx.fillStyle = '#0a0a0f';
            ctx.fillRect(0, 0, w, h);

            // Draw channel boxes
            const boxWidth = 120;
            const boxHeight = 80;
            const spacing = 30;
            const totalWidth = boxWidth * 3 + spacing * 2;
            const startX = (w - totalWidth) / 2;
            const y = h / 2 - boxHeight / 2;

            const channels = [
                { name: 'Red', color: '#ef4444', offset: rOffset },
                { name: 'Green', color: '#22c55e', offset: gOffset },
                { name: 'Blue', color: '#3b82f6', offset: bOffset }
            ];

            channels.forEach((ch, i) => {
                const x = startX + i * (boxWidth + spacing);

                // Box with offset indication
                ctx.strokeStyle = ch.color;
                ctx.lineWidth = 3;
                ctx.strokeRect(x + ch.offset / 2, y, boxWidth, boxHeight);

                ctx.fillStyle = ch.color + '40';
                ctx.fillRect(x + ch.offset / 2, y, boxWidth, boxHeight);

                ctx.fillStyle = ch.color;
                ctx.font = 'bold 16px system-ui';
                ctx.textAlign = 'center';
                ctx.fillText(ch.name, x + boxWidth / 2 + ch.offset / 2, y + boxHeight / 2);
                ctx.font = '12px monospace';
                ctx.fillText(`offset: ${ch.offset}px`, x + boxWidth / 2 + ch.offset / 2, y + boxHeight / 2 + 20);
            });
        },

        applyShift(rOffset, gOffset, bOffset, direction) {
            const source = App.getSourceImageData();
            const { width, height, data } = source;
            const output = new Uint8ClampedArray(data.length);

            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    const idx = (y * width + x) * 4;

                    let rX = x, rY = y, gX = x, gY = y, bX = x, bY = y;

                    if (direction === 'horizontal') {
                        rX = x + rOffset;
                        gX = x + gOffset;
                        bX = x + bOffset;
                    } else if (direction === 'vertical') {
                        rY = y + rOffset;
                        gY = y + gOffset;
                        bY = y + bOffset;
                    } else if (direction === 'radial') {
                        const cx = width / 2, cy = height / 2;
                        const dx = x - cx, dy = y - cy;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        const angle = Math.atan2(dy, dx);
                        const rDist = dist + rOffset;
                        const gDist = dist + gOffset;
                        const bDist = dist + bOffset;
                        rX = cx + Math.cos(angle) * rDist;
                        rY = cy + Math.sin(angle) * rDist;
                        gX = cx + Math.cos(angle) * gDist;
                        gY = cy + Math.sin(angle) * gDist;
                        bX = cx + Math.cos(angle) * bDist;
                        bY = cy + Math.sin(angle) * bDist;
                    }

                    const getPixel = (px, py, channel) => {
                        px = Math.max(0, Math.min(width - 1, Math.round(px)));
                        py = Math.max(0, Math.min(height - 1, Math.round(py)));
                        return data[(py * width + px) * 4 + channel];
                    };

                    output[idx] = getPixel(rX, rY, 0);
                    output[idx + 1] = getPixel(gX, gY, 1);
                    output[idx + 2] = getPixel(bX, bY, 2);
                    output[idx + 3] = 255;
                }
            }

            App.drawToCanvas('channelAfter', new ImageData(output, width, height));
        }
    };

    // =====================================================
    // Quantization Demo
    // =====================================================
    const QuantizationDemo = {
        init() {
            this.bindControls();
            App.registerDemo('quant', () => this.update());
            this.update();
        },

        bindControls() {
            const algoSelect = document.getElementById('quantAlgorithm');
            const colorsSlider = document.getElementById('quantColors');
            const ditherCheck = document.getElementById('quantDither');

            if (algoSelect) algoSelect.addEventListener('change', () => this.update());
            if (colorsSlider) colorsSlider.addEventListener('input', () => this.update());
            if (ditherCheck) ditherCheck.addEventListener('change', () => this.update());
        },

        update() {
            const algorithm = document.getElementById('quantAlgorithm')?.value || 'uniform';
            const colors = parseInt(document.getElementById('quantColors')?.value || 8);
            const dither = document.getElementById('quantDither')?.checked || false;

            this.drawDiagram(colors);
            this.applyQuantization(algorithm, colors, dither);
        },

        drawDiagram(colors) {
            const ctx = App.getContext('quantDiagram');
            if (!ctx) return;

            const w = ctx.canvas.width;
            const h = ctx.canvas.height;

            ctx.fillStyle = '#0a0a0f';
            ctx.fillRect(0, 0, w, h);

            // Draw color palette
            const cols = Math.ceil(Math.sqrt(colors));
            const rows = Math.ceil(colors / cols);
            const cellW = (w - 40) / cols;
            const cellH = (h - 60) / rows;
            const startX = 20;
            const startY = 40;

            for (let i = 0; i < colors; i++) {
                const col = i % cols;
                const row = Math.floor(i / cols);
                const x = startX + col * cellW;
                const y = startY + row * cellH;

                // Generate color based on uniform distribution
                const hue = (i / colors) * 360;
                ctx.fillStyle = `hsl(${hue}, 70%, 50%)`;
                ctx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);
            }

            ctx.fillStyle = '#9090a0';
            ctx.font = '14px system-ui';
            ctx.textAlign = 'center';
            ctx.fillText(`${colors} Color Palette`, w / 2, 25);
        },

        applyQuantization(algorithm, levels, dither) {
            const source = App.getSourceImageData();
            const { width, height, data } = source;
            const output = new Uint8ClampedArray(data.length);
            const step = 256 / levels;

            // Simple uniform quantization
            const errors = dither ? new Float32Array(width * height * 3) : null;

            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    const idx = (y * width + x) * 4;
                    const errIdx = (y * width + x) * 3;

                    for (let c = 0; c < 3; c++) {
                        let value = data[idx + c];
                        if (dither && errors) {
                            value += errors[errIdx + c];
                        }

                        const quantized = Math.round(value / step) * step;
                        output[idx + c] = MathUtils.clamp(quantized, 0, 255);

                        if (dither && errors) {
                            const error = value - quantized;
                            if (x < width - 1) errors[errIdx + 3 + c] += error * 7 / 16;
                            if (y < height - 1) {
                                if (x > 0) errors[errIdx + width * 3 - 3 + c] += error * 3 / 16;
                                errors[errIdx + width * 3 + c] += error * 5 / 16;
                                if (x < width - 1) errors[errIdx + width * 3 + 3 + c] += error * 1 / 16;
                            }
                        }
                    }
                    output[idx + 3] = 255;
                }
            }

            App.drawToCanvas('quantAfter', new ImageData(output, width, height));
        }
    };

    // =====================================================
    // Logarithmic Demo
    // =====================================================
    const LogarithmicDemo = {
        init() {
            this.bindControls();
            App.registerDemo('log', () => this.update());
            this.update();
        },

        bindControls() {
            const transformSelect = document.getElementById('logTransform');
            const valueSlider = document.getElementById('logValue');

            if (transformSelect) transformSelect.addEventListener('change', () => this.update());
            if (valueSlider) valueSlider.addEventListener('input', () => this.update());
        },

        update() {
            const transform = document.getElementById('logTransform')?.value || 'gamma';
            const value = parseInt(document.getElementById('logValue')?.value || 0);

            this.drawDiagram(transform, value);
            this.applyTransform(transform, value);
            this.drawHistogram();
        },

        drawDiagram(transform, value) {
            const ctx = App.getContext('logDiagram');
            if (!ctx) return;

            const w = ctx.canvas.width;
            const h = ctx.canvas.height;
            const padding = 50;
            const graphW = w - padding * 2;
            const graphH = h - padding * 2;

            ctx.fillStyle = '#0a0a0f';
            ctx.fillRect(0, 0, w, h);

            // Draw grid
            ctx.strokeStyle = '#2a2a3a';
            ctx.lineWidth = 1;
            for (let i = 0; i <= 4; i++) {
                const x = padding + (i / 4) * graphW;
                const y = padding + (i / 4) * graphH;
                ctx.beginPath();
                ctx.moveTo(x, padding);
                ctx.lineTo(x, h - padding);
                ctx.moveTo(padding, y);
                ctx.lineTo(w - padding, y);
                ctx.stroke();
            }

            // Draw diagonal (identity)
            ctx.strokeStyle = '#606070';
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(padding, h - padding);
            ctx.lineTo(w - padding, padding);
            ctx.stroke();
            ctx.setLineDash([]);

            // Draw transfer curve
            ctx.strokeStyle = '#6366f1';
            ctx.lineWidth = 2;
            ctx.beginPath();

            for (let i = 0; i <= 255; i++) {
                const input = i / 255;
                let output;

                switch (transform) {
                    case 'log':
                        const c = 1 + value / 100;
                        output = Math.log(1 + input * c) / Math.log(1 + c);
                        break;
                    case 'gamma':
                        const gamma = Math.pow(2, -value / 100);
                        output = Math.pow(input, gamma);
                        break;
                    case 'exposure':
                        const ev = value / 50;
                        output = Math.min(1, input * Math.pow(2, ev));
                        break;
                    case 'srgb':
                        output = input <= 0.0031308
                            ? input * 12.92
                            : 1.055 * Math.pow(input, 1 / 2.4) - 0.055;
                        break;
                    default:
                        output = input;
                }

                const x = padding + (i / 255) * graphW;
                const y = h - padding - output * graphH;

                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();

            // Labels
            ctx.fillStyle = '#9090a0';
            ctx.font = '12px system-ui';
            ctx.textAlign = 'center';
            ctx.fillText('Input', w / 2, h - 10);
            ctx.save();
            ctx.translate(15, h / 2);
            ctx.rotate(-Math.PI / 2);
            ctx.fillText('Output', 0, 0);
            ctx.restore();
        },

        applyTransform(transform, value) {
            const source = App.getSourceImageData();
            const lut = new Uint8ClampedArray(256);

            for (let i = 0; i < 256; i++) {
                const input = i / 255;
                let output;

                switch (transform) {
                    case 'log':
                        const c = 1 + value / 100;
                        output = Math.log(1 + input * c) / Math.log(1 + c);
                        break;
                    case 'gamma':
                        const gamma = Math.pow(2, -value / 100);
                        output = Math.pow(input, gamma);
                        break;
                    case 'exposure':
                        const ev = value / 50;
                        output = Math.min(1, input * Math.pow(2, ev));
                        break;
                    case 'srgb':
                        output = input <= 0.0031308
                            ? input * 12.92
                            : 1.055 * Math.pow(input, 1 / 2.4) - 0.055;
                        break;
                    default:
                        output = input;
                }

                lut[i] = MathUtils.clamp(Math.round(output * 255), 0, 255);
            }

            const result = ImageUtils.applyLUT(source, lut);
            App.drawToCanvas('logAfter', result);
        },

        drawHistogram() {
            const ctx = App.getContext('logHistogram');
            if (!ctx) return;

            const w = ctx.canvas.width;
            const h = ctx.canvas.height;

            ctx.fillStyle = '#0a0a0f';
            ctx.fillRect(0, 0, w, h);

            // Get histogram from after canvas
            const afterCanvas = document.getElementById('logAfter');
            if (!afterCanvas) return;

            const afterCtx = afterCanvas.getContext('2d');
            const imageData = afterCtx.getImageData(0, 0, afterCanvas.width, afterCanvas.height);
            const hist = new Array(256).fill(0);

            for (let i = 0; i < imageData.data.length; i += 4) {
                const lum = Math.round(0.299 * imageData.data[i] + 0.587 * imageData.data[i + 1] + 0.114 * imageData.data[i + 2]);
                hist[lum]++;
            }

            const max = Math.max(...hist);
            const barWidth = w / 256;

            ctx.fillStyle = '#6366f1';
            for (let i = 0; i < 256; i++) {
                const barHeight = (hist[i] / max) * h;
                ctx.fillRect(i * barWidth, h - barHeight, barWidth, barHeight);
            }
        }
    };

    // =====================================================
    // Bezier Demo
    // =====================================================
    const BezierDemo = {
        controlPoints: [{ x: 0, y: 0 }, { x: 255, y: 255 }],
        selectedPoint: null,

        init() {
            this.bindControls();
            App.registerDemo('bezier', () => this.update());
            this.setupInteraction();
            this.update();
        },

        bindControls() {
            const channelSelect = document.getElementById('bezierChannel');
            const resetBtn = document.getElementById('bezierReset');

            if (channelSelect) channelSelect.addEventListener('change', () => this.update());
            if (resetBtn) resetBtn.addEventListener('click', () => this.resetCurve());
        },

        setupInteraction() {
            const canvas = document.getElementById('bezierDiagram');
            if (!canvas) return;

            canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
            canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
            canvas.addEventListener('mouseup', () => this.handleMouseUp());
            canvas.addEventListener('dblclick', (e) => this.handleDoubleClick(e));
        },

        handleMouseDown(e) {
            const canvas = e.target;
            const rect = canvas.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 255;
            const y = 255 - ((e.clientY - rect.top) / rect.height) * 255;

            // Check if clicking near existing point
            for (let i = 0; i < this.controlPoints.length; i++) {
                const p = this.controlPoints[i];
                if (Math.abs(p.x - x) < 10 && Math.abs(p.y - y) < 10) {
                    this.selectedPoint = i;
                    return;
                }
            }

            // Add new point
            this.controlPoints.push({ x: MathUtils.clamp(x, 0, 255), y: MathUtils.clamp(y, 0, 255) });
            this.controlPoints.sort((a, b) => a.x - b.x);
            this.selectedPoint = this.controlPoints.findIndex(p => Math.abs(p.x - x) < 10);
            this.update();
        },

        handleMouseMove(e) {
            if (this.selectedPoint === null) return;

            const canvas = e.target;
            const rect = canvas.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 255;
            const y = 255 - ((e.clientY - rect.top) / rect.height) * 255;

            // Don't move endpoints' x position
            if (this.selectedPoint === 0) {
                this.controlPoints[this.selectedPoint].y = MathUtils.clamp(y, 0, 255);
            } else if (this.selectedPoint === this.controlPoints.length - 1) {
                this.controlPoints[this.selectedPoint].y = MathUtils.clamp(y, 0, 255);
            } else {
                this.controlPoints[this.selectedPoint].x = MathUtils.clamp(x, 0, 255);
                this.controlPoints[this.selectedPoint].y = MathUtils.clamp(y, 0, 255);
            }

            this.update();
        },

        handleMouseUp() {
            this.selectedPoint = null;
        },

        handleDoubleClick(e) {
            const canvas = e.target;
            const rect = canvas.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 255;
            const y = 255 - ((e.clientY - rect.top) / rect.height) * 255;

            // Remove point if double-clicked (except endpoints)
            for (let i = 1; i < this.controlPoints.length - 1; i++) {
                const p = this.controlPoints[i];
                if (Math.abs(p.x - x) < 10 && Math.abs(p.y - y) < 10) {
                    this.controlPoints.splice(i, 1);
                    this.update();
                    return;
                }
            }
        },

        resetCurve() {
            this.controlPoints = [{ x: 0, y: 0 }, { x: 255, y: 255 }];
            this.update();
        },

        update() {
            this.drawDiagram();
            this.applyCurve();
        },

        drawDiagram() {
            const ctx = App.getContext('bezierDiagram');
            if (!ctx) return;

            const w = ctx.canvas.width;
            const h = ctx.canvas.height;
            const padding = 40;
            const graphW = w - padding * 2;
            const graphH = h - padding * 2;

            ctx.fillStyle = '#0a0a0f';
            ctx.fillRect(0, 0, w, h);

            // Draw grid
            ctx.strokeStyle = '#2a2a3a';
            ctx.lineWidth = 1;
            for (let i = 0; i <= 4; i++) {
                const x = padding + (i / 4) * graphW;
                const y = padding + (i / 4) * graphH;
                ctx.beginPath();
                ctx.moveTo(x, padding);
                ctx.lineTo(x, h - padding);
                ctx.moveTo(padding, y);
                ctx.lineTo(w - padding, y);
                ctx.stroke();
            }

            // Generate LUT and draw curve
            const lut = BezierUtils.generateSmoothLUT(this.controlPoints);

            ctx.strokeStyle = '#6366f1';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < 256; i++) {
                const x = padding + (i / 255) * graphW;
                const y = h - padding - (lut[i] / 255) * graphH;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();

            // Draw control points
            this.controlPoints.forEach((p, i) => {
                const x = padding + (p.x / 255) * graphW;
                const y = h - padding - (p.y / 255) * graphH;

                ctx.beginPath();
                ctx.arc(x, y, 6, 0, Math.PI * 2);
                ctx.fillStyle = i === this.selectedPoint ? '#ef4444' : '#e8e8f0';
                ctx.fill();
                ctx.strokeStyle = '#6366f1';
                ctx.lineWidth = 2;
                ctx.stroke();
            });

            // Instructions
            ctx.fillStyle = '#606070';
            ctx.font = '11px system-ui';
            ctx.textAlign = 'center';
            ctx.fillText('Click to add points, drag to move, double-click to remove', w / 2, h - 10);
        },

        applyCurve() {
            const channel = document.getElementById('bezierChannel')?.value || 'rgb';
            const source = App.getSourceImageData();
            const lut = BezierUtils.generateSmoothLUT(this.controlPoints);
            const identityLUT = new Uint8ClampedArray(256);
            for (let i = 0; i < 256; i++) identityLUT[i] = i;

            let result;
            if (channel === 'rgb') {
                result = ImageUtils.applyChannelLUTs(source, lut, lut, lut);
            } else if (channel === 'r') {
                result = ImageUtils.applyChannelLUTs(source, lut, identityLUT, identityLUT);
            } else if (channel === 'g') {
                result = ImageUtils.applyChannelLUTs(source, identityLUT, lut, identityLUT);
            } else if (channel === 'b') {
                result = ImageUtils.applyChannelLUTs(source, identityLUT, identityLUT, lut);
            }

            App.drawToCanvas('bezierAfter', result);
        }
    };

    // =====================================================
    // Keystone Demo
    // =====================================================
    const KeystoneDemo = {
        corners: null,
        selectedCorner: null,

        init() {
            this.resetCorners();
            this.bindControls();
            App.registerDemo('keystone', () => this.update());
            this.setupInteraction();
            this.update();
        },

        resetCorners() {
            const canvas = document.getElementById('keystoneDiagram');
            const w = canvas?.width || 500;
            const h = canvas?.height || 400;
            const margin = 50;

            this.corners = [
                { x: margin, y: margin },
                { x: w - margin, y: margin },
                { x: w - margin, y: h - margin },
                { x: margin, y: h - margin }
            ];
        },

        bindControls() {
            const typeSelect = document.getElementById('keystoneType');
            const resetBtn = document.getElementById('keystoneReset');

            if (typeSelect) typeSelect.addEventListener('change', () => this.update());
            if (resetBtn) resetBtn.addEventListener('click', () => {
                this.resetCorners();
                this.update();
            });
        },

        setupInteraction() {
            const canvas = document.getElementById('keystoneDiagram');
            if (!canvas) return;

            canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
            canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
            canvas.addEventListener('mouseup', () => this.selectedCorner = null);
            canvas.addEventListener('mouseleave', () => this.selectedCorner = null);
        },

        handleMouseDown(e) {
            const canvas = e.target;
            const rect = canvas.getBoundingClientRect();
            const x = (e.clientX - rect.left) * (canvas.width / rect.width);
            const y = (e.clientY - rect.top) * (canvas.height / rect.height);

            for (let i = 0; i < this.corners.length; i++) {
                const c = this.corners[i];
                if (Math.abs(c.x - x) < 15 && Math.abs(c.y - y) < 15) {
                    this.selectedCorner = i;
                    return;
                }
            }
        },

        handleMouseMove(e) {
            if (this.selectedCorner === null) return;

            const canvas = e.target;
            const rect = canvas.getBoundingClientRect();
            const x = (e.clientX - rect.left) * (canvas.width / rect.width);
            const y = (e.clientY - rect.top) * (canvas.height / rect.height);

            this.corners[this.selectedCorner].x = MathUtils.clamp(x, 10, canvas.width - 10);
            this.corners[this.selectedCorner].y = MathUtils.clamp(y, 10, canvas.height - 10);

            this.update();
        },

        update() {
            this.drawDiagram();
            this.applyTransform();
        },

        drawDiagram() {
            const ctx = App.getContext('keystoneDiagram');
            if (!ctx) return;

            const w = ctx.canvas.width;
            const h = ctx.canvas.height;

            ctx.fillStyle = '#0a0a0f';
            ctx.fillRect(0, 0, w, h);

            // Draw grid inside quadrilateral
            ctx.strokeStyle = '#2a2a3a';
            ctx.lineWidth = 1;

            const gridSize = 8;
            for (let i = 0; i <= gridSize; i++) {
                const t = i / gridSize;

                // Horizontal lines
                const left = this.lerp2D(this.corners[0], this.corners[3], t);
                const right = this.lerp2D(this.corners[1], this.corners[2], t);
                ctx.beginPath();
                ctx.moveTo(left.x, left.y);
                ctx.lineTo(right.x, right.y);
                ctx.stroke();

                // Vertical lines
                const top = this.lerp2D(this.corners[0], this.corners[1], t);
                const bottom = this.lerp2D(this.corners[3], this.corners[2], t);
                ctx.beginPath();
                ctx.moveTo(top.x, top.y);
                ctx.lineTo(bottom.x, bottom.y);
                ctx.stroke();
            }

            // Draw quadrilateral outline
            ctx.strokeStyle = '#6366f1';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(this.corners[0].x, this.corners[0].y);
            for (let i = 1; i < this.corners.length; i++) {
                ctx.lineTo(this.corners[i].x, this.corners[i].y);
            }
            ctx.closePath();
            ctx.stroke();

            // Draw corner handles
            this.corners.forEach((c, i) => {
                ctx.beginPath();
                ctx.arc(c.x, c.y, 8, 0, Math.PI * 2);
                ctx.fillStyle = i === this.selectedCorner ? '#ef4444' : '#e8e8f0';
                ctx.fill();
                ctx.strokeStyle = '#6366f1';
                ctx.lineWidth = 2;
                ctx.stroke();
            });
        },

        lerp2D(a, b, t) {
            return {
                x: a.x + (b.x - a.x) * t,
                y: a.y + (b.y - a.y) * t
            };
        },

        applyTransform() {
            const source = App.getSourceImageData();
            const { width, height } = source;

            // Source corners (normalized)
            const srcCorners = [
                [0, 0], [width, 0], [width, height], [0, height]
            ];

            // Destination corners from diagram (normalized to image size)
            const canvas = document.getElementById('keystoneDiagram');
            const scaleX = width / canvas.width;
            const scaleY = height / canvas.height;

            const dstCorners = this.corners.map(c => [c.x * scaleX, c.y * scaleY]);

            // Compute homography
            const H = MatrixUtils.computeHomography(dstCorners, srcCorners);
            const output = new ImageData(width, height);

            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    const [srcX, srcY] = MatrixUtils.transformPoint(H, x, y);

                    if (srcX >= 0 && srcX < width && srcY >= 0 && srcY < height) {
                        const color = ImageUtils.sampleBilinear(source, srcX, srcY);
                        const idx = (y * width + x) * 4;
                        output.data[idx] = color.r;
                        output.data[idx + 1] = color.g;
                        output.data[idx + 2] = color.b;
                        output.data[idx + 3] = 255;
                    }
                }
            }

            App.drawToCanvas('keystoneAfter', output);
        }
    };

    // =====================================================
    // Edge Detection Demo
    // =====================================================
    const EdgeDemo = {
        init() {
            this.bindControls();
            App.registerDemo('edge', () => this.update());
            this.update();
        },

        bindControls() {
            const algoSelect = document.getElementById('edgeAlgorithm');
            const threshSlider = document.getElementById('edgeThreshold');
            const dirCheck = document.getElementById('edgeDirection');

            if (algoSelect) algoSelect.addEventListener('change', () => this.update());
            if (threshSlider) threshSlider.addEventListener('input', () => this.update());
            if (dirCheck) dirCheck.addEventListener('change', () => this.update());
        },

        update() {
            const algorithm = document.getElementById('edgeAlgorithm')?.value || 'sobel';
            const threshold = parseInt(document.getElementById('edgeThreshold')?.value || 50);
            const showDirection = document.getElementById('edgeDirection')?.checked || false;

            this.applyEdgeDetection(algorithm, threshold, showDirection);
            this.drawDiagram(algorithm);
        },

        drawDiagram(algorithm) {
            const ctx = App.getContext('edgeDiagram');
            if (!ctx) return;

            const w = ctx.canvas.width;
            const h = ctx.canvas.height;

            ctx.fillStyle = '#0a0a0f';
            ctx.fillRect(0, 0, w, h);

            // Draw the kernels
            let kernelX, kernelY;
            switch (algorithm) {
                case 'sobel':
                    kernelX = ConvolutionUtils.kernels.sobelX;
                    kernelY = ConvolutionUtils.kernels.sobelY;
                    break;
                case 'prewitt':
                    kernelX = ConvolutionUtils.kernels.prewittX;
                    kernelY = ConvolutionUtils.kernels.prewittY;
                    break;
                case 'laplacian':
                    kernelX = ConvolutionUtils.kernels.laplacian;
                    kernelY = null;
                    break;
                default:
                    kernelX = ConvolutionUtils.kernels.sobelX;
                    kernelY = ConvolutionUtils.kernels.sobelY;
            }

            const drawKernel = (kernel, startX, startY, label) => {
                const cellSize = 40;
                const kSize = kernel.length;

                ctx.fillStyle = '#9090a0';
                ctx.font = '12px system-ui';
                ctx.textAlign = 'center';
                ctx.fillText(label, startX + (kSize * cellSize) / 2, startY - 10);

                for (let y = 0; y < kSize; y++) {
                    for (let x = 0; x < kSize; x++) {
                        const val = kernel[y][x];
                        const px = startX + x * cellSize;
                        const py = startY + y * cellSize;

                        if (val > 0) {
                            ctx.fillStyle = `rgba(99, 102, 241, ${Math.abs(val) / 2})`;
                        } else if (val < 0) {
                            ctx.fillStyle = `rgba(239, 68, 68, ${Math.abs(val) / 2})`;
                        } else {
                            ctx.fillStyle = '#1a1a25';
                        }
                        ctx.fillRect(px, py, cellSize - 2, cellSize - 2);

                        ctx.strokeStyle = '#2a2a3a';
                        ctx.strokeRect(px, py, cellSize - 2, cellSize - 2);

                        ctx.fillStyle = '#e8e8f0';
                        ctx.font = '12px monospace';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText(val.toString(), px + cellSize / 2 - 1, py + cellSize / 2 - 1);
                    }
                }
            };

            if (kernelY) {
                drawKernel(kernelX, w / 4 - 60, h / 2 - 60, 'Gx (horizontal)');
                drawKernel(kernelY, 3 * w / 4 - 60, h / 2 - 60, 'Gy (vertical)');
            } else {
                drawKernel(kernelX, w / 2 - 60, h / 2 - 60, algorithm);
            }
        },

        applyEdgeDetection(algorithm, threshold, showDirection) {
            const source = App.getSourceImageData();
            const gray = ImageUtils.toGrayscale(source);
            const { width, height } = source;

            let output;

            if (algorithm === 'laplacian') {
                const lap = ConvolutionUtils.convolveGray(gray, width, height, ConvolutionUtils.kernels.laplacian);
                output = new ImageData(width, height);
                for (let i = 0; i < width * height; i++) {
                    const val = Math.abs(lap[i]) > threshold ? 255 : 0;
                    output.data[i * 4] = val;
                    output.data[i * 4 + 1] = val;
                    output.data[i * 4 + 2] = val;
                    output.data[i * 4 + 3] = 255;
                }
            } else {
                const kernelX = algorithm === 'prewitt' ? ConvolutionUtils.kernels.prewittX : ConvolutionUtils.kernels.sobelX;
                const kernelY = algorithm === 'prewitt' ? ConvolutionUtils.kernels.prewittY : ConvolutionUtils.kernels.sobelY;

                const gx = ConvolutionUtils.convolveGray(gray, width, height, kernelX);
                const gy = ConvolutionUtils.convolveGray(gray, width, height, kernelY);

                output = new ImageData(width, height);
                for (let i = 0; i < width * height; i++) {
                    const mag = Math.sqrt(gx[i] * gx[i] + gy[i] * gy[i]);
                    const edge = mag > threshold ? 255 : 0;

                    if (showDirection && edge > 0) {
                        const angle = Math.atan2(gy[i], gx[i]);
                        const hue = ((angle + Math.PI) / (2 * Math.PI)) * 360;
                        const [r, g, b] = ColorUtils.hslToRgb(hue, 100, 50);
                        output.data[i * 4] = r;
                        output.data[i * 4 + 1] = g;
                        output.data[i * 4 + 2] = b;
                    } else {
                        output.data[i * 4] = edge;
                        output.data[i * 4 + 1] = edge;
                        output.data[i * 4 + 2] = edge;
                    }
                    output.data[i * 4 + 3] = 255;
                }
            }

            App.drawToCanvas('edgeAfter', output);
        }
    };

    // =====================================================
    // Pixel Sorting Demo
    // =====================================================
    const PixelSortDemo = {
        init() {
            this.bindControls();
            App.registerDemo('sort', () => this.update());
            this.update();
        },

        bindControls() {
            const dirSelect = document.getElementById('sortDirection');
            const bySelect = document.getElementById('sortBy');
            const threshSlider = document.getElementById('sortThreshold');

            if (dirSelect) dirSelect.addEventListener('change', () => this.update());
            if (bySelect) bySelect.addEventListener('change', () => this.update());
            if (threshSlider) threshSlider.addEventListener('input', () => this.update());
        },

        update() {
            const direction = document.getElementById('sortDirection')?.value || 'horizontal';
            const sortBy = document.getElementById('sortBy')?.value || 'brightness';
            const threshold = parseInt(document.getElementById('sortThreshold')?.value || 128);

            this.drawDiagram(direction, threshold);
            this.applyPixelSort(direction, sortBy, threshold);
        },

        drawDiagram(direction, threshold) {
            const ctx = App.getContext('sortDiagram');
            if (!ctx) return;

            const w = ctx.canvas.width;
            const h = ctx.canvas.height;

            // Draw source image with threshold overlay
            const source = App.getSourceImageDataScaled(w, h);
            ctx.putImageData(source, 0, 0);

            // Highlight sorted regions
            ctx.fillStyle = 'rgba(99, 102, 241, 0.3)';

            const step = direction === 'horizontal' ? h / 20 : w / 20;

            if (direction === 'horizontal') {
                for (let y = 0; y < h; y += step) {
                    let inRegion = false;
                    let startX = 0;

                    for (let x = 0; x < w; x++) {
                        const idx = (Math.floor(y) * w + x) * 4;
                        const brightness = 0.299 * source.data[idx] + 0.587 * source.data[idx + 1] + 0.114 * source.data[idx + 2];

                        if (brightness > threshold) {
                            if (!inRegion) {
                                startX = x;
                                inRegion = true;
                            }
                        } else {
                            if (inRegion) {
                                ctx.fillRect(startX, y, x - startX, step);
                                inRegion = false;
                            }
                        }
                    }
                    if (inRegion) {
                        ctx.fillRect(startX, y, w - startX, step);
                    }
                }
            }

            // Draw direction indicator
            ctx.strokeStyle = '#e8e8f0';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);

            if (direction === 'horizontal') {
                ctx.beginPath();
                ctx.moveTo(20, h / 2);
                ctx.lineTo(w - 20, h / 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(w - 30, h / 2 - 10);
                ctx.lineTo(w - 20, h / 2);
                ctx.lineTo(w - 30, h / 2 + 10);
                ctx.stroke();
            } else {
                ctx.beginPath();
                ctx.moveTo(w / 2, 20);
                ctx.lineTo(w / 2, h - 20);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(w / 2 - 10, h - 30);
                ctx.lineTo(w / 2, h - 20);
                ctx.lineTo(w / 2 + 10, h - 30);
                ctx.stroke();
            }

            ctx.setLineDash([]);
        },

        applyPixelSort(direction, sortBy, threshold) {
            const source = App.getSourceImageData();
            const { width, height, data } = source;
            const output = new Uint8ClampedArray(data);

            const getValue = (idx) => {
                const r = data[idx], g = data[idx + 1], b = data[idx + 2];
                switch (sortBy) {
                    case 'brightness': return 0.299 * r + 0.587 * g + 0.114 * b;
                    case 'hue': return ColorUtils.rgbToHsl(r, g, b)[0];
                    case 'saturation': return ColorUtils.rgbToHsl(r, g, b)[1];
                    case 'red': return r;
                    default: return r + g + b;
                }
            };

            const sortLine = (indices) => {
                const intervals = [];
                let start = -1;

                for (let i = 0; i < indices.length; i++) {
                    const val = getValue(indices[i]);
                    if (val > threshold) {
                        if (start === -1) start = i;
                    } else {
                        if (start !== -1) {
                            intervals.push([start, i]);
                            start = -1;
                        }
                    }
                }
                if (start !== -1) intervals.push([start, indices.length]);

                for (const [s, e] of intervals) {
                    const segment = indices.slice(s, e);
                    segment.sort((a, b) => getValue(a) - getValue(b));

                    for (let i = 0; i < segment.length; i++) {
                        const srcIdx = segment[i];
                        const dstIdx = indices[s + i];
                        output[dstIdx] = data[srcIdx];
                        output[dstIdx + 1] = data[srcIdx + 1];
                        output[dstIdx + 2] = data[srcIdx + 2];
                        output[dstIdx + 3] = 255;
                    }
                }
            };

            if (direction === 'horizontal') {
                for (let y = 0; y < height; y++) {
                    const row = [];
                    for (let x = 0; x < width; x++) {
                        row.push((y * width + x) * 4);
                    }
                    sortLine(row);
                }
            } else if (direction === 'vertical') {
                for (let x = 0; x < width; x++) {
                    const col = [];
                    for (let y = 0; y < height; y++) {
                        col.push((y * width + x) * 4);
                    }
                    sortLine(col);
                }
            } else if (direction === 'diagonal') {
                // Diagonal sorting (top-left to bottom-right)
                for (let d = 0; d < width + height - 1; d++) {
                    const diag = [];
                    for (let y = 0; y < height; y++) {
                        const x = d - y;
                        if (x >= 0 && x < width) {
                            diag.push((y * width + x) * 4);
                        }
                    }
                    sortLine(diag);
                }
            }

            App.drawToCanvas('sortAfter', new ImageData(output, width, height));
        }
    };

    // =====================================================
    // Initialize demos when DOM is ready
    // =====================================================
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initDemos);
    } else {
        initDemos();
    }

    // Expose demos globally for debugging
    window.Demos = {
        Kernel: KernelDemo,
        FFT: FFTDemo,
        Zigzag: ZigzagDemo,
        Displacement: DisplacementDemo,
        Channel: ChannelDemo,
        Quantization: QuantizationDemo,
        Logarithmic: LogarithmicDemo,
        Bezier: BezierDemo,
        Keystone: KeystoneDemo,
        Edge: EdgeDemo,
        PixelSort: PixelSortDemo
    };
})();
