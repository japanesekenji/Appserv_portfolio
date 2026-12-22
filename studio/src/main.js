/** Path traces one scene: /?scene=wholesaler&w=1600&h=1200&spp=800 . Sets window.done when it has converged. */
import { GradientEquirectTexture, PhysicalCamera } from 'three-gpu-pathtracer';
import { WebGPUPathTracer } from 'three-gpu-pathtracer/webgpu';

import { THREE } from './kit.js';
import { products } from './products.js';
import { scenes } from './scenes.js';

const q = new URLSearchParams(location.search);
const num = (k, d) => Number(q.get(k) ?? d);
const w = num('w', 1200), h = num('h', 900), spp = num('spp', 200);

const adapter = await navigator.gpu?.requestAdapter();
window.gpu = adapter?.info?.vendor ?? 'none';
const renderer = new THREE.WebGPURenderer({ antialias: false, alpha: true, requiredLimits: { maxStorageBufferBindingSize: adapter.limits.maxStorageBufferBindingSize, maxBufferSize: adapter.limits.maxBufferSize } });
renderer.setPixelRatio(1);
renderer.setSize(w, h);
renderer.toneMapping = THREE.NeutralToneMapping;
document.body.append(renderer.domElement);
await renderer.init();

const scene = new THREE.Scene();
const sky = new GradientEquirectTexture(64);
sky.topColor.set('#ffffff');
sky.bottomColor.set('#d9dadd');
sky.exponent = 1.4;
sky.update();
scene.environment = sky;

const camera = new PhysicalCamera(28, w / h, 0.05, 200);
const setup = { ...scenes, ...products }[q.get('scene') ?? 'mark']({ scene, camera, frame: num('f', 0), aspect: w / h }) ?? {};
scene.environmentIntensity = setup.env ?? num('env', 0.72);
renderer.toneMappingExposure = setup.exposure ?? num('ev', 1.17);
const target = new THREE.Vector3(...(setup.target ?? [0, 1, 0]));
camera.position.set(...(setup.eye ?? [0, 2.6, 11]));
camera.fov = setup.fov ?? 26;
camera.lookAt(target);
camera.focusDistance = camera.position.distanceTo(new THREE.Vector3(...(setup.focus ?? setup.target ?? [0, 1, 0])));
camera.fStop = setup.fStop ?? 2.2;
camera.updateProjectionMatrix();
camera.updateMatrixWorld(true);
scene.updateMatrixWorld(true);

const tracer = new WebGPUPathTracer(renderer);
tracer.maxBounces = setup.bounces ?? 7;
tracer.maxSamples = spp;
tracer.dynamicLowRes = false;
tracer.renderDelay = 0;
tracer.fadeDuration = 0;
tracer.targetFrameTime = 60;
tracer.clampIndirect = 6;
tracer.addEventListener('complete', () => { window.done = true; });
tracer.addEventListener('progress', (e) => { window.stage = `${e.stage} ${e.samples ? Math.round(e.samples.avg) : Math.round((e.progress ?? 0) * 100) + '%'}`; });
await tracer.setScene(scene, camera);
window.ready = true;
(function loop() {
  tracer.renderSample();
  requestAnimationFrame(loop);
})();
