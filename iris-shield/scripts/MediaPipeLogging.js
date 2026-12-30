// Emscripten sends every line from native stderr to console.error by default.
// Keep this function self-contained: it runs in both the page and the hand worker.
export function logMediaPipeLine(line) {
  const message = String(line).trimStart();
  if (/^(?:INFO:|I\d{4}\s)/.test(message)) console.debug(line);
  else if (/^(?:WARNING:|W\d{4}\s)/.test(message)) console.warn(line);
  else console.error(line);
}

export function configureMediaPipeLogging(loader) {
  const init = 'var Module = moduleArg;';
  if (!loader.includes(init) || !loader.includes('Module["printErr"]')) {
    throw new Error('Check the MediaPipe loader printErr hook after upgrading tasks-vision');
  }
  return loader.replace(init, () => init + '\n    Module["printErr"] ??= ' + logMediaPipeLine.toString() + ';');
}
