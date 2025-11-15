import { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const timeRef = useRef<number>(0);
  const animationIdRef = useRef<number | null>(null);

  // Control states
  const [zoomLevel, setZoomLevel] = useState(1.5);
  const [colorWashout, setColorWashout] = useState(0.3);
  const [whiteMix, setWhiteMix] = useState(0.2);
  const [complexity, setComplexity] = useState(0.9);
  const [aspectRatio, setAspectRatio] = useState('1:1');

  // Uniform locations ref
  const uniformsRef = useRef<{
    time: WebGLUniformLocation | null;
    resolution: WebGLUniformLocation | null;
    washout: WebGLUniformLocation | null;
    zoom: WebGLUniformLocation | null;
    complexity: WebGLUniformLocation | null;
    mix: WebGLUniformLocation | null;
  }>({
    time: null,
    resolution: null,
    washout: null,
    zoom: null,
    complexity: null,
    mix: null,
  });

  // Export code to ZIP
  const handleExportCode = async () => {
    const zip = new JSZip();

    // Create the component file
    const componentCode = `import { useEffect, useRef } from 'react';

export default function HolographicBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const timeRef = useRef<number>(0);
  const animationIdRef = useRef<number | null>(null);

  // Control parameters
  const params = {
    zoomLevel: ${zoomLevel},
    colorWashout: ${colorWashout},
    whiteMix: ${whiteMix},
    complexity: ${complexity},
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      if (glRef.current) {
        glRef.current.viewport(0, 0, canvas.width, canvas.height);
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const gl = canvas.getContext('webgl') as WebGLRenderingContext;
    if (!gl) {
      console.error('WebGL not supported');
      return;
    }
    glRef.current = gl;

    const vertexShaderSource = \`
      attribute vec2 position;
      void main() {
        gl_Position = vec4(position, 0.0, 1.0);
      }
    \`;

    const fragmentShaderSource = \`
      #ifdef GL_ES
      precision mediump float;
      #endif
      uniform vec2 u_resolution;
      uniform float u_time;
      uniform float u_washout;
      uniform float u_zoom;
      uniform float u_complexity;
      uniform float u_mix;
      void main(){
        vec2 coord = u_zoom * (gl_FragCoord.xy - u_resolution / 3.5) / min(u_resolution.y, u_resolution.x);
        float len;
        for (int i = 0; i < 6; i++){
          len = length(vec2(coord.x, coord.y));
          coord.x = (coord.x + cos(coord.y + sin(len)) + sin(u_time / 16.0)) * u_complexity;
          coord.y = (coord.y + sin(coord.x + cos(len)) + cos(u_time / 20.0)) * u_complexity;
        }
        vec3 base_color = vec3(max(u_washout, abs(cos(len * 4.0))), max(u_washout, abs(cos(len * 1.1))), max(u_washout, abs(cos(len * 0.0))));
        vec3 final_color = mix(base_color, vec3(1.0), u_mix);
        gl_FragColor = vec4(final_color, 1.0);
      }
    \`;

    const vertexShader = gl.createShader(gl.VERTEX_SHADER);
    if (!vertexShader) return;
    gl.shaderSource(vertexShader, vertexShaderSource);
    gl.compileShader(vertexShader);

    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
    if (!fragmentShader) return;
    gl.shaderSource(fragmentShader, fragmentShaderSource);
    gl.compileShader(fragmentShader);

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    gl.useProgram(program);

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    const positions = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    const positionLocation = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    const timeLocation = gl.getUniformLocation(program, 'u_time');
    const resolutionLocation = gl.getUniformLocation(program, 'u_resolution');
    const washoutLocation = gl.getUniformLocation(program, 'u_washout');
    const zoomLocation = gl.getUniformLocation(program, 'u_zoom');
    const complexityLocation = gl.getUniformLocation(program, 'u_complexity');
    const mixLocation = gl.getUniformLocation(program, 'u_mix');

    const animate = () => {
      timeRef.current += 0.016;

      gl.uniform1f(timeLocation, timeRef.current);
      gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
      gl.uniform1f(washoutLocation, params.colorWashout);
      gl.uniform1f(zoomLocation, params.zoomLevel);
      gl.uniform1f(complexityLocation, params.complexity);
      gl.uniform1f(mixLocation, params.whiteMix);

      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      animationIdRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
    };
  }, []);

  return (
    <div className="w-full h-screen overflow-hidden bg-black">
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
`;

    // Create CSS file
    const cssCode = `/* Holographic Background Animation */
.holographic-background {
  width: 100%;
  height: 100vh;
  overflow: hidden;
  background: #000;
}

.holographic-canvas {
  width: 100%;
  height: 100%;
  display: block;
}
`;

    // Create usage documentation
    const readmeCode = `# Holographic Background Animation

This is a WebGL-based holographic background animation component extracted from the Holographic Image Generator.

## Installation

1. Copy the \`HolographicBackground.tsx\` file to your Next.js project's components directory.

2. Import and use in your pages:

\`\`\`tsx
import HolographicBackground from '@/components/HolographicBackground';

export default function Page() {
  return (
    <div>
      <HolographicBackground />
      {/* Your other content */}
    </div>
  );
}
\`\`\`

## Parameters

You can customize the animation by modifying the \`params\` object in the component:

- **zoomLevel** (default: 1.5): Controls the zoom/scale of the effect
- **colorWashout** (default: 0.3): Controls color intensity (0-1)
- **whiteMix** (default: 0.2): Controls white color mixing (0-1)
- **complexity** (default: 0.9): Controls animation complexity (0-1)

## Browser Support

Requires WebGL support. Works on all modern browsers (Chrome, Firefox, Safari, Edge).

## Performance

The animation runs at 60fps and adapts to window resizing automatically.

## License

This component is based on the fffuel.co holographic shader generator.
`;

    // Add files to ZIP
    zip.file('HolographicBackground.tsx', componentCode);
    zip.file('holographic.css', cssCode);
    zip.file('README.md', readmeCode);

    // Generate and download ZIP
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'holographic-animation.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      if (glRef.current) {
        glRef.current.viewport(0, 0, canvas.width, canvas.height);
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const gl = canvas.getContext('webgl') as WebGLRenderingContext;
    if (!gl) {
      console.error('WebGL not supported');
      return;
    }
    glRef.current = gl;

    const vertexShaderSource = `
      attribute vec2 position;
      void main() {
        gl_Position = vec4(position, 0.0, 1.0);
      }
    `;

    const fragmentShaderSource = `
      #ifdef GL_ES
      precision mediump float;
      #endif
      uniform vec2 u_resolution;
      uniform float u_time;
      uniform float u_washout;
      uniform float u_zoom;
      uniform float u_complexity;
      uniform float u_mix;
      void main(){
        vec2 coord = u_zoom * (gl_FragCoord.xy - u_resolution / 3.5) / min(u_resolution.y, u_resolution.x);
        float len;
        for (int i = 0; i < 6; i++){
          len = length(vec2(coord.x, coord.y));
          coord.x = (coord.x + cos(coord.y + sin(len)) + sin(u_time / 16.0)) * u_complexity;
          coord.y = (coord.y + sin(coord.x + cos(len)) + cos(u_time / 20.0)) * u_complexity;
        }
        vec3 base_color = vec3(max(u_washout, abs(cos(len * 4.0))), max(u_washout, abs(cos(len * 1.1))), max(u_washout, abs(cos(len * 0.0))));
        vec3 final_color = mix(base_color, vec3(1.0), u_mix);
        gl_FragColor = vec4(final_color, 1.0);
      }
    `;

    const vertexShader = gl.createShader(gl.VERTEX_SHADER);
    if (!vertexShader) return;
    gl.shaderSource(vertexShader, vertexShaderSource);
    gl.compileShader(vertexShader);

    if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) {
      console.error('Vertex shader error:', gl.getShaderInfoLog(vertexShader));
      return;
    }

    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
    if (!fragmentShader) return;
    gl.shaderSource(fragmentShader, fragmentShaderSource);
    gl.compileShader(fragmentShader);

    if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
      console.error('Fragment shader error:', gl.getShaderInfoLog(fragmentShader));
      return;
    }

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Program error:', gl.getProgramInfoLog(program));
      return;
    }

    programRef.current = program;
    gl.useProgram(program);

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    const positions = new Float32Array([
      -1, -1,
      1, -1,
      -1, 1,
      1, 1,
    ]);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    const positionLocation = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    uniformsRef.current = {
      time: gl.getUniformLocation(program, 'u_time'),
      resolution: gl.getUniformLocation(program, 'u_resolution'),
      washout: gl.getUniformLocation(program, 'u_washout'),
      zoom: gl.getUniformLocation(program, 'u_zoom'),
      complexity: gl.getUniformLocation(program, 'u_complexity'),
      mix: gl.getUniformLocation(program, 'u_mix'),
    };

    const animate = () => {
      timeRef.current += 0.016;

      const uniforms = uniformsRef.current;
      gl.uniform1f(uniforms.time, timeRef.current);
      gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
      gl.uniform1f(uniforms.washout, colorWashout);
      gl.uniform1f(uniforms.zoom, zoomLevel);
      gl.uniform1f(uniforms.complexity, complexity);
      gl.uniform1f(uniforms.mix, whiteMix);

      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      animationIdRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
    };
  }, [zoomLevel, colorWashout, whiteMix, complexity]);

  return (
    <div className="w-full h-screen overflow-hidden bg-black">
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
      />

      {/* Floating Control Panel */}
      <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50">
        <div className="bg-black/70 backdrop-blur-md rounded-2xl p-6 border border-white/10 shadow-2xl max-w-sm w-96">
          {/* Zoom Level */}
          <div className="mb-5">
            <label className="block text-white text-sm font-medium mb-2">
              Zoom Level: {zoomLevel.toFixed(2)}
            </label>
            <input
              type="range"
              min="0.5"
              max="3"
              step="0.1"
              value={zoomLevel}
              onChange={(e) => setZoomLevel(parseFloat(e.target.value))}
              className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          {/* Color Washout */}
          <div className="mb-5">
            <label className="block text-white text-sm font-medium mb-2">
              Color Washout: {colorWashout.toFixed(2)}
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={colorWashout}
              onChange={(e) => setColorWashout(parseFloat(e.target.value))}
              className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-pink-400"
            />
          </div>

          {/* White Mix */}
          <div className="mb-5">
            <label className="block text-white text-sm font-medium mb-2">
              White Mix: {whiteMix.toFixed(2)}
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={whiteMix}
              onChange={(e) => setWhiteMix(parseFloat(e.target.value))}
              className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-purple-400"
            />
          </div>

          {/* Complexity */}
          <div className="mb-6">
            <label className="block text-white text-sm font-medium mb-2">
              Complexity: {complexity.toFixed(2)}
            </label>
            <input
              type="range"
              min="0.1"
              max="2"
              step="0.1"
              value={complexity}
              onChange={(e) => setComplexity(parseFloat(e.target.value))}
              className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-blue-400"
            />
          </div>

          {/* Aspect Ratio */}
          <div className="mb-6">
            <label className="block text-white text-sm font-medium mb-3">
              Aspect Ratio
            </label>
            <div className="flex gap-2">
              {['1:1', '4:5', '16:9'].map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => setAspectRatio(ratio)}
                  className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                    aspectRatio === ratio
                      ? 'bg-cyan-500/80 text-white'
                      : 'bg-white/10 text-white/70 hover:bg-white/20'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          {/* Export Button */}
          <button
            onClick={handleExportCode}
            className="w-full bg-gradient-to-r from-cyan-500 to-pink-500 hover:from-cyan-600 hover:to-pink-600 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 active:scale-95"
          >
            ↓ Export Code (ZIP)
          </button>
        </div>
      </div>
    </div>
  );
}
