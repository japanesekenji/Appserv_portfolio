/** The last scene: the red mark in morning light, and the sheet of red paper that carries us there. */
import logo from '../../brand/logo/appserv-horizontal-red.svg?url';
import { facetStar, markShapes } from '../src/kit.js';
import { bake, dress, filmMaterial, OUTPUTS, THREE } from './engine.js';
import { clamp, drop, into, mix, out, ramp, smooth } from './ease.js';
import { live, V } from './parts.js';
import { C, extrude, group, mesh, stage, WALL } from './set.js';
import { block, drawing, GREY, line, RED, widthOf } from './type.js';

export async function createFinale({ tall }) {
  const scene = new THREE.Scene(), { left, right } = markShapes(0.03);
  const letter = live(mesh(extrude(left, 0.86, 0.022, 5), C.gloss), mesh(extrude(right, 0.86, 0.022, 5), C.gloss));
  const star = live(mesh(facetStar(0.56, 0.28), C.gloss)), home = V((61.375 - 44) * 0.03, (100 - 7.65) * 0.03 + 0.05, 0);
  const set = group(stage({ wall: -3.2, radius: 0.6 }), letter, star);
  scene.add(bake(set));
  const px = tall ? 240 : 200, z = -3.2 + 0.012;
  const size = tall ? 4.65 / widthOf('whole business', 1) : 0.7, claim = block([
    ['Run your', { at: 0 }], ['whole business', { at: 0.09 }], ['on one set', { color: GREY, at: 0.3 }], ['of records', { color: GREY, at: 0.39 }],
  ], { size, lead: 0.98, px, z });
  const mark = await drawing(logo, tall ? 0.5 : 0.52, RED, px);
  const sign = block([[mark]], { z });
  const mail = block([['hello.appserv@appserv.tech', { size: tall ? 0.285 : 0.26, weight: 540, track: -0.02 }]], { z, px });
  // the small print belongs to the frame, not to the wall: flat, sharp and always in the corner
  const notes = tall ? ['Sample company and figures.', 'AppServ is not affiliated with the BIR.'] : ['Sample company and figures. AppServ is not affiliated with the BIR.'];
  const small = notes.map((n) => { const m = line(n, { size: 0.108, weight: 480, track: -0.004, px: 360 }), { map } = m.material.uniforms; m.material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, uniforms: { map, k: { value: 0 } }, vertexShader: 'out vec2 u; void main() { u = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }', fragmentShader: `${OUTPUTS} uniform sampler2D map; uniform float k; in vec2 u; void main() { outColor = vec4(vec3(0.115), texture(map, u).a * k); outSoft = outPaint = vec4(vec3(0.0), outColor.a); }` }); m.renderOrder = 20; scene.add(m); return m; });
  const all = [claim, sign, mail];
  scene.add(...all.map((b) => b.g));
  return {
    scene, letter, star,
    place(where) { all.forEach((b, i) => b.g.position.set(...where[i], 0)); },
    /** Keeps the small print in the bottom left corner of the picture. */
    corner(p, cam, t, T) { small.forEach((m, i) => { m.position.set(p.x - cam.w / 2 + cam.h * (tall ? 0.045 : 0.127), p.y - cam.h / 2 + cam.h * (tall ? 0.05 : 0.055) + (small.length - 1 - i) * 0.15, p.z); m.material.uniforms.k.value = smooth(ramp(t, T.small, T.small + 0.7)); m.visible = t > T.small; }); },
    /** Seconds since the cut, and when the star lands. */
    play(t, T) {
      const turn = -0.46 * out(ramp(t, T.cut, T.reveal[1] + 1.2), 3) - 0.02 * (t - T.cut);
      letter.rotation.y = turn;
      const k = t - T.star, y = drop(t, T.star, 3.4, { g: 26, bounce: 0.2, times: 3 });
      star.visible = k > -0.62;
      star.position.copy(home.clone().applyAxisAngle(V(0, 1, 0), turn)); star.position.y += y;
      star.rotation.y = turn + (k < 0 ? k * 5.2 : 0.9 * Math.exp(-k * 2.2) * Math.sin(k * 6)) + 0.35 * smooth(clamp(k / 5)) * k * 0.5;
      claim.play(t - T.tag, 0); sign.play(t, T.mark); mail.play(t, T.mark + 0.25);
    },
  };
}

/** A sheet of red paper that flies past close to the lens and covers it. Lives in the main scene, placed from the camera. */
export function createWhip() {
  const g = new THREE.PlaneGeometry(6, 1.7, 80, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.12 * Math.sin(p.getX(i) * 2.1) + 0.05 * Math.sin(p.getY(i) * 3 + p.getX(i)));
  g.computeVertexNormals();
  dress(g, new THREE.Color(RED), [0.8, 0, 0, 0.3]);
  const m = new THREE.Mesh(g, filmMaterial({ both: true, glow: 0.62, grain: 0 }));
  m.frustumCulled = false; m.visible = false; m.layers.set(1);
  return {
    mesh: m,
    /** k: 0 out of sight, 1 all the way across. It comes from the lower right and leaves to the upper left. */
    play(k, cam, aspect) {
      m.visible = k > 0;
      if (!m.visible) return;
      const f = cam.at.clone().sub(cam.eye).normalize(), R = V(0, 0, 0).crossVectors(f, V(0, 1, 0)).normalize(), U = V(0, 0, 0).crossVectors(R, f), d = 1, tan = Math.tan((cam.fov * Math.PI) / 360);
      const mid = cam.eye.clone().addScaledVector(f, d).addScaledVector(R, cam.shift[0] * 2 * tan * aspect * d).addScaledVector(U, cam.shift[1] * 2 * tan * d);
      const s = mix(4.6, -0.4, k), tilt = 0.32;
      m.position.copy(mid).addScaledVector(R, s * Math.cos(tilt)).addScaledVector(U, -s * Math.sin(tilt));
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, U, f.clone().negate())).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -tilt));
    },
  };
}
