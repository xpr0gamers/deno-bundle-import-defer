// Minimal repro: `import defer` is accepted by the runtime and by `deno check`,
// but `deno compile --bundle` fails to parse it.
import defer * as deferred from './deferred.ts';

console.log('1. Program started. The deferred module must NOT be evaluated yet.');
console.log('2. Touching the namespace now — evaluation happens on this line:');
console.log('3. value =', deferred.value);
