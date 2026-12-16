// The intro film: a journey across India, one location per scene.
// `leg` is how you got here; transitions alternate so each cut feels different.
export const SCENES = [
  { key: 'agra', image: '/intro/agra.webp', name: 'Agra', sub: 'The Taj Mahal', meta: 'Uttar Pradesh, 170 m', mode: 'train', leg: '2.5 h from Delhi by Gatimaan Express', transition: 'wipe', pan: [-2, 1] },
  { key: 'jaipur', image: '/intro/jaipur.webp', name: 'Jaipur', sub: 'Hawa Mahal, the Palace of Winds', meta: 'Rajasthan, 431 m', mode: 'train', leg: '4.5 h by train', transition: 'blinds', pan: [2, -1] },
  { key: 'udaipur', image: '/intro/udaipur.webp', name: 'Udaipur', sub: 'City Palace on Lake Pichola', meta: 'Rajasthan, 598 m', mode: 'train', leg: '7.5 h on the Chetak Express', transition: 'iris', pan: [-1.5, -1] },
  { key: 'varanasi', image: '/intro/varanasi.webp', name: 'Varanasi', sub: 'The ghats after dark', meta: 'Uttar Pradesh, 81 m', mode: 'flight', leg: '3.5 h by air via Delhi', transition: 'wipe', pan: [1.5, 1] },
  { key: 'manali', image: '/intro/manali.webp', name: 'Manali', sub: 'Paragliding over Solang Valley', meta: 'Himachal Pradesh, 2,050 m', mode: 'bus', leg: '13 h overnight Volvo', transition: 'rise', pan: [-2, -1.5] },
  { key: 'ladakh', image: '/intro/ladakh.webp', name: 'Ladakh', sub: 'Pangong Tso, 4,225 m up', meta: 'Two days over the high passes', mode: 'taxi', leg: 'Manali–Leh highway, open Jun to Sep', transition: 'blinds', pan: [2, 0.5] },
  { key: 'munnar', image: '/intro/munnar.webp', name: 'Munnar', sub: 'Tea hills of the Western Ghats', meta: 'Kerala, 1,532 m', mode: 'flight', leg: '3 h by air, then the ghat road', transition: 'iris', pan: [-1.5, 1] },
  { key: 'goa', image: '/intro/goa.webp', name: 'Goa', sub: 'Palolem beach', meta: 'Goa, sea level', mode: 'train', leg: '14 h along the Konkan coast', transition: 'wipe', pan: [1.5, -1] },
];

export const TIMING = {
  opener: 1300, // title card before the first location
  scene: 1750, // each location holds for this long before the next cut begins
  cut: 750, // transition length
  end: 3000, // closing logo card
};
