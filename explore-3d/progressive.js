// The same builders can run synchronously for offline checks or yield
// between work units while an interactive map is on screen.
export function finishSteps(steps) {
  let result;
  do result = steps.next(); while (!result.done);
  return result.value;
}

export function yieldMap() {
  return globalThis.scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve, 0));
}

// Let input and paint run between chunks. Keep tiny sections in the same
// task, especially on browsers that clamp nested timeouts to four ms.
export async function inBackground(steps) {
  let deadline = performance.now() + 16;
  for (;;) {
    const step = await steps.next();
    if (step.done) return step.value;
    if (performance.now() >= deadline) {
      await yieldMap();
      deadline = performance.now() + 16;
    }
  }
}
