export interface ProcessStep {
  step: string;
  title: string;
  duration: string;
  description: string;
  deliverable: string;
}

export const PROCESS_STEPS: ProcessStep[] = [
  {
    step: '01',
    title: 'Consultation',
    duration: 'Week 1',
    description:
      'We inspect your site or floor plan, understand how your family or team lives and works, and align on scope, Vastu preferences, and target budget.',
    deliverable: 'Project Brief & Site Audit',
  },
  {
    step: '02',
    title: 'Concept & Moodboard',
    duration: 'Week 2',
    description:
      'Space planning meets tactile curation—optimized furniture zoning paired with curated timber, stone, fabric, and hardware moodboards.',
    deliverable: '2D Layout + Material Palette',
  },
  {
    step: '03',
    title: '3D Visualization',
    duration: 'Weeks 3–4',
    description:
      'Our studio builds photorealistic 3D views of every key room with true lighting and finishes, refining details together until it feels effortless.',
    deliverable: 'Approved 4K 3D Renders',
  },
  {
    step: '04',
    title: 'Execution',
    duration: 'Weeks 5–12',
    description:
      'Detailed GFC working drawings guide our factory modular teams and master craftspeople with regular site quality inspections and weekly updates.',
    deliverable: 'Working Drawings & Build',
  },
  {
    step: '05',
    title: 'Handover',
    duration: 'Final Week',
    description:
      'Deep cleaning, lighting calibration, soft styling, and a thorough snag-free walkthrough—so what you saw in 3D is what you step into.',
    deliverable: 'Ready-to-Live Keys & Care Guide',
  },
];

export interface WhyChoosePoint {
  number: string;
  title: string;
  description: string;
}

export const WHY_CHOOSE_POINTS: WhyChoosePoint[] = [
  {
    number: '01',
    title: 'See It Before You Build It',
    description:
      'Eliminate guesswork and mid-build regrets. Approve exact veneers, tile grout tones, and evening lighting inside true-scale 3D renders.',
  },
  {
    number: '02',
    title: 'Transparent Itemized Pricing',
    description:
      'Every project comes with a clear line-by-line BOQ specifying material brands, ply grades, and hardware—with zero hidden markups.',
  },
  {
    number: '03',
    title: 'Built for Kerala’s Climate',
    description:
      'From BWP marine-grade plywood to breathable lime finishes and moisture-resistant laminates, materials are curated for monsoon longevity.',
  },
  {
    number: '04',
    title: 'On-Time Milestone Delivery',
    description:
      'Structured Gantt schedules, pre-ordered long-lead fixtures, and proactive site coordination keep your handover date dependable.',
  },
  {
    number: '05',
    title: 'Dedicated Design Lead',
    description:
      'Work directly with a senior interior architect and 3D visualizer from the first discovery sketch through final styling.',
  },
  {
    number: '06',
    title: 'Precision Modular Craft',
    description:
      'Factory-engineered modular kitchens and wardrobes seamlessly integrated with bespoke local woodworking for crisp, enduring joinery.',
  },
];
