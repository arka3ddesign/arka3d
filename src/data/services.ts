export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  description: string;
  highlights: string[];
  iconName:
    | 'Compass'
    | 'Box'
    | 'LayoutGrid'
    | 'Home'
    | 'Building2'
    | 'KeyRound';
}

export const SERVICES: ServiceItem[] = [
  {
    id: 'consulting',
    number: '01',
    title: 'Interior Consulting',
    description:
      'Strategic design guidance covering spatial potential, material durability for Kerala’s tropical climate, lighting balance, and realistic budget roadmaps.',
    highlights: ['Site & plan evaluation', 'Material & finish advisory', 'Budget feasibility'],
    iconName: 'Compass',
  },
  {
    id: 'visualization',
    number: '02',
    title: '3D Visualization',
    description:
      'Photorealistic 3D interior renders, daylight simulations, and camera walkthroughs so every proportion, veneer grain, and light fixture is approved before work begins.',
    highlights: ['Photoreal 4K stills', 'Day & warm-evening lighting', 'Material swap previews'],
    iconName: 'Box',
  },
  {
    id: 'space-planning',
    number: '03',
    title: 'Space Planning',
    description:
      'Ergonomic circulation, Vastu-considerate zoning, and millimeter-accurate furniture layouts that maximize natural ventilation and usable square footage.',
    highlights: ['2D & 3D zoning', 'Electrical & lighting maps', 'Vastu-aligned layouts'],
    iconName: 'LayoutGrid',
  },
  {
    id: 'residential',
    number: '04',
    title: 'Residential Design',
    description:
      'Calm, tactile interiors for villas, apartments, and heritage homes—including custom modular kitchens, seamless wardrobes, and bespoke timber joinery.',
    highlights: ['Modular kitchens & wardrobes', 'Living & bedroom suites', 'Custom carpentry details'],
    iconName: 'Home',
  },
  {
    id: 'commercial',
    number: '05',
    title: 'Commercial Design',
    description:
      'Purpose-built corporate offices, architectural studios, boutique hospitality lounges, and flagship retail stores calibrated for brand clarity and customer flow.',
    highlights: ['Executive & studio offices', 'Boutique retail spaces', 'Acoustic & brand zoning'],
    iconName: 'Building2',
  },
  {
    id: 'turnkey',
    number: '06',
    title: 'Turnkey Execution',
    description:
      'Complete site delivery from working GFC drawings and curated vendor sourcing to quality supervision, modular installation, and final styled handover.',
    highlights: ['Single-point accountability', 'Milestone-tracked build', 'Final styling & handover'],
    iconName: 'KeyRound',
  },
];
