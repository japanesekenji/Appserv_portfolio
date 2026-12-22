/** The page the film is rendered in. film.mjs opens it, asks for frames, and passes them on to ffmpeg. */
import { createFilm } from './engine.js';

const q = new URLSearchParams(location.search), num = (k, d) => Number(q.get(k) ?? d);
const film = createFilm({ width: num('w', 960), height: num('h', 540), samples: num('s', 16), fps: num('fps', 30), sunMap: num('sun', 2048), skyMap: num('sky', 1536), near: num('near', 0.1), far: num('far', 0.4) });
document.body.append(film.renderer.domElement);
const gl = film.renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
window.gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown';
const { createStory } = q.has('look') ? await import('./viewer.js') : await import('./story.js');
const story = await createStory({ format: q.get('format') ?? 'wide', aspect: film.width / film.height, look: q.get('look') });

/** Renders the frames in the list and posts each one, in order. */
window.shoot = async (list) => {
  const t0 = performance.now();
  for (const i of list) {
    film.frame(i, story.stage);
    const answer = await fetch('/frame', { method: 'POST', body: film.pixels() });
    if (!answer.ok) throw new Error(`frame ${i}: ${await answer.text()}`);
    window.progress = i;
  }
  return performance.now() - t0;
};
window.ready = true;
