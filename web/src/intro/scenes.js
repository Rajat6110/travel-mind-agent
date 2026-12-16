// The intro film: one journey across India, one location per scene.
// `leg` is how you got here, and each cut matches it: flights get the aeroplane,
// trains get the rail sweep, the porthole is the view on approach.
export const SCENES = [
  { key: 'ladakh', image: '/intro/ladakh.webp', name: 'Ladakh', sub: 'Pangong Tso, 4,225 m up', meta: 'Ladakh, the high desert', mode: 'flight', leg: '1.5 h flight from Delhi', transition: 'flight', pan: [2, 0.5] },
  { key: 'manali', image: '/intro/manali.webp', name: 'Manali', sub: 'Paragliding over Solang Valley', meta: 'Himachal Pradesh, 2,050 m', mode: 'taxi', leg: 'Two days down the Manali–Leh highway', transition: 'wipe', pan: [-2, -1.5] },
  { key: 'agra', image: '/intro/agra.webp', name: 'Agra', sub: 'The Taj Mahal', meta: 'Uttar Pradesh, 170 m', mode: 'train', leg: 'Overnight to Delhi, then the Gatimaan Express', transition: 'rail', pan: [-2, 1] },
  { key: 'jaipur', image: '/intro/jaipur.webp', name: 'Jaipur', sub: 'Hawa Mahal, the Palace of Winds', meta: 'Rajasthan, 431 m', mode: 'train', leg: '4.5 h by train', transition: 'blinds', pan: [2, -1] },
  { key: 'udaipur', image: '/intro/udaipur.webp', name: 'Udaipur', sub: 'City Palace on Lake Pichola', meta: 'Rajasthan, 598 m', mode: 'train', leg: '7.5 h on the Chetak Express', transition: 'rail', pan: [-1.5, -1] },
  { key: 'varanasi', image: '/intro/varanasi.webp', name: 'Varanasi', sub: 'The ghats after dark', meta: 'Uttar Pradesh, 81 m', mode: 'flight', leg: '3.5 h by air via Delhi', transition: 'window', pan: [1.5, 1] },
  { key: 'goa', image: '/intro/goa.webp', name: 'Goa', sub: 'Palolem beach', meta: 'Goa, sea level', mode: 'flight', leg: '4.5 h by air', transition: 'flight', pan: [1.5, -1] },
  { key: 'munnar', image: '/intro/munnar.webp', name: 'Munnar', sub: 'Tea hills of the Western Ghats', meta: 'Kerala, 1,532 m', mode: 'train', leg: 'Konkan coast by rail, then the ghat road', transition: 'iris', pan: [-1.5, 1] },
];

export const TIMING = {
  opener: 1500, // title card before the first location
  scene: 1850, // each location holds for this long before the next cut begins
  cut: 1000, // transition length
  end: 3400, // closing logo card
};

// Map app destination ids to intro photos, so the planner can reuse them.
export const PHOTOS = { LEH: '/intro/ladakh.webp', MNL: '/intro/manali.webp', AGR: '/intro/agra.webp', JAI: '/intro/jaipur.webp', UDR: '/intro/udaipur.webp', VNS: '/intro/varanasi.webp', GOI: '/intro/goa.webp', MNR: '/intro/munnar.webp' };
