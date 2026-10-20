import { compute } from './src/compute.mjs';
import { maisonSynth as state } from './test/fixture.mjs';
const { result, messages } = compute(state);
console.log(JSON.stringify(result, null, 1).slice(0, 2500));
console.log('messages moteur :', messages.length);
console.log(messages.slice(0, 8).join('\n'));
