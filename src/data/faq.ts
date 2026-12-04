export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQS: FaqItem[] = [
  {
    id: 'faq-accuracy',
    question: 'How close will the finished interior look to the 3D renders?',
    answer:
      'Our 3D visualizations are built using actual furniture dimensions, calibrated color temperatures, and real-world veneer, stone, and laminate textures—never generic stock blocks. When paired with our Turnkey Execution or GFC drawings, the completed room closely mirrors the approved 3D views.',
  },
  {
    id: 'faq-3d-only',
    question: 'Can we hire Arka 3D Design only for 3D visualization and space planning?',
    answer:
      'Yes. Many homeowners, NRIs, and architects engage us exclusively for our 3D Design Package—receiving 2D space plans, photorealistic 3D renders, material specifications, and working GFC drawings that their local contractor can build from seamlessly.',
  },
  {
    id: 'faq-kerala-locations',
    question: 'Do you take projects across Kerala or only in Kochi?',
    answer:
      'While our studio is based in Kochi, we consult and execute residential and commercial projects across Ernakulam, Thiruvananthapuram, Thrissur, Kozhikode, Kottayam, and Kannur, and support NRI clients worldwide through structured video walkthroughs.',
  },
  {
    id: 'faq-timeline',
    question: 'How long does a typical 3D design and turnkey execution take?',
    answer:
      'Space planning and photorealistic 3D visualization typically take 3 to 4 weeks depending on home size and revision rounds. Full turnkey execution for a 3BHK apartment generally takes 8 to 12 weeks from drawing sign-off.',
  },
  {
    id: 'faq-modular',
    question: 'Do you design custom modular kitchens and wardrobes for humid weather?',
    answer:
      'Absolutely. For Kerala’s monsoon climate, we specify Boiling Water Proof (BWP) marine-grade plywood in wet zones, moisture-sealed edge banding, and soft-close branded hardware, custom-fitted to your wall geometry.',
  },
  {
    id: 'faq-pricing',
    question: 'How does pricing and payment scheduling work?',
    answer:
      'After the initial consultation and floor plan review, we share an itemized BOQ detailing every material grade, square footage, and finish. Turnkey builds follow transparent milestone-linked payments tied to verified progress on site.',
  },
];
