/**
 * Makes the finished film: sound, pictures in parts, then one file for each format.
 *   node film/make.mjs                    both formats
 *   node film/make.mjs wide --s 64        one format, 64 pictures per frame
 * Parts are kept in film/parts and used again, so an interrupted run carries on where it stopped. Delete that folder
 * after changing the picture. The finished files go to ../brand/film, and only those older than their parts are written.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BEAT, T } from './timeline.js';

const args = process.argv.slice(2), opt = {}, want = [];
for (let i = 0; i < args.length; i++) args[i].startsWith('--') ? (opt[args[i].slice(2)] = args[++i]) : want.push(args[i]);
const formats = want.length ? want : ['wide', 'tall'], S = opt.s ?? '128', LANES = Number(opt.lanes ?? 3), LONG = Number(opt.part ?? 10);
const root = fileURLToPath(new URL('..', import.meta.url)), parts = `${root}film/parts`, out = `${root}../brand/film`;
mkdirSync(parts, { recursive: true });
mkdirSync(out, { recursive: true });

const run = (cmd, list) => new Promise((done, fail) => {
  const p = spawn(cmd, list, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  let said = '';
  for (const s of [p.stdout, p.stderr]) s.on('data', (d) => (said += d));
  p.on('close', (code) => (code ? fail(new Error(`${cmd} ${list.join(' ')}\n${said.slice(-1500)}`)) : done(said.trim())));
});
const frames = (file) => Number(spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', file]).stdout?.toString().trim() || 0);

// sound
const sound = `${out}/appserv-film-sound.wav`;
if (!existsSync(sound) || opt.sound) {
  writeFileSync(`${parts}/cues.json`, JSON.stringify({ BEAT, ...T }));
  console.log(await run('python', ['film/sound.py', `${parts}/cues.json`, sound]));
}

// pictures
const jobs = [];
for (const format of formats) for (let a = 0; a < T.end; a += LONG) jobs.push({ format, a, z: Math.min(T.end, a + LONG), file: `${parts}/${format}-${String(a).padStart(2, '0')}.mp4` });
const todo = jobs.filter((j) => !(existsSync(j.file) && frames(j.file) === Math.round((j.z - j.a) * 30)));
console.log(`${todo.length} of ${jobs.length} parts to render, ${S} pictures per frame`);
await Promise.all(Array.from({ length: LANES }, async (_, lane) => {
  for (let j = todo.shift(); j; j = todo.shift()) {
    const t0 = Date.now(), half = j.file.replace('.mp4', '.half.mp4');
    await run('node', ['film.mjs', 'video', String(j.a), String(j.z), half, '--format', j.format, '--s', S, '--crf', '12', '--preset', 'fast', '--port', String(5191 + lane)]);
    renameSync(half, j.file);
    console.log(`${j.format} ${j.a} to ${j.z} s in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
  }
}));

// three files each: a master for editing and broadcast, a lighter one for the web, and a smaller picture for phones
const SIZES = { wide: ['1920x1080', '1280x720'], tall: ['1080x1920', '720x1280'] };
const age = (file) => (existsSync(file) ? statSync(file).mtimeMs : 0);
// for the website: a place to jump to every 2 seconds, and more care with dark walls, which turn blotchy first
const site = ['-g', '60', '-aq-mode', '3'];
for (const format of formats) {
  const list = `${parts}/${format}.txt`, made = jobs.filter((j) => j.format === format).map((j) => j.file), [full, small] = SIZES[format];
  writeFileSync(list, made.map((file) => `file '${file}'`).join('\n'));
  const color = ['-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', '-movflags', '+faststart'];
  const input = ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-i', sound, '-map', '0:v', '-map', '1:a'];
  const changed = Math.max(...[...made, sound].map(age));
  const write = async (name, picture, audio) => {
    const file = `${out}/appserv-film-${name}.mp4`, half = `${parts}/${name}.half.mp4`;
    if (age(file) > changed) return console.log(`${name}: up to date`);
    await run('ffmpeg', [...input, '-c:v', 'libx264', '-preset', 'slow', ...picture, '-profile:v', 'high', ...color, '-c:a', 'aac', '-b:a', audio, half]);
    renameSync(half, file);
    console.log(`${name}: ${frames(file)} frames, ${(statSync(file).size / 1e6).toFixed(1)} MB`);
  };
  await Promise.all([
    write(full, ['-crf', '15'], '320k'),
    write(`${full}-web`, ['-crf', '22', '-maxrate', '9M', '-bufsize', '18M', ...site], '192k'),
    write(small, ['-vf', `scale=${small.replace('x', ':')}:flags=lanczos`, '-crf', '24', '-maxrate', '4M', '-bufsize', '8M', ...site], '128k'),
  ]);
}
