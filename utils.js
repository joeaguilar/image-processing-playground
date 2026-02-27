/**
 * Image Processing Playground - Core Utilities
 * Reusable functions for image processing, math, and canvas operations
 */

// =====================================================
// Seeded Random Number Generator (for reproducible noise)
// =====================================================
class SeededRandom {
    constructor(seed = 12345) {
        this.seed = seed;
        this.m = 2147483647;
        this.a = 16807;
        this.state = seed;
    }

    next() {
        this.state = (this.state * this.a) % this.m;
        return this.state / this.m;
    }

    reset() {
        this.state = this.seed;
    }

    // Generate random in range
    range(min, max) {
        return min + this.next() * (max - min);
    }

    // Gaussian distribution using Box-Muller transform
    gaussian(mean = 0, std = 1) {
        const u1 = this.next();
        const u2 = this.next();
        const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        return mean + z * std;
    }
}

// Global seeded random instance
const seededRandom = new SeededRandom(42);

// =====================================================
// Perlin Noise Generator
// =====================================================
class PerlinNoise {
    constructor(seed = 42) {
        this.rng = new SeededRandom(seed);
        this.permutation = this.generatePermutation();
    }

    generatePermutation() {
        const p = Array.from({ length: 256 }, (_, i) => i);
        // Fisher-Yates shuffle with seeded random
        for (let i = 255; i > 0; i--) {
            const j = Math.floor(this.rng.next() * (i + 1));
            [p[i], p[j]] = [p[j], p[i]];
        }
        return [...p, ...p]; // Duplicate for overflow
    }

    fade(t) {
        return t * t * t * (t * (t * 6 - 15) + 10);
    }

    lerp(a, b, t) {
        return a + t * (b - a);
    }

    grad(hash, x, y) {
        const h = hash & 7;
        const u = h < 4 ? x : y;
        const v = h < 4 ? y : x;
        return ((h & 1) ? -u : u) + ((h & 2) ? -2 * v : 2 * v);
    }

    noise2D(x, y) {
        const p = this.permutation;
        const xi = Math.floor(x) & 255;
        const yi = Math.floor(y) & 255;
        const xf = x - Math.floor(x);
        const yf = y - Math.floor(y);

        const u = this.fade(xf);
        const v = this.fade(yf);

        const aa = p[p[xi] + yi];
        const ab = p[p[xi] + yi + 1];
        const ba = p[p[xi + 1] + yi];
        const bb = p[p[xi + 1] + yi + 1];

        const x1 = this.lerp(this.grad(aa, xf, yf), this.grad(ba, xf - 1, yf), u);
        const x2 = this.lerp(this.grad(ab, xf, yf - 1), this.grad(bb, xf - 1, yf - 1), u);

        return (this.lerp(x1, x2, v) + 1) / 2; // Normalize to 0-1
    }

    // Fractal Brownian Motion for more natural noise
    fbm(x, y, octaves = 4, lacunarity = 2, persistence = 0.5) {
        let value = 0;
        let amplitude = 1;
        let frequency = 1;
        let maxValue = 0;

        for (let i = 0; i < octaves; i++) {
            value += amplitude * this.noise2D(x * frequency, y * frequency);
            maxValue += amplitude;
            amplitude *= persistence;
            frequency *= lacunarity;
        }

        return value / maxValue;
    }
}

// =====================================================
// Image Data Utilities
// =====================================================
const ImageUtils = {
    // Create empty ImageData
    createImageData(width, height) {
        return new ImageData(width, height);
    },

    // Clone ImageData
    clone(imageData) {
        const cloned = new ImageData(imageData.width, imageData.height);
        cloned.data.set(imageData.data);
        return cloned;
    },

    // Get pixel at (x, y) with bounds checking
    getPixel(imageData, x, y) {
        const { width, height, data } = imageData;
        x = Math.max(0, Math.min(width - 1, Math.round(x)));
        y = Math.max(0, Math.min(height - 1, Math.round(y)));
        const idx = (y * width + x) * 4;
        return {
            r: data[idx],
            g: data[idx + 1],
            b: data[idx + 2],
            a: data[idx + 3]
        };
    },

    // Set pixel at (x, y)
    setPixel(imageData, x, y, r, g, b, a = 255) {
        const { width, height, data } = imageData;
        if (x < 0 || x >= width || y < 0 || y >= height) return;
        const idx = (y * width + x) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = a;
    },

    // Bilinear interpolation sampling
    sampleBilinear(imageData, x, y) {
        const { width, height, data } = imageData;
        const x0 = Math.floor(x);
        const y0 = Math.floor(y);
        const x1 = Math.min(x0 + 1, width - 1);
        const y1 = Math.min(y0 + 1, height - 1);
        const fx = x - x0;
        const fy = y - y0;

        const sample = (px, py) => {
            px = Math.max(0, Math.min(width - 1, px));
            py = Math.max(0, Math.min(height - 1, py));
            const i = (py * width + px) * 4;
            return { r: data[i], g: data[i + 1], b: data[i + 2], a: data[i + 3] };
        };

        const lerp = (a, b, t) => a + (b - a) * t;
        const c00 = sample(x0, y0);
        const c10 = sample(x1, y0);
        const c01 = sample(x0, y1);
        const c11 = sample(x1, y1);

        return {
            r: lerp(lerp(c00.r, c10.r, fx), lerp(c01.r, c11.r, fx), fy),
            g: lerp(lerp(c00.g, c10.g, fx), lerp(c01.g, c11.g, fx), fy),
            b: lerp(lerp(c00.b, c10.b, fx), lerp(c01.b, c11.b, fx), fy),
            a: lerp(lerp(c00.a, c10.a, fx), lerp(c01.a, c11.a, fx), fy)
        };
    },

    // Convert to grayscale
    toGrayscale(imageData) {
        const { width, height, data } = imageData;
        const gray = new Float32Array(width * height);
        for (let i = 0; i < width * height; i++) {
            const idx = i * 4;
            gray[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        }
        return gray;
    },

    // Create grayscale ImageData
    grayscaleToImageData(gray, width, height) {
        const output = new ImageData(width, height);
        for (let i = 0; i < width * height; i++) {
            const v = Math.max(0, Math.min(255, Math.round(gray[i])));
            const idx = i * 4;
            output.data[idx] = v;
            output.data[idx + 1] = v;
            output.data[idx + 2] = v;
            output.data[idx + 3] = 255;
        }
        return output;
    },

    // Apply lookup table (LUT)
    applyLUT(imageData, lut) {
        const output = this.clone(imageData);
        const data = output.data;
        for (let i = 0; i < data.length; i += 4) {
            data[i] = lut[data[i]];
            data[i + 1] = lut[data[i + 1]];
            data[i + 2] = lut[data[i + 2]];
        }
        return output;
    },

    // Apply separate LUTs per channel
    applyChannelLUTs(imageData, rLUT, gLUT, bLUT) {
        const output = this.clone(imageData);
        const data = output.data;
        for (let i = 0; i < data.length; i += 4) {
            data[i] = rLUT[data[i]];
            data[i + 1] = gLUT[data[i + 1]];
            data[i + 2] = bLUT[data[i + 2]];
        }
        return output;
    }
};

// =====================================================
// Color Conversion Utilities
// =====================================================
const ColorUtils = {
    // RGB to HSL
    rgbToHsl(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;

        if (max === min) {
            h = s = 0;
        } else {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
                case g: h = ((b - r) / d + 2) / 6; break;
                case b: h = ((r - g) / d + 4) / 6; break;
            }
        }
        return [h * 360, s * 100, l * 100];
    },

    // HSL to RGB
    hslToRgb(h, s, l) {
        h /= 360; s /= 100; l /= 100;
        let r, g, b;

        if (s === 0) {
            r = g = b = l;
        } else {
            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1/6) return p + (q - p) * 6 * t;
                if (t < 1/2) return q;
                if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
                return p;
            };

            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            r = hue2rgb(p, q, h + 1/3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1/3);
        }
        return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
    },

    // RGB to HSV
    rgbToHsv(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const d = max - min;
        let h, s = max === 0 ? 0 : d / max, v = max;

        if (max === min) {
            h = 0;
        } else {
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        return [h * 360, s * 100, v * 100];
    },

    // Get brightness (luminance)
    brightness(r, g, b) {
        return 0.299 * r + 0.587 * g + 0.114 * b;
    },

    // sRGB to Linear
    srgbToLinear(c) {
        c /= 255;
        return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    },

    // Linear to sRGB
    linearToSrgb(c) {
        const v = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1/2.4) - 0.055;
        return Math.round(v * 255);
    }
};

// =====================================================
// Canvas Utilities
// =====================================================
const CanvasUtils = {
    // Get 2D context with proper settings
    getContext(canvas) {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.imageSmoothingEnabled = false;
        return ctx;
    },

    // Clear canvas
    clear(ctx, color = '#0a0a0f') {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    },

    // Draw ImageData to canvas
    putImageData(ctx, imageData, x = 0, y = 0) {
        ctx.putImageData(imageData, x, y);
    },

    // Get ImageData from canvas
    getImageData(ctx, x = 0, y = 0, width, height) {
        width = width || ctx.canvas.width;
        height = height || ctx.canvas.height;
        return ctx.getImageData(x, y, width, height);
    },

    // Draw image scaled to canvas
    drawImageScaled(ctx, img) {
        const canvas = ctx.canvas;
        const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        const x = (canvas.width - w) / 2;
        const y = (canvas.height - h) / 2;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, x, y, w, h);
    },

    // Create offscreen canvas
    createOffscreen(width, height) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        return canvas;
    }
};

// =====================================================
// Math Utilities
// =====================================================
const MathUtils = {
    // Clamp value to range
    clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    },

    // Linear interpolation
    lerp(a, b, t) {
        return a + (b - a) * t;
    },

    // Smooth step interpolation
    smoothstep(edge0, edge1, x) {
        const t = this.clamp((x - edge0) / (edge1 - edge0), 0, 1);
        return t * t * (3 - 2 * t);
    },

    // Map value from one range to another
    map(value, inMin, inMax, outMin, outMax) {
        return outMin + (value - inMin) * (outMax - outMin) / (inMax - inMin);
    },

    // Distance between two points
    distance(x1, y1, x2, y2) {
        return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
    },

    // Angle between two points
    angle(x1, y1, x2, y2) {
        return Math.atan2(y2 - y1, x2 - x1);
    },

    // Degrees to radians
    degToRad(deg) {
        return deg * Math.PI / 180;
    },

    // Radians to degrees
    radToDeg(rad) {
        return rad * 180 / Math.PI;
    },

    // Next power of 2
    nextPow2(n) {
        return Math.pow(2, Math.ceil(Math.log2(n)));
    },

    // Check if power of 2
    isPow2(n) {
        return n && (n & (n - 1)) === 0;
    }
};

// =====================================================
// Convolution Utilities
// =====================================================
const ConvolutionUtils = {
    // Common kernels
    kernels: {
        blur: [
            [1/9, 1/9, 1/9],
            [1/9, 1/9, 1/9],
            [1/9, 1/9, 1/9]
        ],
        gaussian: [
            [1/16, 2/16, 1/16],
            [2/16, 4/16, 2/16],
            [1/16, 2/16, 1/16]
        ],
        sharpen: [
            [0, -1, 0],
            [-1, 5, -1],
            [0, -1, 0]
        ],
        emboss: [
            [-2, -1, 0],
            [-1, 1, 1],
            [0, 1, 2]
        ],
        edge: [
            [-1, -1, -1],
            [-1, 8, -1],
            [-1, -1, -1]
        ],
        sobelX: [
            [-1, 0, 1],
            [-2, 0, 2],
            [-1, 0, 1]
        ],
        sobelY: [
            [-1, -2, -1],
            [0, 0, 0],
            [1, 2, 1]
        ],
        prewittX: [
            [-1, 0, 1],
            [-1, 0, 1],
            [-1, 0, 1]
        ],
        prewittY: [
            [-1, -1, -1],
            [0, 0, 0],
            [1, 1, 1]
        ],
        laplacian: [
            [0, 1, 0],
            [1, -4, 1],
            [0, 1, 0]
        ]
    },

    // Apply convolution
    convolve(imageData, kernel) {
        const { width, height, data } = imageData;
        const output = new Uint8ClampedArray(data.length);
        const kSize = kernel.length;
        const kHalf = Math.floor(kSize / 2);

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                let r = 0, g = 0, b = 0;

                for (let ky = 0; ky < kSize; ky++) {
                    for (let kx = 0; kx < kSize; kx++) {
                        const px = Math.min(width - 1, Math.max(0, x + kx - kHalf));
                        const py = Math.min(height - 1, Math.max(0, y + ky - kHalf));
                        const idx = (py * width + px) * 4;
                        const weight = kernel[ky][kx];

                        r += data[idx] * weight;
                        g += data[idx + 1] * weight;
                        b += data[idx + 2] * weight;
                    }
                }

                const outIdx = (y * width + x) * 4;
                output[outIdx] = Math.max(0, Math.min(255, r));
                output[outIdx + 1] = Math.max(0, Math.min(255, g));
                output[outIdx + 2] = Math.max(0, Math.min(255, b));
                output[outIdx + 3] = data[outIdx + 3];
            }
        }
        return new ImageData(output, width, height);
    },

    // Convolve grayscale array
    convolveGray(gray, width, height, kernel) {
        const output = new Float32Array(width * height);
        const kSize = kernel.length;
        const kHalf = Math.floor(kSize / 2);

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                let sum = 0;
                for (let ky = 0; ky < kSize; ky++) {
                    for (let kx = 0; kx < kSize; kx++) {
                        const px = Math.min(width - 1, Math.max(0, x + kx - kHalf));
                        const py = Math.min(height - 1, Math.max(0, y + ky - kHalf));
                        sum += gray[py * width + px] * kernel[ky][kx];
                    }
                }
                output[y * width + x] = sum;
            }
        }
        return output;
    }
};

// =====================================================
// FFT Utilities
// =====================================================
const FFTUtils = {
    // 1D FFT (Cooley-Tukey radix-2)
    fft1D(real, imag, inverse = false) {
        const n = real.length;
        if (n <= 1) return;

        // Validate n is a power of 2
        if ((n & (n - 1)) !== 0) {
            console.error('FFT size must be a power of 2, got:', n);
            return;
        }

        // Bit-reversal permutation
        for (let i = 0, j = 0; i < n; i++) {
            if (i < j) {
                [real[i], real[j]] = [real[j], real[i]];
                [imag[i], imag[j]] = [imag[j], imag[i]];
            }
            let k = n >> 1;
            while (k >= 1 && j >= k) { j -= k; k >>= 1; }
            j += k;
        }

        // Butterfly operations
        const sign = inverse ? 1 : -1;
        for (let size = 2; size <= n; size *= 2) {
            const angle = sign * 2 * Math.PI / size;
            const wReal = Math.cos(angle);
            const wImag = Math.sin(angle);

            for (let start = 0; start < n; start += size) {
                let uReal = 1, uImag = 0;
                for (let j = 0; j < size / 2; j++) {
                    const evenIdx = start + j;
                    const oddIdx = start + j + size / 2;

                    const tReal = uReal * real[oddIdx] - uImag * imag[oddIdx];
                    const tImag = uReal * imag[oddIdx] + uImag * real[oddIdx];

                    real[oddIdx] = real[evenIdx] - tReal;
                    imag[oddIdx] = imag[evenIdx] - tImag;
                    real[evenIdx] += tReal;
                    imag[evenIdx] += tImag;

                    const newUReal = uReal * wReal - uImag * wImag;
                    uImag = uReal * wImag + uImag * wReal;
                    uReal = newUReal;
                }
            }
        }

        if (inverse) {
            for (let i = 0; i < n; i++) {
                real[i] /= n;
                imag[i] /= n;
            }
        }
    },

    // 2D FFT
    fft2D(real, imag, width, height, inverse = false) {
        // Transform rows
        for (let y = 0; y < height; y++) {
            const rowReal = new Float64Array(width);
            const rowImag = new Float64Array(width);
            for (let x = 0; x < width; x++) {
                const idx = y * width + x;
                rowReal[x] = real[idx];
                rowImag[x] = imag[idx];
            }
            this.fft1D(rowReal, rowImag, inverse);
            for (let x = 0; x < width; x++) {
                const idx = y * width + x;
                real[idx] = rowReal[x];
                imag[idx] = rowImag[x];
            }
        }

        // Transform columns
        for (let x = 0; x < width; x++) {
            const colReal = new Float64Array(height);
            const colImag = new Float64Array(height);
            for (let y = 0; y < height; y++) {
                const idx = y * width + x;
                colReal[y] = real[idx];
                colImag[y] = imag[idx];
            }
            this.fft1D(colReal, colImag, inverse);
            for (let y = 0; y < height; y++) {
                const idx = y * width + x;
                real[idx] = colReal[y];
                imag[idx] = colImag[y];
            }
        }
    },

    // Shift zero frequency to center
    fftShift(data, width, height) {
        const shifted = new Float64Array(data.length);
        const hw = width / 2;
        const hh = height / 2;
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const srcIdx = y * width + x;
                const dstX = (x + hw) % width;
                const dstY = (y + hh) % height;
                shifted[dstY * width + dstX] = data[srcIdx];
            }
        }
        return shifted;
    },

    // Compute magnitude spectrum
    magnitude(real, imag, logScale = true) {
        const mag = new Float64Array(real.length);
        let max = 0;
        for (let i = 0; i < real.length; i++) {
            mag[i] = Math.sqrt(real[i] * real[i] + imag[i] * imag[i]);
            if (logScale) mag[i] = Math.log(1 + mag[i]);
            if (mag[i] > max) max = mag[i];
        }
        // Normalize to 0-255
        for (let i = 0; i < mag.length; i++) {
            mag[i] = (mag[i] / max) * 255;
        }
        return mag;
    },

    // Compute phase spectrum
    phase(real, imag) {
        const ph = new Float64Array(real.length);
        for (let i = 0; i < real.length; i++) {
            ph[i] = ((Math.atan2(imag[i], real[i]) + Math.PI) / (2 * Math.PI)) * 255;
        }
        return ph;
    }
};

// =====================================================
// Matrix Utilities (for geometric transforms)
// =====================================================
const MatrixUtils = {
    // Multiply 3x3 matrices
    multiply(A, B) {
        const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) {
                for (let k = 0; k < 3; k++) {
                    C[i][j] += A[i][k] * B[k][j];
                }
            }
        }
        return C;
    },

    // Invert 3x3 matrix
    invert(M) {
        const det = M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) -
                    M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) +
                    M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);

        if (Math.abs(det) < 1e-10) return null;

        const invDet = 1 / det;
        return [
            [
                (M[1][1] * M[2][2] - M[1][2] * M[2][1]) * invDet,
                (M[0][2] * M[2][1] - M[0][1] * M[2][2]) * invDet,
                (M[0][1] * M[1][2] - M[0][2] * M[1][1]) * invDet
            ],
            [
                (M[1][2] * M[2][0] - M[1][0] * M[2][2]) * invDet,
                (M[0][0] * M[2][2] - M[0][2] * M[2][0]) * invDet,
                (M[0][2] * M[1][0] - M[0][0] * M[1][2]) * invDet
            ],
            [
                (M[1][0] * M[2][1] - M[1][1] * M[2][0]) * invDet,
                (M[0][1] * M[2][0] - M[0][0] * M[2][1]) * invDet,
                (M[0][0] * M[1][1] - M[0][1] * M[1][0]) * invDet
            ]
        ];
    },

    // Transform point with 3x3 homography
    transformPoint(H, x, y) {
        const w = H[2][0] * x + H[2][1] * y + H[2][2];
        return [
            (H[0][0] * x + H[0][1] * y + H[0][2]) / w,
            (H[1][0] * x + H[1][1] * y + H[1][2]) / w
        ];
    },

    // Compute homography from 4 point correspondences
    computeHomography(src, dst) {
        // Build system of equations
        const A = [];
        for (let i = 0; i < 4; i++) {
            const [x, y] = src[i];
            const [u, v] = dst[i];
            A.push([-x, -y, -1, 0, 0, 0, x * u, y * u, u]);
            A.push([0, 0, 0, -x, -y, -1, x * v, y * v, v]);
        }

        // Solve using simple least squares (simplified SVD)
        const h = this.solveHomography(A);
        return [
            [h[0], h[1], h[2]],
            [h[3], h[4], h[5]],
            [h[6], h[7], 1]
        ];
    },

    // Simplified solver for homography (using Gaussian elimination)
    solveHomography(A) {
        // Add constraint h[8] = 1, reduce to 8x8 system
        const n = 8;
        const b = new Array(n).fill(0);
        const M = A.map((row, i) => {
            b[i] = -row[8];
            return row.slice(0, 8);
        });

        // Gaussian elimination with partial pivoting
        for (let col = 0; col < n; col++) {
            // Find pivot
            let maxRow = col;
            for (let row = col + 1; row < n; row++) {
                if (Math.abs(M[row][col]) > Math.abs(M[maxRow][col])) {
                    maxRow = row;
                }
            }
            [M[col], M[maxRow]] = [M[maxRow], M[col]];
            [b[col], b[maxRow]] = [b[maxRow], b[col]];

            // Eliminate column
            for (let row = col + 1; row < n; row++) {
                const factor = M[row][col] / M[col][col];
                for (let j = col; j < n; j++) {
                    M[row][j] -= factor * M[col][j];
                }
                b[row] -= factor * b[col];
            }
        }

        // Back substitution
        const h = new Array(n);
        for (let i = n - 1; i >= 0; i--) {
            h[i] = b[i];
            for (let j = i + 1; j < n; j++) {
                h[i] -= M[i][j] * h[j];
            }
            h[i] /= M[i][i];
        }

        return [...h, 1];
    },

    // Create rotation matrix
    rotation(angle) {
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        return [[c, -s, 0], [s, c, 0], [0, 0, 1]];
    },

    // Create scale matrix
    scale(sx, sy) {
        return [[sx, 0, 0], [0, sy, 0], [0, 0, 1]];
    },

    // Create translation matrix
    translation(tx, ty) {
        return [[1, 0, tx], [0, 1, ty], [0, 0, 1]];
    },

    // Create shear matrix
    shear(shx, shy) {
        return [[1, shx, 0], [shy, 1, 0], [0, 0, 1]];
    }
};

// =====================================================
// Bezier Curve Utilities
// =====================================================
const BezierUtils = {
    // Evaluate cubic bezier at t
    cubicBezier(t, p0, p1, p2, p3) {
        const mt = 1 - t;
        return mt * mt * mt * p0 +
               3 * mt * mt * t * p1 +
               3 * mt * t * t * p2 +
               t * t * t * p3;
    },

    // Evaluate quadratic bezier at t
    quadraticBezier(t, p0, p1, p2) {
        const mt = 1 - t;
        return mt * mt * p0 + 2 * mt * t * p1 + t * t * p2;
    },

    // Generate LUT from control points using Catmull-Rom spline
    generateLUT(controlPoints) {
        const lut = new Uint8ClampedArray(256);
        const points = [...controlPoints].sort((a, b) => a.x - b.x);

        // Ensure endpoints
        if (points.length === 0 || points[0].x !== 0) {
            points.unshift({ x: 0, y: 0 });
        }
        if (points[points.length - 1].x !== 255) {
            points.push({ x: 255, y: 255 });
        }

        // Simple linear interpolation for now (could be upgraded to spline)
        for (let i = 0; i < 256; i++) {
            // Find surrounding points
            let p0 = points[0], p1 = points[1];
            for (let j = 0; j < points.length - 1; j++) {
                if (points[j].x <= i && points[j + 1].x >= i) {
                    p0 = points[j];
                    p1 = points[j + 1];
                    break;
                }
            }

            // Interpolate
            const t = (i - p0.x) / (p1.x - p0.x || 1);
            lut[i] = Math.round(MathUtils.lerp(p0.y, p1.y, t));
        }

        return lut;
    },

    // Generate smooth curve LUT using cubic interpolation
    generateSmoothLUT(controlPoints) {
        const lut = new Uint8ClampedArray(256);
        const points = [...controlPoints].sort((a, b) => a.x - b.x);

        // Ensure endpoints
        if (points.length === 0 || points[0].x !== 0) {
            points.unshift({ x: 0, y: 0 });
        }
        if (points[points.length - 1].x !== 255) {
            points.push({ x: 255, y: 255 });
        }

        // Catmull-Rom spline
        for (let i = 0; i < 256; i++) {
            // Find segment
            let segIdx = 0;
            for (let j = 0; j < points.length - 1; j++) {
                if (points[j].x <= i && points[j + 1].x >= i) {
                    segIdx = j;
                    break;
                }
            }

            const p0 = points[Math.max(0, segIdx - 1)];
            const p1 = points[segIdx];
            const p2 = points[Math.min(points.length - 1, segIdx + 1)];
            const p3 = points[Math.min(points.length - 1, segIdx + 2)];

            const t = (i - p1.x) / (p2.x - p1.x || 1);
            const tt = t * t;
            const ttt = tt * t;

            // Catmull-Rom coefficients
            const y = 0.5 * (
                (2 * p1.y) +
                (-p0.y + p2.y) * t +
                (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * tt +
                (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * ttt
            );

            lut[i] = Math.max(0, Math.min(255, Math.round(y)));
        }

        return lut;
    }
};

// =====================================================
// Zig-Zag Pattern Utilities
// =====================================================
const ZigZagUtils = {
    // Generate zig-zag order for NxN block
    generateOrder(size) {
        const order = [];
        let x = 0, y = 0;
        let goingUp = true;

        for (let i = 0; i < size * size; i++) {
            order.push({ x, y, index: i });

            if (goingUp) {
                if (y === 0 || x === size - 1) {
                    goingUp = false;
                    if (x === size - 1) y++;
                    else x++;
                } else {
                    x++; y--;
                }
            } else {
                if (x === 0 || y === size - 1) {
                    goingUp = true;
                    if (y === size - 1) x++;
                    else y++;
                } else {
                    x--; y++;
                }
            }
        }
        return order;
    },

    // Scan block in zig-zag order
    scan(block, order) {
        return order.map(({ x, y }) => block[y][x]);
    },

    // Inverse scan (coefficients to block)
    inverseScan(coeffs, order, size) {
        const block = Array(size).fill().map(() => Array(size).fill(0));
        order.forEach(({ x, y }, i) => {
            block[y][x] = coeffs[i] || 0;
        });
        return block;
    }
};

// =====================================================
// Default Image Generator
// =====================================================
const DefaultImageGenerator = {
    // Generate a test pattern with shapes
    generateTestPattern(width, height, seed = 42) {
        const imageData = new ImageData(width, height);
        const data = imageData.data;
        const rng = new SeededRandom(seed);
        const noise = new PerlinNoise(seed);

        // Background gradient
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const idx = (y * width + x) * 4;
                const t = y / height;
                data[idx] = Math.round(20 + 30 * t);
                data[idx + 1] = Math.round(30 + 50 * t);
                data[idx + 2] = Math.round(50 + 70 * t);
                data[idx + 3] = 255;
            }
        }

        // Add some shapes
        const cx = width / 2;
        const cy = height / 2;

        // Gradient circle
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const dist = MathUtils.distance(x, y, cx, cy);
                if (dist < Math.min(width, height) * 0.35) {
                    const idx = (y * width + x) * 4;
                    const angle = Math.atan2(y - cy, x - cx);
                    const hue = (angle + Math.PI) / (2 * Math.PI);
                    const sat = dist / (Math.min(width, height) * 0.35);
                    const [r, g, b] = ColorUtils.hslToRgb(hue * 360, 70, 50 + 30 * (1 - sat));
                    data[idx] = r;
                    data[idx + 1] = g;
                    data[idx + 2] = b;
                }
            }
        }

        // Add some smaller elements
        for (let i = 0; i < 8; i++) {
            const ex = rng.range(width * 0.1, width * 0.9);
            const ey = rng.range(height * 0.1, height * 0.9);
            const er = rng.range(10, 30);
            const hue = rng.range(0, 360);
            const [cr, cg, cb] = ColorUtils.hslToRgb(hue, 80, 60);

            for (let y = Math.max(0, ey - er); y < Math.min(height, ey + er); y++) {
                for (let x = Math.max(0, ex - er); x < Math.min(width, ex + er); x++) {
                    const dist = MathUtils.distance(x, y, ex, ey);
                    if (dist < er) {
                        const idx = (Math.floor(y) * width + Math.floor(x)) * 4;
                        const blend = 1 - dist / er;
                        data[idx] = Math.round(data[idx] * (1 - blend) + cr * blend);
                        data[idx + 1] = Math.round(data[idx + 1] * (1 - blend) + cg * blend);
                        data[idx + 2] = Math.round(data[idx + 2] * (1 - blend) + cb * blend);
                    }
                }
            }
        }

        // Add noise texture
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const idx = (y * width + x) * 4;
                const n = noise.fbm(x * 0.02, y * 0.02, 3) * 30 - 15;
                data[idx] = MathUtils.clamp(data[idx] + n, 0, 255);
                data[idx + 1] = MathUtils.clamp(data[idx + 1] + n, 0, 255);
                data[idx + 2] = MathUtils.clamp(data[idx + 2] + n, 0, 255);
            }
        }

        return imageData;
    },

    // Generate noise pattern
    generateNoise(width, height, seed = 42) {
        const imageData = new ImageData(width, height);
        const data = imageData.data;
        const noise = new PerlinNoise(seed);

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const idx = (y * width + x) * 4;
                const n = noise.fbm(x * 0.01, y * 0.01, 4);
                const v = Math.round(n * 255);
                data[idx] = v;
                data[idx + 1] = v;
                data[idx + 2] = v;
                data[idx + 3] = 255;
            }
        }

        return imageData;
    },

    // Generate displacement map
    generateDisplacementMap(width, height, type = 'noise', seed = 42) {
        const imageData = new ImageData(width, height);
        const data = imageData.data;
        const noise = new PerlinNoise(seed);
        const cx = width / 2;
        const cy = height / 2;

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const idx = (y * width + x) * 4;
                let r, g;

                switch (type) {
                    case 'noise':
                        r = noise.fbm(x * 0.02, y * 0.02, 3);
                        g = noise.fbm(x * 0.02 + 100, y * 0.02 + 100, 3);
                        break;
                    case 'radial':
                        const dist = MathUtils.distance(x, y, cx, cy) / Math.max(cx, cy);
                        const angle = Math.atan2(y - cy, x - cx);
                        r = 0.5 + 0.5 * Math.cos(angle) * dist;
                        g = 0.5 + 0.5 * Math.sin(angle) * dist;
                        break;
                    case 'wave':
                        r = 0.5 + 0.5 * Math.sin(x * 0.05);
                        g = 0.5 + 0.5 * Math.sin(y * 0.05);
                        break;
                    case 'swirl':
                        const dx = x - cx;
                        const dy = y - cy;
                        const d = Math.sqrt(dx * dx + dy * dy);
                        const a = Math.atan2(dy, dx) + d * 0.02;
                        r = 0.5 + 0.5 * Math.cos(a);
                        g = 0.5 + 0.5 * Math.sin(a);
                        break;
                    default:
                        r = g = 0.5;
                }

                data[idx] = Math.round(r * 255);
                data[idx + 1] = Math.round(g * 255);
                data[idx + 2] = 128;
                data[idx + 3] = 255;
            }
        }

        return imageData;
    }
};

// Export utilities
window.SeededRandom = SeededRandom;
window.PerlinNoise = PerlinNoise;
window.ImageUtils = ImageUtils;
window.ColorUtils = ColorUtils;
window.CanvasUtils = CanvasUtils;
window.MathUtils = MathUtils;
window.ConvolutionUtils = ConvolutionUtils;
window.FFTUtils = FFTUtils;
window.MatrixUtils = MatrixUtils;
window.BezierUtils = BezierUtils;
window.ZigZagUtils = ZigZagUtils;
window.DefaultImageGenerator = DefaultImageGenerator;
window.seededRandom = seededRandom;
