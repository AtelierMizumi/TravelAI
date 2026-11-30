import { initDestinationFrames } from './destination-frames.js';

export { initDestinationFrames };
export function initHeroJourney(options = {}) {
  return initDestinationFrames({ ...options, mode: options.mode || 'hero' });
}
