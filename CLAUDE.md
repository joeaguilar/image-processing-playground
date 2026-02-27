# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Interactive educational web application demonstrating image processing algorithms. Pure vanilla JavaScript with HTML5 Canvas—no build system, no frameworks, no dependencies.

## Running the Application

Open `index.html` directly in a browser, or serve via any static file server:
```bash
python -m http.server 8000
# or
npx serve .
```

## Architecture

**Files:**
- `index.html` - Page structure with 11 demo sections (kernel convolution, FFT, zig-zag, displacement, channel shift, quantization, logarithmic, bezier curves, keystone, edge detection, pixel sorting)
- `styles.css` - Dark theme UI, responsive layout, CSS-only comparison sliders
- `utils.js` - Core math/image utilities exposed as global objects
- `demos.js` / `app.js` - Referenced but not present; interactive demo logic would go here

**Key Utility Objects (utils.js):**
- `ImageUtils` - Pixel manipulation, bilinear sampling, grayscale conversion, LUT application
- `ColorUtils` - RGB/HSL/HSV conversion, sRGB gamma functions
- `ConvolutionUtils` - Kernel definitions (blur, sharpen, emboss, Sobel, etc.) and convolution functions
- `FFTUtils` - 1D/2D FFT with Cooley-Tukey, magnitude/phase spectrum
- `MatrixUtils` - 3x3 homography computation, matrix inversion, geometric transforms
- `BezierUtils` - Cubic/quadratic evaluation, LUT generation from control points
- `ZigZagUtils` - JPEG-style diagonal scanning patterns
- `PerlinNoise` / `SeededRandom` - Reproducible noise generation
- `DefaultImageGenerator` - Test pattern and displacement map generation

## Patterns

- All utilities are attached to `window` for global access
- Image processing operates on raw `ImageData` objects from Canvas API
- Consistent pattern: clone input → process → return new ImageData
- Kernels stored as 2D arrays; convolution handles edge clamping automatically
