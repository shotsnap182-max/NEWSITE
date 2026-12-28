import type { Service } from '@/types';

export const services: Service[] = [
  {
    id: 'pvc-studio',
    title: 'PVC Card Studio',
    description:
      'Prepare front and back PVC ID cards locally with CR80 presets, cropping, rotation, and image adjustments.',
    longDescription:
      'Prepare standard CR80 (85.6 × 54 mm) or custom-sized plastic cards in your browser. Upload front and back images independently, check source resolution, crop, rotate, flip, and fine-tune brightness, contrast, and sharpness. A4 sheet layout and PDF export are planned for the next step.',
    icon: 'CreditCard',
    path: '/pvc-studio',
    status: 'available',
    features: [
      'Standard CR80 and custom card sizing (mm, cm, in)',
      'Independent front and back image editing',
      'Interactive crop, rotate, flip, and adjustments',
      'Local browser-only processing with undo/redo',
    ],
  },
  {
    id: 'passport-photo',
    title: 'Passport Photo Studio',
    description:
      'Will help you resize portraits to official passport and visa specifications with correct head measurements.',
    longDescription:
      'Designed to support creating passport and visa photos for a range of country specifications. Planned capabilities include cropping with head-size guides, matching the required millimetre dimensions, and exporting single prints or multi-copy sheets.',
    icon: 'UserSquare',
    path: '/passport-photo',
    status: 'coming-soon',
    features: [
      '35 × 45 mm, 2 × 2 inch and more presets',
      'Head measurement and alignment guides',
      'Background replacement preview',
      'Multi-copy 4 × 6 inch sheet export',
    ],
  },
  {
    id: 'document-scanner',
    title: 'Document Scanner',
    description:
      'Will help you turn phone camera shots into clean, straightened, high-contrast scanned documents.',
    longDescription:
      'Planned capabilities include scanning documents with your phone camera: edge detection to straighten the page, contrast enhancement for a clean white background, and combining results into a multi-page PDF.',
    icon: 'ScanLine',
    path: '/document-scanner',
    status: 'coming-soon',
    features: [
      'Automatic edge detection and cropping',
      'Perspective straightening',
      'Grayscale and high-contrast modes',
      'Multi-page document assembly',
    ],
  },
  {
    id: 'photo-editor',
    title: 'Photo Editing Studio',
    description:
      'Will help you resize, crop and retouch photos to exact print dimensions with a print-size preview.',
    longDescription:
      'A planned photo editor for print work, designed to support cropping to exact aspect ratios, resizing with DPI-aware output, and previewing how the photo will appear on paper at real physical size.',
    icon: 'ImagePlus',
    path: '/photo-editor',
    status: 'coming-soon',
    features: [
      'Aspect-ratio crop presets',
      'DPI-aware resizing',
      'Brightness, contrast and saturation',
      'Real print-size preview ruler',
    ],
  },
  {
    id: 'pdf-tools',
    title: 'PDF Tools',
    description:
      'Will help you merge, split, compress and reorder PDF pages, or convert images into a single PDF.',
    longDescription:
      'Planned capabilities for finishing a print job: merging several PDFs, extracting or reordering pages, compressing large scans, and converting photo sets into one print-ready PDF file.',
    icon: 'FileText',
    path: '/pdf-tools',
    status: 'coming-soon',
    features: [
      'Merge multiple PDFs',
      'Split and extract page ranges',
      'Image to PDF conversion',
      'Page reorder and rotate',
    ],
  },
  {
    id: 'print-layout',
    title: 'Print Layout Studio',
    description:
      'Will help you arrange photos and cards on standard paper sheets for clean cut-and-print output.',
    longDescription:
      'Designed to support building print sheets on A4, Letter, 4×6 and custom paper sizes. Planned capabilities include snapping photos and cards into grids, adjusting gutters and margins, and previewing the sheet before sending it to print.',
    icon: 'LayoutGrid',
    path: '/print-layout',
    status: 'coming-soon',
    features: [
      'A4, Letter and 4×6 sheet presets',
      'Grid, gutter and margin controls',
      'Snap-to-grid arrangement',
      'Sheet-level print preview',
    ],
  },
];
