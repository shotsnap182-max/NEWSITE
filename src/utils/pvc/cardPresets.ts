import type { CardPreset } from '@/types/pvc';

/**
 * Preset dimensions are intentionally configurable data, not scattered
 * hardcoded values. Several official Indian cards are commonly printed on
 * CR80 (credit-card) stock, but sizes can vary by issuer — every preset
 * carries a note, and an administrator will be able to update the values in
 * a future phase. Users should verify against their physical card.
 */
export const cardPresets: CardPreset[] = [
  {
    id: 'aadhaar',
    name: 'Aadhaar Card',
    description: 'Aadhaar PVC print preparation from your genuine card image.',
    dimensions: { widthMm: 85.6, heightMm: 54 },
    dimensionsNote:
      'Default 85.6 × 54 mm (CR80) is commonly used for Aadhaar PVC prints, but verify against your physical card. Dimensions are configurable and can be updated by an administrator in a future phase.',
  },
  {
    id: 'voter-id',
    name: 'Voter ID',
    description: 'EPIC Voter ID PVC print preparation from your genuine card image.',
    dimensions: { widthMm: 85.6, heightMm: 54 },
    dimensionsNote:
      'Default 85.6 × 54 mm (CR80) is commonly used for Voter ID PVC prints, but verify against your physical card. Dimensions are configurable and can be updated by an administrator in a future phase.',
  },
  {
    id: 'pan',
    name: 'PAN Card',
    description: 'PAN card PVC print preparation from your genuine card image.',
    dimensions: { widthMm: 85.6, heightMm: 54 },
    dimensionsNote:
      'Default 85.6 × 54 mm (CR80) is commonly used for PAN PVC prints, but verify against your physical card. Dimensions are configurable and can be updated by an administrator in a future phase.',
  },
  {
    id: 'driving-licence',
    name: 'Driving Licence',
    description: 'Driving licence PVC print preparation from your genuine card image.',
    dimensions: { widthMm: 85.6, heightMm: 54 },
    dimensionsNote:
      'Default 85.6 × 54 mm (CR80) is commonly used for driving licence PVC prints, but sizes can vary by state and issuer. Verify against your physical card. Dimensions are configurable and can be updated by an administrator in a future phase.',
  },
  {
    id: 'ayushman',
    name: 'Ayushman Bharat / PM-JAY',
    description: 'Ayushman Bharat PM-JAY card PVC print preparation from your genuine card image.',
    dimensions: { widthMm: 85.6, heightMm: 54 },
    dimensionsNote:
      'Default 85.6 × 54 mm (CR80) is commonly used for PM-JAY PVC prints, but verify against your physical card. Dimensions are configurable and can be updated by an administrator in a future phase.',
  },
  {
    id: 'abha',
    name: 'ABHA Card',
    description: 'ABHA (Ayushman Bharat Health Account) card PVC print preparation from your genuine card image.',
    dimensions: { widthMm: 85.6, heightMm: 54 },
    dimensionsNote:
      'Default 85.6 × 54 mm (CR80) is commonly used for ABHA PVC prints, but verify against your physical card. Dimensions are configurable and can be updated by an administrator in a future phase.',
  },
  {
    id: 'custom',
    name: 'Custom ID Card',
    description: 'Any custom card size — set your own width and height.',
    dimensions: { widthMm: 85.6, heightMm: 54 },
    dimensionsNote:
      'Enter the exact dimensions of your card stock. Use the same unit system as your printer paper settings.',
    custom: true,
  },
];

export function getPresetById(id: string): CardPreset {
  return cardPresets.find((p) => p.id === id) ?? cardPresets[cardPresets.length - 1];
}

/** Validate custom or preset card dimensions (canonical millimetres). */
export function validateCardDimensions(dimensions: { widthMm: number; heightMm: number }): string | null {
  if (
    !Number.isFinite(dimensions.widthMm) ||
    !Number.isFinite(dimensions.heightMm) ||
    dimensions.widthMm <= 0 ||
    dimensions.heightMm <= 0
  ) {
    return 'Card width and height must be positive finite numbers.';
  }
  return null;
}
