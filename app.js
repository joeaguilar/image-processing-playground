/**
 * Image Processing Playground - Main Application
 * Handles global state, image management, and shared UI interactions
 */

(function() {
    'use strict';

    // =====================================================
    // Application State
    // =====================================================
    const App = {
        // Source image data (shared across all demos)
        sourceImage: null,
        sourceCanvas: null,

        // Default canvas size for demos
        canvasSize: 300,
        diagramSize: { width: 500, height: 400 },

        // Demo sections configuration
        sections: [
            { id: 'kernel-convolution', prefix: 'kernel' },
            { id: 'fft', prefix: 'fft' },
            { id: 'zigzag', prefix: 'zigzag' },
            { id: 'displacement', prefix: 'displacement' },
            { id: 'channel-shift', prefix: 'channel' },
            { id: 'quantization', prefix: 'quant' },
            { id: 'logarithmic', prefix: 'log' },
            { id: 'bezier', prefix: 'bezier' },
            { id: 'keystone', prefix: 'keystone' },
            { id: 'edge-detection', prefix: 'edge' },
            { id: 'pixel-sorting', prefix: 'sort' }
        ],

        // Registered demo update callbacks
        demoCallbacks: {},

        // Initialize the application
        init() {
            console.log('App.init() starting...');
            try {
                this.createSourceCanvas();
                this.loadDefaultImage();
                this.setupGlobalControls();
                this.setupComparisonSliders();
                this.setupNavigation();

                // Initialize demos after a short delay to ensure DOM is ready
                requestAnimationFrame(() => {
                    this.initializeAllCanvases();
                    this.notifyDemos();
                    console.log('App.init() complete');
                });
            } catch (e) {
                console.error('Error in App.init():', e);
            }
        },

        // Create offscreen canvas for source image
        createSourceCanvas() {
            this.sourceCanvas = document.createElement('canvas');
            this.sourceCanvas.width = this.canvasSize;
            this.sourceCanvas.height = this.canvasSize;
        },

        // Load default generated image
        loadDefaultImage() {
            const ctx = this.sourceCanvas.getContext('2d');
            this.sourceImage = DefaultImageGenerator.generateTestPattern(
                this.canvasSize,
                this.canvasSize,
                42
            );
            ctx.putImageData(this.sourceImage, 0, 0);
            document.getElementById('imageName').textContent = 'No image selected (using generated patterns)';
        },

        // Get current source ImageData
        getSourceImageData() {
            if (!this.sourceImage) {
                this.loadDefaultImage();
            }
            return ImageUtils.clone(this.sourceImage);
        },

        // Get source image scaled to specific size
        getSourceImageDataScaled(width, height) {
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = width;
            tempCanvas.height = height;
            const ctx = tempCanvas.getContext('2d');
            ctx.drawImage(this.sourceCanvas, 0, 0, width, height);
            return ctx.getImageData(0, 0, width, height);
        },

        // =====================================================
        // Global Controls
        // =====================================================
        setupGlobalControls() {
            const fileInput = document.getElementById('globalImage');
            const resetBtn = document.getElementById('resetImage');

            fileInput.addEventListener('change', (e) => this.handleImageUpload(e));
            resetBtn.addEventListener('click', () => this.resetToDefault());
        },

        handleImageUpload(event) {
            const file = event.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    // Scale image to fit canvas while maintaining aspect ratio
                    const scale = Math.min(
                        this.canvasSize / img.width,
                        this.canvasSize / img.height
                    );
                    const w = img.width * scale;
                    const h = img.height * scale;
                    const x = (this.canvasSize - w) / 2;
                    const y = (this.canvasSize - h) / 2;

                    const ctx = this.sourceCanvas.getContext('2d');
                    ctx.fillStyle = '#0a0a0f';
                    ctx.fillRect(0, 0, this.canvasSize, this.canvasSize);
                    ctx.drawImage(img, x, y, w, h);

                    this.sourceImage = ctx.getImageData(0, 0, this.canvasSize, this.canvasSize);
                    document.getElementById('imageName').textContent = file.name;

                    this.initializeAllCanvases();
                    this.notifyDemos();
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        },

        resetToDefault() {
            this.loadDefaultImage();
            document.getElementById('globalImage').value = '';
            this.initializeAllCanvases();
            this.notifyDemos();
        },

        // =====================================================
        // Canvas Initialization
        // =====================================================
        initializeAllCanvases() {
            this.sections.forEach(section => {
                this.initializeSectionCanvases(section.prefix);
            });
        },

        initializeSectionCanvases(prefix) {
            // Initialize before canvas with source image
            const beforeCanvas = document.getElementById(`${prefix}Before`);
            if (beforeCanvas) {
                const ctx = beforeCanvas.getContext('2d');
                ctx.drawImage(this.sourceCanvas, 0, 0, beforeCanvas.width, beforeCanvas.height);
            }

            // Initialize after canvas with source image (will be updated by demos)
            const afterCanvas = document.getElementById(`${prefix}After`);
            if (afterCanvas) {
                const ctx = afterCanvas.getContext('2d');
                ctx.drawImage(this.sourceCanvas, 0, 0, afterCanvas.width, afterCanvas.height);
            }

            // Initialize diagram canvas with placeholder
            const diagramCanvas = document.getElementById(`${prefix}Diagram`);
            if (diagramCanvas) {
                const ctx = diagramCanvas.getContext('2d');
                ctx.fillStyle = '#0a0a0f';
                ctx.fillRect(0, 0, diagramCanvas.width, diagramCanvas.height);

                // Draw placeholder text
                ctx.fillStyle = '#606070';
                ctx.font = '14px system-ui';
                ctx.textAlign = 'center';
                ctx.fillText('Interactive diagram', diagramCanvas.width / 2, diagramCanvas.height / 2);
            }
        },

        // =====================================================
        // Comparison Sliders
        // =====================================================
        setupComparisonSliders() {
            this.sections.forEach(section => {
                const container = document.getElementById(`${section.prefix}Comparison`);
                if (container) {
                    this.initComparisonSlider(container);
                }
            });
        },

        initComparisonSlider(container) {
            const handle = container.querySelector('.slider-handle');
            const beforeCanvas = container.querySelector('canvas:first-of-type');

            if (!handle || !beforeCanvas) return;

            let isDragging = false;

            const updateSlider = (clientX) => {
                const rect = container.getBoundingClientRect();
                let x = clientX - rect.left;
                x = Math.max(0, Math.min(rect.width, x));
                const percent = (x / rect.width) * 100;

                handle.style.left = `${percent}%`;
                beforeCanvas.style.clipPath = `polygon(0 0, ${percent}% 0, ${percent}% 100%, 0 100%)`;
            };

            // Mouse events
            container.addEventListener('mousedown', (e) => {
                isDragging = true;
                updateSlider(e.clientX);
                e.preventDefault();
            });

            document.addEventListener('mousemove', (e) => {
                if (isDragging) {
                    updateSlider(e.clientX);
                }
            });

            document.addEventListener('mouseup', () => {
                isDragging = false;
            });

            // Touch events
            container.addEventListener('touchstart', (e) => {
                isDragging = true;
                updateSlider(e.touches[0].clientX);
                e.preventDefault();
            }, { passive: false });

            container.addEventListener('touchmove', (e) => {
                if (isDragging) {
                    updateSlider(e.touches[0].clientX);
                }
            }, { passive: true });

            container.addEventListener('touchend', () => {
                isDragging = false;
            });
        },

        // =====================================================
        // Navigation
        // =====================================================
        setupNavigation() {
            const navLinks = document.querySelectorAll('.nav-link');
            const sections = this.sections.map(s => document.getElementById(s.id)).filter(Boolean);

            // Smooth scroll on click
            navLinks.forEach(link => {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    const targetId = link.getAttribute('href').slice(1);
                    const target = document.getElementById(targetId);
                    if (target) {
                        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                });
            });

            // Highlight active section on scroll
            const observerOptions = {
                root: null,
                rootMargin: '-20% 0px -70% 0px',
                threshold: 0
            };

            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const id = entry.target.id;
                        navLinks.forEach(link => {
                            link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
                        });
                    }
                });
            }, observerOptions);

            sections.forEach(section => {
                if (section) observer.observe(section);
            });
        },

        // =====================================================
        // Demo Registration & Notification
        // =====================================================

        // Register a demo's update callback
        registerDemo(prefix, callback) {
            this.demoCallbacks[prefix] = callback;
        },

        // Notify all registered demos that source image changed
        notifyDemos() {
            Object.values(this.demoCallbacks).forEach(callback => {
                try {
                    callback();
                } catch (e) {
                    console.error('Demo callback error:', e);
                }
            });
        },

        // =====================================================
        // Utility Methods for Demos
        // =====================================================

        // Draw ImageData to a canvas by ID
        drawToCanvas(canvasId, imageData) {
            const canvas = document.getElementById(canvasId);
            if (!canvas) return;

            const ctx = canvas.getContext('2d');

            // If imageData size doesn't match canvas, scale it
            if (imageData.width !== canvas.width || imageData.height !== canvas.height) {
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = imageData.width;
                tempCanvas.height = imageData.height;
                tempCanvas.getContext('2d').putImageData(imageData, 0, 0);
                ctx.drawImage(tempCanvas, 0, 0, canvas.width, canvas.height);
            } else {
                ctx.putImageData(imageData, 0, 0);
            }
        },

        // Get canvas context by ID
        getContext(canvasId) {
            const canvas = document.getElementById(canvasId);
            return canvas ? canvas.getContext('2d') : null;
        },

        // Clear a canvas
        clearCanvas(canvasId, color = '#0a0a0f') {
            const canvas = document.getElementById(canvasId);
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
    };

    // =====================================================
    // Expose App globally and initialize on DOM ready
    // =====================================================
    window.App = App;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => App.init());
    } else {
        App.init();
    }
})();
