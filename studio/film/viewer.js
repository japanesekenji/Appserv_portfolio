/** A workbench for single rooms: film.mjs --look 0..8 shows one room, --look all shows the whole cabinet. */
import { bake, THREE } from './engine.js';
import { at, BASE, group, LANE, PITCH, ROOM, stage } from './set.js';
import { createStrip, Path } from './strip.js';
import { books, counter, shelf } from './rooms.js';
import { assets, buying, making, payroll, projects, selling } from './rooms2.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export async function createStory({ look, aspect }) {
  const scene = new THREE.Scene(), set = group(stage());
  const rooms = [counter(), shelf(), books(), payroll(), making(), buying(), assets(), projects(), selling()];
  const place = [[-1, 0], [-1, 1], [-1, 2], [0, 2], [0, 1], [0, 0], [1, 0], [1, 1], [1, 2]].map(([c, r]) => [c * PITCH.x, BASE + ROOM.t + r * PITCH.y]);
  rooms.forEach((r, i) => { r.g.userData.live = true; set.add(at(r.g, ...place[i], 0)); });
  scene.add(bake(set));
  const count = (root) => { let tris = 0, calls = 0; root.traverse((o) => { if (o.isMesh) { calls++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; } }); return `${Math.round(tris / 1000)}k/${calls}`; };
  console.warn('triangles/meshes', count(scene), 'rooms', rooms.map((r) => count(r.g)).join(' '));
  const strips = [-PITCH.x + LANE.x, -LANE.x, PITCH.x - LANE.x].map((x) => { const s = createStrip(); scene.add(s.mesh); return [s, new Path({ p: V(x, BASE, LANE.z), t: V(0, 1, 0), w: V(1, 0, 0) }, [{ len: 14 }])]; });
  rooms[0].hero.position.set(-0.5, 0, -0.55);
  const all = look === 'all', n = Number(look);
  return {
    stage(t) {
      strips.forEach(([s, p], i) => { s.lay(p, i ? 12 : 10.8, { curl: 0 }); s.ink(0, 1); s.ink(1, 1); s.ink(2, 1); });
      rooms[0].play(t, 0); rooms[1].play(t, t - 0.4); rooms[2].play(t, t, { f: t - 2.2, n: t - 3 });
      for (let i = 3; i < 9; i++) rooms[i].play(t, t - 0.5);
      const [x, y] = all ? [0, 6.4] : [place[n][0], place[n][1] + 1.5];
      return {
        scene,
        camera: all ? { eye: V(x - 2, y, 44), at: V(x, y, 0), fov: 20, focus: 45, lens: 0.02 } : { eye: V(x - 0.8, y + 0.15, 12), at: V(x, y, -1), fov: aspect > 1.2 ? 17.5 : 22, focus: 13.2, lens: 0.03 },
        sun: { at: V(0, 7, 0), dir: V(-0.42, 0.42, 0.82), far: 90, size: 0.55, color: new THREE.Color(0.5, 0.485, 0.46), gobo: { cell: 1.15, thin: 0.12, thick: 0.34, every: 4, roll: 0.16, far: 16, slide: t * 0.12 + 0.4 }, bounce: 1.9 },
        sky: { low: new THREE.Color(0.42, 0.415, 0.415), high: new THREE.Color(0.7, 0.71, 0.73) }, fill: new THREE.Color(0.27, 0.27, 0.275),
        roi: { c: V(x, y, -1.6), r: all ? 13 : 5 }, exposure: 0.98,
      };
    },
  };
}
