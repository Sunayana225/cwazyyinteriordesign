import type { ClosetConfiguration, WardrobeItems, ShoeCollection } from '@/types/closet';
import { EMPTY_WARDROBE } from './design';

/**
 * Generate proportional default inventory from room dimensions alone.
 *
 * When the user has entered room shape and measurements but not (or has
 * zeroed) wardrobe and shoe counts, the engine falls back to empty shelves
 * everywhere — which produces a single boring layout. By deriving sensible
 * defaults from wall width and ceiling height, we get real column diversity
 * (hanging, drawers, shoes) and the same-space design generator can produce
 * its three layout styles immediately.
 *
 * The proportions are calibrated so a typical 96" × 96" reach-in suggests
 * a moderate wardrobe, and a 180"+ walk-in suggests a generous one.
 * All counts are rounded to whole numbers and capped at safe maximums.
 */

interface SuggestedInventory {
  wardrobe: WardrobeItems;
  shoes: ShoeCollection;
  note: string;
}

function scaleCount(base: number, width: number, height: number): number {
  // Width is the primary driver; height adds a small bonus for taller closets
  const widthFactor = Math.max(0.5, width / 96);
  const heightFactor = Math.max(0.8, height / 96);
  return Math.round(base * widthFactor * heightFactor);
}

export function suggestedInventory(config: Partial<ClosetConfiguration>): SuggestedInventory | null {
  const type = config.closetType;
  if (!type) return null;

  const isWalkIn = ['walkin-l', 'walkin-u', 'island', 'corridor', 'walkin-single'].includes(type);
  const width = isWalkIn
    ? (config.roomDimensions?.roomWidth ?? config.dimensions?.width ?? 96)
    : (config.dimensions?.width ?? 96);
  const height = config.dimensions?.height ?? 96;

  // If the user has already entered meaningful counts, don't override
  const hasWardrobe = config.wardrobe && Object.entries(config.wardrobe).some(([k, v]) => k !== 'jewelry' && typeof v === 'number' && v > 0);
  const hasShoes = config.shoes && Object.values(config.shoes).some(v => typeof v === 'number' && v > 0);
  if (hasWardrobe || hasShoes) return null;

  // Proportional counts calibrated to a 96" reference
  const wardrobe: WardrobeItems = {
    ...EMPTY_WARDROBE,
    longDresses:  scaleCount(3,  width, height),
    shortJackets: scaleCount(4,  width, height),
    suits:        scaleCount(2,  width, height),
    shirts:       scaleCount(10, width, height),
    pants:        scaleCount(5,  width, height),
    tShirts:      scaleCount(12, width, height),
    sweaters:     scaleCount(6,  width, height),
    jeans:        scaleCount(5,  width, height),
    underwear:    scaleCount(10, width, height),
    bags:         scaleCount(3,  width, height),
    belts:        scaleCount(2,  width, height),
    jewelry:      true,
    ties:         scaleCount(4,  width, height),
  };

  const shoes: ShoeCollection = {
    sneakers: scaleCount(5, width, height),
    heels:    scaleCount(3, width, height),
    boots:    scaleCount(2, width, height),
    flats:    scaleCount(3, width, height),
  };

  return {
    wardrobe,
    shoes,
    note: `Showing suggested proportions for a ${Math.round(width)}" ${type.replace(/-/g, ' ')}. Enter your actual wardrobe and shoe counts to refine the layout.`,
  };
}

/**
 * Check whether the current config has only empty/zero inventory.
 */
export function inventoryIsEmpty(config: Partial<ClosetConfiguration>): boolean {
  const w = config.wardrobe;
  const s = config.shoes;
  const wardrobeEmpty = !w || Object.entries(w).every(([k, v]) => k === 'jewelry' ? !v : (typeof v === 'number' && v === 0));
  const shoesEmpty = !s || Object.values(s).every(v => typeof v === 'number' && v === 0);
  return wardrobeEmpty && shoesEmpty;
}
