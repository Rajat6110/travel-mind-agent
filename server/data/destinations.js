// Curated destination knowledge base used by the research and scheduling tools.
// Costs are indicative 2026 INR figures; climate values are long-run monthly normals
// used whenever a live forecast is not available (trip dates beyond 16 days, or offline).

// Monthly normals, Jan..Dec: [avg high °C, avg low °C, rainfall mm]
export const CLIMATE_PROFILES = {
  northPlains: [[21, 8, 19], [24, 11, 20], [30, 16, 15], [36, 22, 10], [40, 26, 25], [39, 28, 70], [35, 27, 210], [34, 27, 250], [34, 25, 125], [33, 19, 15], [28, 13, 5], [23, 9, 8]],
  gangetic: [[22, 9, 18], [26, 12, 18], [32, 17, 8], [38, 22, 5], [40, 27, 10], [38, 28, 100], [33, 27, 290], [32, 26, 300], [32, 25, 220], [32, 21, 40], [29, 14, 5], [24, 10, 5]],
  himalayanHills: [[9, -2, 110], [10, -1, 140], [15, 3, 160], [20, 7, 100], [24, 10, 80], [27, 13, 90], [25, 16, 200], [25, 16, 180], [24, 12, 110], [21, 6, 30], [16, 1, 20], [12, -1, 50]],
  highDesert: [[-3, -14, 10], [1, -12, 8], [6, -6, 10], [12, -1, 6], [17, 3, 6], [21, 7, 4], [25, 10, 15], [24, 10, 15], [21, 5, 8], [14, -1, 4], [7, -7, 3], [1, -11, 6]],
  kashmir: [[7, -2, 60], [9, 0, 80], [15, 4, 110], [20, 8, 95], [25, 11, 70], [29, 15, 40], [31, 18, 60], [30, 18, 65], [28, 13, 30], [23, 6, 25], [15, 0, 20], [9, -2, 40]],
  rajasthan: [[23, 9, 7], [26, 12, 8], [32, 17, 5], [37, 22, 4], [40, 26, 12], [38, 27, 60], [33, 26, 200], [31, 25, 200], [33, 24, 70], [33, 19, 10], [29, 13, 3], [24, 9, 2]],
  westCoast: [[31, 19, 0], [31, 20, 0], [32, 23, 0], [33, 25, 1], [33, 27, 15], [32, 26, 550], [30, 25, 850], [29, 25, 550], [30, 25, 320], [33, 24, 80], [33, 22, 15], [32, 20, 4]],
  deccan: [[27, 16, 3], [30, 17, 8], [32, 20, 10], [34, 21, 45], [33, 21, 115], [29, 20, 100], [28, 19, 110], [28, 19, 140], [28, 19, 200], [28, 19, 180], [27, 18, 60], [26, 16, 20]],
  kerala: [[31, 23, 20], [32, 24, 30], [33, 25, 40], [33, 26, 120], [32, 26, 270], [29, 24, 700], [29, 24, 600], [29, 24, 400], [30, 24, 300], [30, 24, 330], [31, 24, 170], [31, 23, 40]],
  westernGhats: [[22, 10, 20], [23, 11, 25], [25, 13, 40], [25, 14, 110], [24, 15, 180], [21, 15, 500], [20, 15, 600], [20, 15, 400], [21, 14, 250], [21, 14, 300], [21, 13, 150], [21, 11, 50]],
  easternHills: [[10, 3, 15], [11, 4, 25], [15, 8, 45], [18, 11, 100], [19, 13, 220], [20, 15, 550], [20, 16, 700], [20, 16, 550], [20, 15, 430], [19, 12, 120], [15, 8, 15], [12, 5, 5]],
  eastPlains: [[26, 14, 15], [29, 17, 25], [34, 22, 35], [36, 25, 50], [36, 26, 130], [34, 27, 280], [32, 26, 370], [32, 26, 340], [32, 26, 300], [32, 24, 150], [30, 19, 20], [27, 15, 5]],
  eastCoast: [[27, 16, 10], [29, 19, 20], [32, 23, 20], [33, 26, 20], [33, 27, 60], [32, 27, 220], [31, 26, 320], [31, 26, 330], [31, 26, 280], [31, 24, 180], [29, 20, 40], [27, 17, 5]],
  tamilNadu: [[30, 21, 15], [33, 22, 10], [36, 23, 15], [37, 25, 50], [38, 26, 60], [37, 26, 40], [36, 26, 50], [36, 25, 100], [35, 24, 120], [33, 24, 190], [31, 23, 160], [30, 22, 60]],
};

// stay: per room-night by tier; food/local/activities: per person per day
const c = (budget, comfort, luxury, food, local, activities) => ({
  stay: { budget, comfort, luxury },
  food,
  local,
  activities,
});

// Attraction helpers. A plain string is a flexible daytime activity.
// slot: 'morning' (dawn, before 9), 'day', 'evening' (sunset onwards), 'full' (takes the whole day)
// indoor: fine in rain; strenuous: not on the first day at altitude or in heavy weather
// closed: weekdays it is shut (0 = Sunday ... 6 = Saturday); months: only runs in these months
const morning = (name, extra = {}) => ({ name, slot: 'morning', ...extra });
const evening = (name, extra = {}) => ({ name, slot: 'evening', ...extra });
const full = (name, extra = {}) => ({ name, slot: 'full', ...extra });
const day = (name, extra = {}) => ({ name, slot: 'day', ...extra });

export const KINDS = {
  city: 'Cities',
  heritage: 'Heritage',
  hills: 'Hills and mountains',
  trek: 'Treks',
  temple: 'Temples and pilgrimage',
  coast: 'Beaches and backwaters',
  transit: 'Transit',
};

export const DESTINATIONS = {
  DEL: {
    id: 'DEL', name: 'Delhi', region: 'Delhi NCR', lat: 28.6139, lon: 77.209, altitude: 216, kind: ['city', 'heritage'],
    climate: 'northPlains', bestMonths: [10, 11, 12, 1, 2, 3], minDays: 1, idealDays: 2,
    costs: c(1500, 4500, 14000, 700, 400, 500),
    attractions: [morning('Humayun’s Tomb at opening time'), day('Old Delhi food walk through Chandni Chowk'), day('Qutub Minar complex'), day('National Museum', { indoor: true, closed: [1] }), day('Lodhi Garden and Khan Market'), evening('India Gate and Kartavya Path at dusk')],
    leisure: 'Hauz Khas village cafés or a Dilli Haat crafts browse',
    notes: 'Major rail and air hub. Winter mornings bring dense fog that delays trains and flights.',
  },
  CHD: {
    id: 'CHD', name: 'Chandigarh', region: 'Punjab & Haryana', lat: 30.7333, lon: 76.7794, altitude: 321, kind: ['city'],
    climate: 'northPlains', tempOffset: -1, bestMonths: [10, 11, 2, 3], minDays: 1, idealDays: 1,
    costs: c(1400, 4000, 10000, 600, 350, 300),
    attractions: [day('Nek Chand Rock Garden'), evening('Sukhna Lake promenade'), day('Capitol Complex tour', { closed: [0] }), day('Rose Garden')],
    leisure: 'Sector 17 plaza and a Punjabi dhaba dinner',
    notes: 'Gateway to Himachal; frequent buses into the hills.',
  },
  SML: {
    id: 'SML', name: 'Shimla', region: 'Himachal Pradesh', lat: 31.1048, lon: 77.1734, altitude: 2205, kind: ['hills', 'heritage'],
    climate: 'himalayanHills', tempOffset: 1, bestMonths: [3, 4, 5, 6, 9, 10, 11], minDays: 1, idealDays: 2,
    costs: c(1600, 4500, 12000, 650, 400, 400),
    attractions: [evening('The Ridge and Mall Road'), morning('Jakhu Temple hike', { strenuous: true }), full('Kufri and Mashobra day trip'), day('Christ Church and Viceregal Lodge', { indoor: true, closed: [1] })],
    leisure: 'Lakkar Bazaar woodcraft and tea at Indian Coffee House',
    notes: 'Snowfall in January can block upper roads for a day or two.',
  },
  MNL: {
    id: 'MNL', name: 'Manali', region: 'Himachal Pradesh', lat: 32.2432, lon: 77.1892, altitude: 2050, kind: ['hills'],
    climate: 'himalayanHills', bestMonths: [3, 4, 5, 6, 9, 10], minDays: 2, idealDays: 3,
    costs: c(1500, 4200, 13000, 650, 500, 700),
    attractions: [day('Old Manali cafés and Hadimba Temple'), day('Solang Valley paragliding'), morning('Jogini Falls hike', { strenuous: true }), day('Sethan village hike', { strenuous: true }), full('Atal Tunnel and Sissu', { months: [3, 4, 5, 6, 7, 8, 9, 10, 11] }), day('Naggar Castle and Roerich Gallery', { indoor: true, closed: [1] })],
    leisure: 'Vashisht hot springs and an unhurried café afternoon',
    notes: 'Base for the Manali–Leh highway and Rohtang Pass (permit needed).',
  },
  LEH: {
    id: 'LEH', name: 'Leh', region: 'Ladakh', lat: 34.1526, lon: 77.5771, altitude: 3500, kind: ['hills'],
    climate: 'highDesert', bestMonths: [6, 7, 8, 9], minDays: 3, idealDays: 5,
    costs: c(1800, 5000, 15000, 750, 900, 1200),
    attractions: [evening('Shanti Stupa sunset'), day('Leh Palace and old town'), morning('Thiksey Monastery morning prayers'), full('Nubra Valley via Khardung La, 5,359 m', { strenuous: true }), full('Pangong Tso via Chang La', { strenuous: true }), day('Magnetic Hill and the Indus–Zanskar sangam')],
    leisure: 'Leh market, a rooftop café and an early night',
    notes: 'High altitude (3,500 m). Rest at least 2 days after flying in before going higher.',
    acclimatization: true,
  },
  SXR: {
    id: 'SXR', name: 'Srinagar', region: 'Kashmir', lat: 34.0837, lon: 74.7973, altitude: 1585, kind: ['hills', 'heritage'],
    climate: 'kashmir', bestMonths: [4, 5, 6, 7, 8, 9, 10], minDays: 2, idealDays: 3,
    costs: c(1700, 4800, 14000, 700, 500, 600),
    attractions: [evening('Shikara ride on Dal Lake'), day('Mughal gardens: Nishat and Shalimar'), morning('Floating vegetable market'), day('Old city and Jamia Masjid'), full('Gulmarg gondola day trip'), full('Sonamarg meadows', { months: [4, 5, 6, 7, 8, 9, 10] })],
    leisure: 'A slow afternoon on the houseboat with kahwa',
    notes: 'Houseboat stays are a highlight. Zoji La road to Ladakh opens roughly May to November.',
  },
  RSK: {
    id: 'RSK', name: 'Rishikesh', region: 'Uttarakhand', lat: 30.0869, lon: 78.2676, altitude: 372, kind: ['temple', 'hills'],
    climate: 'northPlains', tempOffset: -1, rainFactor: 1.4, bestMonths: [2, 3, 4, 9, 10, 11], minDays: 2, idealDays: 3,
    costs: c(1000, 3500, 11000, 500, 300, 900),
    attractions: [evening('Ganga aarti at Triveni Ghat'), day('White-water rafting from Shivpuri', { strenuous: true, months: [9, 10, 11, 12, 1, 2, 3, 4, 5, 6] }), day('Lakshman Jhula and the riverside cafés'), morning('Sunrise yoga class', { indoor: true }), day('Neer Garh waterfall walk'), day('Beatles Ashram murals')],
    leisure: 'Riverside cafés in Tapovan',
    notes: 'Base for Char Dham, Chopta and Kedarkantha. Rafting pauses in the July–August monsoon.',
  },
  AGR: {
    id: 'AGR', name: 'Agra', region: 'Uttar Pradesh', lat: 27.1767, lon: 78.0081, altitude: 170, kind: ['heritage'],
    climate: 'gangetic', bestMonths: [10, 11, 12, 1, 2, 3], minDays: 1, idealDays: 1,
    costs: c(1300, 4000, 15000, 600, 400, 1300),
    attractions: [morning('Taj Mahal at sunrise', { closed: [5], key: true }), day('Agra Fort'), evening('Mehtab Bagh, the Taj across the river at sunset'), day('Fatehpur Sikri half-day')],
    leisure: 'Kinari Bazaar and a petha tasting',
    notes: 'The Taj Mahal is closed on Fridays.',
  },
  JAI: {
    id: 'JAI', name: 'Jaipur', region: 'Rajasthan', lat: 26.9124, lon: 75.7873, altitude: 431, kind: ['heritage'],
    climate: 'rajasthan', bestMonths: [10, 11, 12, 1, 2, 3], minDays: 2, idealDays: 2,
    costs: c(1400, 4500, 16000, 650, 450, 700),
    attractions: [morning('Amber Fort at opening time'), day('Hawa Mahal and the pink city bazaars'), day('City Palace and Jantar Mantar', { indoor: true }), evening('Nahargarh Fort sunset'), day('Panna Meena ka Kund stepwell'), day('Albert Hall Museum', { indoor: true })],
    leisure: 'Johari Bazaar and lassi at Lassiwala',
    notes: 'April to June days exceed 40 °C; plan outdoor sights before 10 am.',
  },
  UDR: {
    id: 'UDR', name: 'Udaipur', region: 'Rajasthan', lat: 24.5854, lon: 73.7125, altitude: 598, kind: ['heritage'],
    climate: 'rajasthan', tempOffset: -1, bestMonths: [9, 10, 11, 12, 1, 2, 3], minDays: 2, idealDays: 2,
    costs: c(1500, 5000, 20000, 650, 400, 600),
    attractions: [day('City Palace', { indoor: true }), evening('Boat on Lake Pichola at sunset'), evening('Bagore ki Haveli dance show', { indoor: true }), day('Sajjangarh Monsoon Palace'), morning('Saheliyon ki Bari gardens')],
    leisure: 'Ambrai ghat and the lanes around Jagdish Temple',
    notes: 'Lakes are fullest after the monsoon, September to November.',
  },
  VNS: {
    id: 'VNS', name: 'Varanasi', region: 'Uttar Pradesh', lat: 25.3176, lon: 82.9739, altitude: 81, kind: ['temple', 'heritage'],
    climate: 'gangetic', bestMonths: [10, 11, 12, 1, 2, 3], minDays: 2, idealDays: 2,
    costs: c(1200, 3800, 12000, 550, 350, 400),
    attractions: [morning('Dawn boat ride along the ghats'), evening('Ganga aarti at Dashashwamedh Ghat'), day('Old city lanes and Kashi Vishwanath'), day('Sarnath, where the Buddha first taught'), day('Banarasi silk weavers’ quarter', { indoor: true })],
    leisure: 'Kachori breakfast and a ghat walk from Assi to Kedar',
    notes: 'Ghats can flood in August; boat rides may be suspended.',
  },
  BOM: {
    id: 'BOM', name: 'Mumbai', region: 'Maharashtra', lat: 19.076, lon: 72.8777, altitude: 14, kind: ['city', 'coast'],
    climate: 'westCoast', bestMonths: [11, 12, 1, 2, 3], minDays: 1, idealDays: 2,
    costs: c(2200, 6500, 18000, 800, 500, 500),
    attractions: [day('Kala Ghoda and the Fort precinct'), day('Gateway of India and Colaba'), evening('Marine Drive at night'), full('Elephanta Caves by ferry', { closed: [1], months: [10, 11, 12, 1, 2, 3, 4, 5] }), day('Bandra street art')],
    leisure: 'Irani café breakfast and Crawford Market',
    notes: 'Heavy monsoon rain June–September can halt local trains.',
  },
  GOI: {
    id: 'GOI', name: 'Goa', region: 'Goa', lat: 15.4909, lon: 73.8278, altitude: 10, kind: ['coast'],
    climate: 'westCoast', bestMonths: [11, 12, 1, 2, 3], minDays: 2, idealDays: 3,
    costs: c(1500, 5000, 16000, 750, 600, 600),
    attractions: [day('Fontainhas Latin Quarter'), day('Palolem beach'), day('Old Goa churches', { indoor: true }), day('Spice plantation visit'), morning('Divar Island cycle ride'), evening('Chapora Fort sunset')],
    leisure: 'Beach shack lunch and a long swim',
    notes: 'Many beach shacks close during the monsoon (June–September).',
  },
  BLR: {
    id: 'BLR', name: 'Bengaluru', region: 'Karnataka', lat: 12.9716, lon: 77.5946, altitude: 920, kind: ['city'],
    climate: 'deccan', bestMonths: [10, 11, 12, 1, 2, 3, 4], minDays: 1, idealDays: 1,
    costs: c(1800, 5500, 15000, 700, 500, 400),
    attractions: [morning('Lalbagh Botanical Garden'), day('Cubbon Park and Vidhana Soudha'), evening('Microbrewery crawl in Indiranagar'), day('Bangalore Palace', { indoor: true })],
    leisure: 'Dosa breakfast at a Basavanagudi institution',
    notes: 'Southern air hub with pleasant weather year-round.',
  },
  COK: {
    id: 'COK', name: 'Kochi', region: 'Kerala', lat: 9.9312, lon: 76.2673, altitude: 5, kind: ['coast', 'heritage'],
    climate: 'kerala', bestMonths: [10, 11, 12, 1, 2, 3], minDays: 1, idealDays: 2,
    costs: c(1400, 4500, 14000, 600, 400, 500),
    attractions: [morning('Fort Kochi Chinese fishing nets'), day('Mattancherry spice market'), evening('Kathakali performance', { indoor: true }), day('Jew Town and Paradesi Synagogue', { closed: [5, 6] }), full('Alleppey backwater houseboat day')],
    leisure: 'Seafood lunch on Princess Street',
    notes: 'South-west monsoon (June–August) brings intense rain.',
  },
  MNR: {
    id: 'MNR', name: 'Munnar', region: 'Kerala', lat: 10.0889, lon: 77.0595, altitude: 1532, kind: ['hills'],
    climate: 'westernGhats', bestMonths: [9, 10, 11, 12, 1, 2, 3], minDays: 2, idealDays: 2,
    costs: c(1500, 4500, 13000, 600, 700, 500),
    attractions: [day('Tea estate walk and factory'), day('Eravikulam National Park', { months: [4, 5, 6, 7, 8, 9, 10, 11, 12, 1] }), day('Top Station viewpoint'), day('Mattupetty Dam'), morning('Kolukkumalai sunrise jeep', { strenuous: true })],
    leisure: 'Plantation bungalow tea and a short estate walk',
    notes: 'Ghat roads are prone to landslides in heavy monsoon rain.',
  },
  CCU: {
    id: 'CCU', name: 'Kolkata', region: 'West Bengal', lat: 22.5726, lon: 88.3639, altitude: 9, kind: ['city', 'heritage'],
    climate: 'eastPlains', bestMonths: [10, 11, 12, 1, 2], minDays: 1, idealDays: 2,
    costs: c(1300, 4200, 13000, 600, 350, 400),
    attractions: [day('Victoria Memorial', { indoor: true, closed: [1] }), day('College Street book market'), day('Kumartuli idol makers'), morning('Mullick Ghat flower market at dawn'), evening('Park Street dinner')],
    leisure: 'Tram ride and a sweet-shop crawl',
    notes: 'Gateway to Darjeeling, Sikkim and Puri.',
  },
  NJP: {
    id: 'NJP', name: 'Siliguri', region: 'West Bengal', lat: 26.7271, lon: 88.3953, altitude: 122, kind: ['transit'],
    climate: 'eastPlains', rainFactor: 1.5, bestMonths: [10, 11, 12, 1, 2, 3], minDays: 0, idealDays: 0,
    costs: c(1100, 3500, 9000, 500, 300, 0),
    attractions: [], transitOnly: true,
    notes: 'Transit hub: Bagdogra airport and New Jalpaiguri station.',
  },
  DJL: {
    id: 'DJL', name: 'Darjeeling', region: 'West Bengal', lat: 27.041, lon: 88.2663, altitude: 2045, kind: ['hills'],
    climate: 'easternHills', bestMonths: [3, 4, 5, 10, 11], minDays: 2, idealDays: 2,
    costs: c(1400, 4200, 12000, 600, 400, 500),
    attractions: [morning('Tiger Hill sunrise over Kanchenjunga'), day('Toy train joyride to Ghum'), day('Happy Valley tea estate', { closed: [0] }), day('Batasia Loop and the Japanese Peace Pagoda'), evening('Chowrasta and tea at Glenary’s')],
    leisure: 'Mall Road and momos at a family kitchen',
    notes: 'Monsoon cloud often hides the Kanchenjunga view June–September.',
  },
  GTK: {
    id: 'GTK', name: 'Gangtok', region: 'Sikkim', lat: 27.3389, lon: 88.6065, altitude: 1650, kind: ['hills'],
    climate: 'easternHills', tempOffset: 2, bestMonths: [3, 4, 5, 10, 11], minDays: 2, idealDays: 3,
    costs: c(1500, 4500, 12000, 650, 600, 800),
    attractions: [evening('MG Marg evening walk'), day('Rumtek Monastery'), full('Tsomgo Lake and Baba Mandir (permit)'), morning('Enchey Monastery'), day('Ropeway over the valley')],
    leisure: 'Lal Bazaar and a thukpa lunch',
    notes: 'NH10 from Siliguri is regularly cut by landslides in the monsoon.',
  },

  // ---------- Treks ----------
  DHM: {
    base: 'McLeod Ganj', id: 'DHM', name: 'Triund', region: 'McLeod Ganj, Himachal Pradesh', lat: 32.2432, lon: 76.3213, altitude: 2082, kind: ['trek', 'hills'],
    climate: 'himalayanHills', tempOffset: 2, rainFactor: 1.6, bestMonths: [3, 4, 5, 6, 9, 10, 11], minDays: 3, idealDays: 4,
    costs: c(1300, 3800, 10000, 600, 300, 800),
    trek: {
      name: 'Triund ridge', distanceKm: 18, maxAltitude: 2850, difficulty: 'Easy to moderate', season: [3, 4, 5, 6, 9, 10, 11, 12],
      stages: [
        { title: 'Trek McLeod Ganj to Triund', detail: '9 km, about 5 h up through oak and rhododendron. Camp on the ridge at 2,850 m facing the Dhauladhar wall.', sleep: 'Camp, 2,850 m' },
        { title: 'Sunrise on the ridge, trek down', detail: 'Optional 1 h push to Snowline café, then 4 h back to McLeod Ganj by early afternoon.', sleep: 'McLeod Ganj' },
      ],
    },
    attractions: [day('Tsuglagkhang, the Dalai Lama’s temple', { indoor: true }), day('Bhagsu waterfall and Dharamkot'), day('Norbulingka Institute', { indoor: true, closed: [0] }), evening('Tibetan dinner on Jogiwara Road')],
    leisure: 'Dharamkot cafés and a slow monastery walk',
    notes: 'Base town McLeod Ganj sits above Dharamshala. Monsoon (July–August) makes the trail slippery and leech-heavy.',
  },
  KSL: {
    base: 'Kasol', id: 'KSL', name: 'Kheerganga', region: 'Kasol, Parvati Valley', lat: 32.0099, lon: 77.315, altitude: 1580, kind: ['trek', 'hills'],
    climate: 'himalayanHills', tempOffset: 2, bestMonths: [4, 5, 6, 9, 10, 11], minDays: 3, idealDays: 4,
    costs: c(1200, 3500, 9000, 600, 400, 700),
    trek: {
      name: 'Kheerganga hot springs', distanceKm: 24, maxAltitude: 2960, difficulty: 'Moderate', season: [4, 5, 6, 7, 8, 9, 10, 11],
      stages: [
        { title: 'Barshaini to Kheerganga', detail: '12 km, 5–6 h past Nakthan village and waterfalls. Evening soak in the hot spring at 2,960 m.', sleep: 'Camp, 2,960 m' },
        { title: 'Trek down to Barshaini, drive to Kasol', detail: '4 h down the other bank via Rudra Nag, then 1 h to Kasol.', sleep: 'Kasol' },
      ],
    },
    attractions: [day('Chalal village walk along the Parvati'), day('Manikaran gurudwara and hot springs'), day('Tosh village'), evening('Riverside café evening in Kasol')],
    leisure: 'Israeli breakfast and a lazy riverside afternoon',
    notes: 'Camps at Kheerganga run roughly April to November.',
  },
  SKR: {
    base: 'Sankri', id: 'SKR', name: 'Kedarkantha', region: 'Sankri, Uttarakhand', lat: 31.0786, lon: 78.1801, altitude: 1920, kind: ['trek', 'hills'],
    climate: 'himalayanHills', tempOffset: -1, bestMonths: [12, 1, 2, 3, 4], minDays: 4, idealDays: 5,
    costs: c(900, 1800, 4000, 300, 200, 2300),
    trek: {
      name: 'Kedarkantha summit', distanceKm: 20, maxAltitude: 3800, difficulty: 'Moderate', season: [11, 12, 1, 2, 3, 4, 5],
      stages: [
        { title: 'Sankri to Juda ka Talab', detail: '4 km, 4 h through pine to a frozen lake at 2,780 m.', sleep: 'Camp, 2,780 m' },
        { title: 'Juda ka Talab to base camp', detail: '4 km, 3 h onto open meadows with Swargarohini in view.', sleep: 'Camp, 3,430 m' },
        { title: 'Summit day', detail: 'Start at 3 am for sunrise on the 3,800 m summit, then 6 km down to Hargaon.', sleep: 'Camp, 2,700 m' },
        { title: 'Hargaon to Sankri', detail: '6 km, 3 h down through the forest. Hot shower in Sankri.', sleep: 'Sankri' },
      ],
    },
    attractions: [day('Sankri and Saur village walk'), evening('Bonfire and pahadi dinner')],
    leisure: 'Rest day in Sankri',
    notes: 'India’s classic winter snow trek. Food and camps are included with the trek fee.',
  },
  CHP: {
    base: 'Chopta', id: 'CHP', name: 'Tungnath', region: 'Chopta, Uttarakhand', lat: 30.4888, lon: 79.2165, altitude: 2680, kind: ['trek', 'temple'],
    climate: 'himalayanHills', tempOffset: -4, bestMonths: [4, 5, 6, 9, 10, 11], minDays: 2, idealDays: 3,
    costs: c(1200, 3000, 7000, 550, 300, 500),
    trek: {
      name: 'Tungnath and Chandrashila', distanceKm: 10, maxAltitude: 4000, difficulty: 'Easy to moderate', season: [3, 4, 5, 6, 9, 10, 11, 12],
      stages: [
        { title: 'Chopta to Tungnath and Chandrashila', detail: 'Start by 5 am: 3.5 km to Tungnath, the highest Shiva temple at 3,680 m, then 1.5 km to the 4,000 m summit for Nanda Devi, Trishul and Chaukhamba.', sleep: 'Chopta' },
      ],
    },
    temple: { name: 'Tungnath Temple', open: [5, 6, 7, 8, 9, 10], note: 'The temple closes in winter; the deity moves to Makkumath.' },
    attractions: [day('Deoria Tal lake hike', { strenuous: true }), morning('Birdwatching in the Chopta meadows'), evening('Sunset over the Chaukhamba massif')],
    leisure: 'Meadow walk and Garhwali thali in Chopta',
    notes: 'Called the mini Switzerland of Uttarakhand. Snow covers the trail December to March.',
  },
  KED: {
    base: 'Sonprayag', id: 'KED', name: 'Kedarnath', region: 'Rudraprayag, Uttarakhand', lat: 30.7346, lon: 79.0669, altitude: 1982, kind: ['temple', 'trek'],
    climate: 'himalayanHills', tempOffset: -6, bestMonths: [5, 6, 9, 10], minDays: 2, idealDays: 3,
    costs: c(1500, 3500, 8000, 600, 400, 600),
    trek: {
      name: 'Gaurikund to Kedarnath', distanceKm: 32, maxAltitude: 3583, difficulty: 'Moderate', season: [5, 6, 7, 8, 9, 10],
      stages: [
        { title: 'Trek Gaurikund to Kedarnath', detail: '16 km, 6–8 h on a paved path, climbing 1,600 m. Ponies and helicopters from Phata also run. Evening aarti at the temple.', sleep: 'Kedarnath, 3,583 m' },
        { title: 'Dawn darshan, trek down', detail: 'Join the queue by 4 am, visit Bhairavnath temple, then 5 h down to Gaurikund.', sleep: 'Sonprayag' },
      ],
    },
    temple: { name: 'Kedarnath Temple', open: [5, 6, 7, 8, 9, 10], note: 'Opens around Akshaya Tritiya (late April or May) and closes after Diwali.' },
    attractions: [day('Triyuginarayan temple'), day('Guptkashi and Ukhimath')],
    leisure: 'Rest your legs in Sonprayag',
    notes: 'One of the Char Dham. Register online for the yatra before you go. Monsoon (July–August) brings landslides on the approach roads.',
  },
  VOF: {
    base: 'Govindghat', id: 'VOF', name: 'Valley of Flowers', region: 'Chamoli, Uttarakhand', lat: 30.728, lon: 79.6055, altitude: 1828, kind: ['trek', 'temple'],
    climate: 'himalayanHills', tempOffset: -5, bestMonths: [7, 8, 9], minDays: 4, idealDays: 5,
    costs: c(1300, 3200, 7500, 600, 400, 700),
    trek: {
      name: 'Valley of Flowers and Hemkund Sahib', distanceKm: 38, maxAltitude: 4329, difficulty: 'Moderate', season: [6, 7, 8, 9, 10],
      stages: [
        { title: 'Govindghat to Ghangaria', detail: '13 km, 6 h along the Lakshman Ganga (3 km by shared jeep to Pulna).', sleep: 'Ghangaria, 3,050 m' },
        { title: 'Into the Valley of Flowers', detail: '4 km into a UNESCO valley of 500 wildflower species. Return to Ghangaria by 5 pm, when the park closes.', sleep: 'Ghangaria' },
        { title: 'Hemkund Sahib', detail: '6 km and 1,200 m up to the glacial lake and gurudwara at 4,329 m. Langar at the top.', sleep: 'Ghangaria' },
        { title: 'Trek down to Govindghat', detail: '13 km down, then drive to Joshimath.', sleep: 'Joshimath' },
      ],
    },
    temple: { name: 'Hemkund Sahib', open: [6, 7, 8, 9, 10], note: 'Gurudwara and valley open June to early October.' },
    attractions: [day('Badrinath temple and Mana village', { months: [5, 6, 7, 8, 9, 10] })],
    leisure: 'Joshimath bazaar and a hot meal',
    notes: 'The flowers peak in late July and August, which is also the monsoon: expect rain and possible road blocks.',
  },
  SDK: {
    base: 'Maneybhanjang', id: 'SDK', name: 'Sandakphu', region: 'Singalila Ridge, West Bengal', lat: 27.1061, lon: 88.0011, altitude: 2134, kind: ['trek', 'hills'],
    climate: 'easternHills', tempOffset: -3, bestMonths: [3, 4, 5, 10, 11, 12], minDays: 5, idealDays: 6,
    costs: c(1000, 2200, 5000, 300, 200, 1800),
    trek: {
      name: 'Sandakphu and the Sleeping Buddha', distanceKm: 46, maxAltitude: 3636, difficulty: 'Moderate', season: [2, 3, 4, 5, 10, 11, 12],
      stages: [
        { title: 'Maneybhanjang to Tumling', detail: '11 km, steep first climb along the India–Nepal border.', sleep: 'Teahouse, 2,970 m' },
        { title: 'Tumling to Kalipokhri', detail: '13 km through Singalila National Park, red panda country.', sleep: 'Teahouse, 3,100 m' },
        { title: 'Kalipokhri to Sandakphu', detail: '6 km, the last zigzag to West Bengal’s highest point at 3,636 m.', sleep: 'Teahouse, 3,636 m' },
        { title: 'Sunrise: Everest, Lhotse, Makalu, Kanchenjunga', detail: 'Four of the five highest peaks on Earth in one view. Trek 14 km to Gurdum.', sleep: 'Gurdum' },
        { title: 'Down to Srikhola, drive out', detail: '6 km through cardamom fields to the river, then jeep to Darjeeling.', sleep: 'Darjeeling' },
      ],
    },
    attractions: [day('Maneybhanjang village walk')],
    leisure: 'Rest day in Darjeeling',
    notes: 'Clearest mountain views October to December. Teahouse stays with meals are included in the trek fee.',
  },

  // ---------- Temples and pilgrimage ----------
  ATQ: {
    id: 'ATQ', name: 'Amritsar', region: 'Punjab', lat: 31.634, lon: 74.8723, altitude: 234, kind: ['temple', 'heritage'],
    climate: 'northPlains', tempOffset: -1, bestMonths: [10, 11, 12, 1, 2, 3], minDays: 1, idealDays: 2,
    costs: c(1200, 3800, 12000, 500, 350, 300),
    temple: { name: 'Harmandir Sahib (Golden Temple)', open: null, note: 'Open all day, every day. Cover your head; shoes off at the entrance.' },
    attractions: [morning('Golden Temple at dawn and the Palki Sahib procession', { key: true }), day('Langar, the free community kitchen serving 100,000 a day'), day('Jallianwala Bagh'), day('Partition Museum', { indoor: true, closed: [1] }), evening('Attari–Wagah border ceremony')],
    leisure: 'Kulcha crawl through the old city',
    notes: 'Visit the Golden Temple twice: at dawn and lit up at night.',
  },
  KTR: {
    base: 'Katra', id: 'KTR', name: 'Vaishno Devi', region: 'Katra, Jammu & Kashmir', lat: 32.9916, lon: 74.9318, altitude: 875, kind: ['temple', 'trek'],
    climate: 'northPlains', tempOffset: -4, rainFactor: 1.6, bestMonths: [3, 4, 5, 6, 9, 10, 11], minDays: 2, idealDays: 2,
    costs: c(1200, 3500, 9000, 500, 300, 300),
    trek: {
      name: 'Katra to the Bhawan', distanceKm: 26, maxAltitude: 1584, difficulty: 'Easy to moderate', season: null,
      stages: [
        { title: 'Yatra to the Vaishno Devi Bhawan', detail: '13 km on a lit, paved path, 5–6 h up (or the Ardhkuwari route). Darshan, then on to Bhairon temple by ropeway. Many pilgrims walk overnight.', sleep: 'Katra' },
      ],
    },
    temple: { name: 'Mata Vaishno Devi', open: null, note: 'Open year-round. Register for the yatra slip online before you start.' },
    attractions: [day('Shiv Khori cave temple'), day('Jammu’s Raghunath temple')],
    leisure: 'Rest in Katra',
    notes: 'Railhead for the Katra–Srinagar line through the Chenab bridge.',
  },
  GAY: {
    id: 'GAY', name: 'Bodh Gaya', region: 'Bihar', lat: 24.6961, lon: 84.9869, altitude: 111, kind: ['temple', 'heritage'],
    climate: 'gangetic', bestMonths: [10, 11, 12, 1, 2, 3], minDays: 1, idealDays: 2,
    costs: c(1000, 3200, 9000, 450, 300, 200),
    temple: { name: 'Mahabodhi Temple', open: null, note: 'UNESCO site where the Buddha attained enlightenment. Open 5 am to 9 pm.' },
    attractions: [morning('Mahabodhi Temple and the Bodhi tree at dawn', { key: true }), day('Great Buddha statue and the monastery circuit'), day('Nalanda university ruins and Rajgir', { strenuous: false }), evening('Evening chanting at the Mahabodhi')],
    leisure: 'Tibetan market and a quiet meditation garden',
    notes: 'The December to January season fills with pilgrims; book ahead.',
  },
  HJR: {
    id: 'HJR', name: 'Khajuraho', region: 'Madhya Pradesh', lat: 24.8318, lon: 79.9199, altitude: 283, kind: ['temple', 'heritage'],
    climate: 'gangetic', tempOffset: 1, bestMonths: [10, 11, 12, 1, 2, 3], minDays: 1, idealDays: 2,
    costs: c(1100, 3800, 12000, 550, 400, 400),
    temple: { name: 'Khajuraho Group of Monuments', open: null, note: 'UNESCO temples from 950–1050 CE, open sunrise to sunset.' },
    attractions: [morning('Western temples: Kandariya Mahadeva and Lakshmana at sunrise', { key: true }), day('Eastern and Jain temples by bicycle'), evening('Sound and light show', { indoor: false }), full('Panna National Park safari', { closed: [3], months: [10, 11, 12, 1, 2, 3, 4, 5, 6] })],
    leisure: 'Village walk and a rooftop thali',
    notes: 'Panna tiger reserve is 30 km away and closed on Wednesday afternoons.',
  },
  PUR: {
    id: 'PUR', name: 'Puri and Konark', region: 'Odisha', lat: 19.8135, lon: 85.8312, altitude: 0, kind: ['temple', 'coast'],
    climate: 'eastCoast', bestMonths: [10, 11, 12, 1, 2], minDays: 2, idealDays: 2,
    costs: c(1100, 3500, 10000, 500, 400, 300),
    temple: { name: 'Jagannath Temple and Konark Sun Temple', open: null, note: 'Jagannath is open only to Hindus; everyone can visit Konark.' },
    attractions: [morning('Jagannath Temple darshan (Hindus only)'), day('Konark Sun Temple, the stone chariot', { key: true }), evening('Puri beach at sunset'), day('Raghurajpur artists’ village'), morning('Chilika Lake dolphins', { months: [11, 12, 1, 2, 3] })],
    leisure: 'Mahaprasad lunch and the Swargadwar beach promenade',
    notes: 'Rath Yatra (June or July) draws millions; plan around it or for it.',
  },
  IXM: {
    id: 'IXM', name: 'Madurai', region: 'Tamil Nadu', lat: 9.9252, lon: 78.1198, altitude: 136, kind: ['temple', 'heritage'],
    climate: 'tamilNadu', bestMonths: [10, 11, 12, 1, 2, 3], minDays: 1, idealDays: 2,
    costs: c(1100, 3800, 11000, 450, 350, 300),
    temple: { name: 'Meenakshi Amman Temple', open: null, note: 'Open 5 am to 12:30 pm and 4 to 10 pm. Dress modestly.' },
    attractions: [morning('Meenakshi Amman temple at opening', { key: true }), evening('Night ceremony: Shiva carried to Meenakshi’s chamber'), day('Thirumalai Nayakkar Mahal', { indoor: true }), day('Gandhi Memorial Museum', { indoor: true, closed: [5] }), full('Rameswaram and the Pamban bridge')],
    leisure: 'Jigarthanda and a South Indian meals lunch',
    notes: 'Temple gopurams are best photographed from the rooftops on the south side.',
  },
  HMP: {
    id: 'HMP', name: 'Hampi', region: 'Karnataka', lat: 15.335, lon: 76.46, altitude: 467, kind: ['temple', 'heritage'],
    climate: 'deccan', tempOffset: 3, rainFactor: 0.7, bestMonths: [10, 11, 12, 1, 2], minDays: 2, idealDays: 2,
    costs: c(1000, 3500, 12000, 500, 450, 300),
    temple: { name: 'Virupaksha and Vittala temples', open: null, note: 'Virupaksha is a living temple, open 6 am to 9 pm.' },
    attractions: [morning('Matanga Hill sunrise over the boulders', { strenuous: true }), day('Virupaksha Temple and Hampi Bazaar'), day('Vittala Temple and the stone chariot', { key: true }), day('Royal Enclosure and Lotus Mahal'), evening('Hemakuta Hill sunset'), day('Coracle ride and Anegundi across the river', { months: [10, 11, 12, 1, 2, 3, 4, 5] })],
    leisure: 'Banana-pancake café in Hampi Bazaar',
    notes: 'April and May are scorching (over 40 °C). Rent a bicycle or e-rickshaw for the ruins.',
  },
};

export function getDestination(id) {
  return DESTINATIONS[id] ?? null;
}

export function listDestinations() {
  return Object.values(DESTINATIONS)
    .filter((d) => !d.transitOnly)
    .map(({ id, name, region, altitude, bestMonths, minDays, idealDays, kind, trek, temple }) => ({
      id, name, region, altitude, bestMonths, minDays, idealDays, kind,
      trek: trek ? { name: trek.name, distanceKm: trek.distanceKm, maxAltitude: trek.maxAltitude, difficulty: trek.difficulty, days: trek.stages.length } : null,
      temple: temple ? { name: temple.name } : null,
    }));
}

/** Normalize an attraction entry (string or object) to a full record. */
export function attraction(a) {
  return typeof a === 'string' ? { name: a, slot: 'day' } : { slot: 'day', ...a };
}
