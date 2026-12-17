/* =====================================================================
   INIT HERO JOURNEY  — wrapper mỏng gọi initDestinationFrames({ mode: 'hero' })
   Không nhân đôi logic giữa Hero và Destination Page.
   ===================================================================== */
import { initDestinationFrames } from './destination-frames.js';

export { initDestinationFrames };

export function initHeroJourney(options = {}) {
  return initDestinationFrames({ ...options, mode: 'hero' });
}
