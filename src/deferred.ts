// Evaluating this module has an observable side effect, which is how the repro
// shows whether evaluation really was deferred to first access.
console.log('   [deferred.ts was evaluated]');

export const value = 'deferred value';
