export interface TestimonialItem {
  id: string;
  quote: string;
  clientName: string;
  projectInfo: string;
  location: string;
}

// Placeholder testimonials — replace with verified client quotes before publishing.
export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'review-1',
    quote:
      'Seeing our entire Kochi villa in 3D before breaking a single tile gave us complete peace of mind. When we walked in on handover day, the living room wood tones and warm lighting matched the renders down to the smallest brass trim.',
    clientName: 'Ananya & Vivek Menon',
    projectInfo: '3,400 sq.ft Residential Turnkey (Placeholder Review)',
    location: 'Panampilly Nagar, Kochi',
  },
  {
    id: 'review-2',
    quote:
      'We engaged Arka 3D Design for space planning, modular kitchen engineering, and 3D visualization while renovating our family home. Their transparent BOQ saved us months of back-and-forth with contractors.',
    clientName: 'Dr. Ramesh Nair',
    projectInfo: 'Modular Kitchen & Suite Redesign (Placeholder Review)',
    location: 'Kowdiar, Thiruvananthapuram',
  },
  {
    id: 'review-3',
    quote:
      'Our boutique showroom needed calm luxury without overwhelming the merchandise. Arka’s 3D lighting studies helped us finalize display niches in days and hit our launch timeline effortlessly.',
    clientName: 'Shruti Varghese',
    projectInfo: 'Flagship Retail Boutique (Placeholder Review)',
    location: 'Fort Kochi, Kerala',
  },
];
