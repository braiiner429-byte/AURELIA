const validSurfaces = new Set(['published', 'draft', 'demo']);

/** Visibility requires an explicit enablement from the caller's authoritative source. */
export function shouldShowPlay({ surface, enabled }) {
  return validSurfaces.has(surface) && enabled === true;
}
