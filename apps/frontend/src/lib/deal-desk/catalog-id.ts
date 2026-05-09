/**
 * Catalog id, lifted out of catalog.tsx (which is "use client") so server
 * code (API routes building createSurface messages) can import it without
 * pulling React/A2UI deps that fail to evaluate server-side.
 */
export const DEAL_DESK_CATALOG_ID = "deal-desk-v1";
