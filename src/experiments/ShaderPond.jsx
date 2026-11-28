import { useEffect, useRef, useState } from 'react'

// Shader Pond: a WebGL fragment shader works out the colour of every pixel at once on the graphics card.
// Ripples spread wherever you click or move; caustic light dances on the water.

const VERT = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'
const FRAG = `
precision mediump float;
uniform vec2 res;
uniform float time;
uniform vec3 drops[10]; // x, y (0..1), start time
void main() {
  vec2 uv = gl_FragCoord.xy / res;
  vec2 aspect = vec2(res.x / res.y, 1.0);
  float h = 0.0;
  for (int i = 0; i < 10; i++) {
    vec3 d = drops[i];
    if (d.z < 0.0) continue;
    float age = time - d.z;
    float dist = length((uv - d.xy) * aspect);
    float ring = sin(dist * 60.0 - age * 9.0) * exp(-dist * 4.0) * exp(-age * 0.9);
    h += ring * smoothstep(age * 0.32 + 0.02, age * 0.32 - 0.05, dist);
  }
  // caustics: light folding through moving water
  vec2 q = uv * aspect * 6.0;
  float c = sin(q.x + time * 0.7 + sin(q.y * 1.3 + time)) + sin(q.y * 1.1 - time * 0.6 + sin(q.x * 0.8 - time * 0.5));
  float caustic = pow(max(0.0, 1.0 - abs(c) * 0.9), 6.0);
  vec3 deep = vec3(0.04, 0.16, 0.24);
  vec3 shallow = vec3(0.12, 0.5, 0.56);
  vec3 col = mix(deep, shallow, uv.y * 0.6 + h * 0.5 + 0.2);
  col += vec3(0.6, 0.9, 1.0) * caustic * 0.35;
  col += vec3(0.9, 1.0, 1.0) * max(h, 0.0) * 0.8;
  gl_FragColor = vec4(col, 1.0);
}`

export default function ShaderPond() {
  const canvas = useRef(null)
  const [unsupported, setUnsupported] = useState(false)
  const drops = useRef(Array.from({ length: 10 }, () => [0, 0, -1]))
  const next = useRef(0)
  const clock = useRef({ t0: 0, lastMove: 0 })

  const drop = (e, strong = true) => {
    const r = canvas.current.getBoundingClientRect()
    const now = (performance.now() - clock.current.t0) / 1000
    if (!strong && now - clock.current.lastMove < 0.18) return
    clock.current.lastMove = now
    drops.current[next.current] = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height, now]
    next.current = (next.current + 1) % 10
  }

  useEffect(() => {
    clock.current.t0 = performance.now()
    const cv = canvas.current
    const gl = cv.getContext('webgl')
    if (!gl) { setUnsupported(true); return }
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s }
    const prog = gl.createProgram()
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { setUnsupported(true); return }
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const uRes = gl.getUniformLocation(prog, 'res')
    const uTime = gl.getUniformLocation(prog, 'time')
    const uDrops = gl.getUniformLocation(prog, 'drops')
    let raf = 0
    const frame = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.round(cv.clientWidth * dpr)
      const h = Math.round(cv.clientHeight * dpr)
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h) }
      gl.uniform2f(uRes, w, h)
      gl.uniform1f(uTime, (performance.now() - clock.current.t0) / 1000)
      gl.uniform3fv(uDrops, drops.current.flat())
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  if (unsupported) return <p className="py-10 text-center italic text-lichen/60">This browser can’t run WebGL, so the pond stays still.</p>
  return (
    <canvas ref={canvas} onPointerDown={(e) => drop(e)} onPointerMove={(e) => drop(e, false)} className="demo-stage block w-full cursor-crosshair touch-none" aria-label="Shader pond: click or move to make ripples" />
  )
}
