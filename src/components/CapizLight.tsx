/**
 * Late-morning light through a capiz window, falling on the page. One small fragment shader: a lattice of square
 * panes in perspective, sharper near the window and softer away from it, with leaves moving outside. It runs at a low
 * resolution (it is all blur anyway), stops when it is off the screen, and holds still for reduced motion.
 */
import clsx from 'clsx';
import { useEffect, useRef } from 'react';

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `
precision highp float;
uniform vec2 r; uniform float t; uniform vec2 m;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float bars(float x,float w,float s){float d=.5-abs(fract(x)-.5);return smoothstep(w-s,w+s,d);}
void main(){
  vec2 u=vec2(gl_FragCoord.x-r.x*.5,r.y-gl_FragCoord.y)/r.y;
  float wide=min(r.x/r.y,1.9);
  // the wall catches the window at an angle: far panes are larger and lean over
  float far=smoothstep(-.5,1.25,u.y+u.x*.16);
  vec2 q=u-vec2(wide*.16,-.16)-m*.012;
  q.x+=q.y*.46; q.y+=q.x*.13;
  q/=.78+.5*far;
  float s=mix(.035,.17,far);
  vec2 g=q*7.2;
  float lat=bars(g.x,.085,s)*bars(g.y,.085,s);
  lat*=bars(g.x/4.+.5,.055,s*.32)*bars(g.y/4.+.5,.055,s*.32);
  // the edge of the window itself
  float e=.05+.13*far;
  lat*=smoothstep(-.86-e,-.86+e,q.x)*smoothstep(.86+e,.86-e,q.x)*smoothstep(-.42-e,-.42+e,q.y)*smoothstep(1.12+e,1.12-e,q.y);
  // each shell pane lets a slightly different light through
  lat*=.88+.12*hash(floor(g));
  // leaves
  vec2 b=u*vec2(3.1,3.6)+vec2(sin(t*.23)*.12+t*.012,cos(t*.19)*.09);
  float leaf=smoothstep(.46,.74,noise(b+noise(b*2.1+t*.05)*.7));
  lat*=1.-.62*leaf*smoothstep(1.15,.1,length(u-vec2(wide*.32,.1)));
  float shade=.052;
  float fade=smoothstep(-wide*.5,-wide*.16,u.x)*smoothstep(0.,.13,u.y)*smoothstep(1.,.55,u.y);
  float v=1.-shade*(1.-lat)*fade;
  v+=(hash(gl_FragCoord.xy+t)-.5)/255.;
  gl_FragColor=vec4(v,v,min(1.,v+.0035*fade*(1.-lat)),1.);
}`;

/** Starts the light on a canvas and returns the way to stop it. */
function shine(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  const [size, time, mouse] = ['r', 't', 'm'].map((name) => gl.getUniformLocation(program, name));

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const goal = { x: 0, y: 0 };
  const at = { x: 0, y: 0 };
  let frame = 0;
  let last = 0;
  let seen = false;
  const start = performance.now();

  const draw = (now: number) => {
    at.x += (goal.x - at.x) * 0.05;
    at.y += (goal.y - at.y) * 0.05;
    gl.uniform2f(size!, canvas.width, canvas.height);
    gl.uniform1f(time!, still ? 12 : 12 + (now - start) / 1000);
    gl.uniform2f(mouse!, at.x, at.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    if (now - last < 32) return; // 30 frames a second is plenty for a shadow
    last = now;
    draw(now);
  };
  const run = () => {
    cancelAnimationFrame(frame);
    if (still) draw(start);
    else if (seen && !document.hidden) frame = requestAnimationFrame(loop);
  };
  const resize = new ResizeObserver(() => {
    const scale = Math.min(1, 900 / canvas.clientWidth);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw(performance.now());
    canvas.dataset.ready = '';
  });
  const sight = new IntersectionObserver(([entry]) => {
    seen = Boolean(entry?.isIntersecting);
    run();
  });
  const move = (event: PointerEvent) => {
    goal.x = event.clientX / window.innerWidth - 0.5;
    goal.y = event.clientY / window.innerHeight - 0.5;
  };
  resize.observe(canvas);
  sight.observe(canvas);
  window.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('visibilitychange', run);
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    sight.disconnect();
    window.removeEventListener('pointermove', move);
    document.removeEventListener('visibilitychange', run);
  };
}

export function CapizLight({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    const begin = () => {
      stop = shine(ref.current!);
    };
    /* Only decoration: it waits until the page has nothing better to do. */
    if (!window.requestIdleCallback) {
      const timer = setTimeout(begin, 300);
      return () => {
        clearTimeout(timer);
        stop?.();
      };
    }
    const idle = window.requestIdleCallback(begin, { timeout: 1500 });
    return () => {
      window.cancelIdleCallback(idle);
      stop?.();
    };
  }, []);
  return (
    <canvas
      ref={ref}
      aria-hidden
      className={clsx('pointer-events-none opacity-0 transition-opacity duration-[2200ms] data-[ready]:opacity-100', className)}
    />
  );
}
