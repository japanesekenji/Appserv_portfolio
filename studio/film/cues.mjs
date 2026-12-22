/** Prints the film's timing as JSON, so the soundtrack is cut to the same numbers as the picture: node film/cues.mjs > cues.json */
import { BEAT, T } from './timeline.js';

process.stdout.write(JSON.stringify({ BEAT, ...T }));
