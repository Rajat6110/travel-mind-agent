// Curated destination knowledge base used by the research tool.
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
};

// stay: per room-night by tier · food/local/activities: per person per day
const c = (budget, comfort, luxury, food, local, activities) => ({
  stay: { budget, comfort, luxury },
  food,
  local,
  activities,
});

export const DESTINATIONS = {
  DEL: {
    id: 'DEL', name: 'Delhi', region: 'Delhi NCR', lat: 28.6139, lon: 77.209, altitude: 216,
    climate: 'northPlains', bestMonths: [10, 11, 12, 1, 2, 3], minDays: 1, idealDays: 2,
    costs: c(1500, 4500, 14000, 700, 400, 500),
    attractions: ['Humayun’s Tomb at opening time', 'Old Delhi food walk through Chandni Chowk', 'Qutub Minar complex', 'Lodhi Garden and Khan Market', 'Sunder Nursery picnic', 'India Gate at dusk'],
    notes: 'Major rail and air hub. Winter mornings bring dense fog that delays trains and flights.',
  },
  CHD: {
    id: 'CHD', name: 'Chandigarh', region: 'Punjab & Haryana', lat: 30.7333, lon: 76.7794, altitude: 321,
    climate: 'northPlains', tempOffset: -1, bestMonths: [10, 11, 2, 3], minDays: 1, idealDays: 1,
    costs: c(1400, 4000, 10000, 600, 350, 300),
    attractions: ['Nek Chand Rock Garden', 'Sukhna Lake promenade', 'Capitol Complex tour', 'Rose Garden'],
    notes: 'Gateway to Himachal; frequent buses into the hills.',
  },
  SML: {
    id: 'SML', name: 'Shimla', region: 'Himachal Pradesh', lat: 31.1048, lon: 77.1734, altitude: 2205,
    climate: 'himalayanHills', tempOffset: 1, bestMonths: [3, 4, 5, 6, 9, 10, 11], minDays: 1, idealDays: 2,
    costs: c(1600, 4500, 12000, 650, 400, 400),
    attractions: ['The Ridge and Mall Road', 'Jakhu Temple hike', 'Kufri day trip', 'Christ Church', 'Kalka–Shimla heritage railway views'],
    notes: 'Snowfall in January can block upper roads for a day or two.',
  },
  MNL: {
    id: 'MNL', name: 'Manali', region: 'Himachal Pradesh', lat: 32.2432, lon: 77.1892, altitude: 2050,
    climate: 'himalayanHills', bestMonths: [3, 4, 5, 6, 9, 10], minDays: 2, idealDays: 3,
    costs: c(1500, 4200, 13000, 650, 500, 700),
    attractions: ['Old Manali cafés and Hadimba Temple', 'Solang Valley', 'Jogini Falls trek', 'Sethan village hike', 'Atal Tunnel and Sissu', 'Naggar Castle'],
    notes: 'Base for the Manali–Leh highway and Rohtang Pass (permit needed).',
  },
  LEH: {
    id: 'LEH', name: 'Leh', region: 'Ladakh', lat: 34.1526, lon: 77.5771, altitude: 3500,
    climate: 'highDesert', bestMonths: [6, 7, 8, 9], minDays: 3, idealDays: 5,
    costs: c(1800, 5000, 15000, 750, 900, 1200),
    attractions: ['Shanti Stupa sunset', 'Leh Palace and old town', 'Thiksey Monastery morning prayers', 'Nubra Valley via Khardung La', 'Pangong Tso overnight', 'Magnetic Hill and Sangam'],
    notes: 'High altitude (3,500 m). Rest at least 2 days after flying in before going higher.',
    acclimatization: true,
  },
  SXR: {
    id: 'SXR', name: 'Srinagar', region: 'Kashmir', lat: 34.0837, lon: 74.7973, altitude: 1585,
    climate: 'kashmir', bestMonths: [4, 5, 6, 7, 8, 9, 10], minDays: 2, idealDays: 3,
    costs: c(1700, 4800, 14000, 700, 500, 600),
    attractions: ['Shikara ride on Dal Lake', 'Mughal gardens: Nishat and Shalimar', 'Old city and Jamia Masjid', 'Gulmarg day trip', 'Sonamarg meadows'],
    notes: 'Houseboat stays are a highlight. Zoji La road to Ladakh opens roughly May to November.',
  },
  RSK: {
    id: 'RSK', name: 'Rishikesh', region: 'Uttarakhand', lat: 30.0869, lon: 78.2676, altitude: 372,
    climate: 'northPlains', tempOffset: -1, rainFactor: 1.4, bestMonths: [2, 3, 4, 9, 10, 11], minDays: 2, idealDays: 3,
    costs: c(1000, 3500, 11000, 500, 300, 900),
    attractions: ['Ganga aarti at Triveni Ghat', 'White-water rafting from Shivpuri', 'Lakshman Jhula and cafés', 'Neer Garh waterfall walk', 'Morning yoga class', 'Beatles Ashram'],
    notes: 'Rafting pauses during the July–August monsoon.',
  },
  AGR: {
    id: 'AGR', name: 'Agra', region: 'Uttar Pradesh', lat: 27.1767, lon: 78.0081, altitude: 170,
    climate: 'gangetic', bestMonths: [10, 11, 12, 1, 2, 3], minDays: 1, idealDays: 1,
    costs: c(1300, 4000, 15000, 600, 400, 1300),
    attractions: ['Taj Mahal at sunrise', 'Agra Fort', 'Mehtab Bagh at sunset', 'Fatehpur Sikri half-day'],
    notes: 'Taj Mahal is closed on Fridays.',
  },
  JAI: {
    id: 'JAI', name: 'Jaipur', region: 'Rajasthan', lat: 26.9124, lon: 75.7873, altitude: 431,
    climate: 'rajasthan', bestMonths: [10, 11, 12, 1, 2, 3], minDays: 2, idealDays: 2,
    costs: c(1400, 4500, 16000, 650, 450, 700),
    attractions: ['Amber Fort early entry', 'Hawa Mahal and the pink city bazaars', 'City Palace and Jantar Mantar', 'Nahargarh Fort sunset', 'Panna Meena ka Kund stepwell'],
    notes: 'April to June days exceed 40 °C; plan outdoor sights before 10 am.',
  },
  UDR: {
    id: 'UDR', name: 'Udaipur', region: 'Rajasthan', lat: 24.5854, lon: 73.7125, altitude: 598,
    climate: 'rajasthan', tempOffset: -1, bestMonths: [9, 10, 11, 12, 1, 2, 3], minDays: 2, idealDays: 2,
    costs: c(1500, 5000, 20000, 650, 400, 600),
    attractions: ['City Palace', 'Boat on Lake Pichola at sunset', 'Bagore ki Haveli dance show', 'Sajjangarh Monsoon Palace', 'Saheliyon ki Bari'],
    notes: 'Lakes are fullest after the monsoon, September to November.',
  },
  VNS: {
    id: 'VNS', name: 'Varanasi', region: 'Uttar Pradesh', lat: 25.3176, lon: 82.9739, altitude: 81,
    climate: 'gangetic', bestMonths: [10, 11, 12, 1, 2, 3], minDays: 2, idealDays: 2,
    costs: c(1200, 3800, 12000, 550, 350, 400),
    attractions: ['Dawn boat ride along the ghats', 'Ganga aarti at Dashashwamedh Ghat', 'Old city lanes and Kashi Vishwanath', 'Sarnath half-day', 'Banarasi silk weavers’ quarter'],
    notes: 'Ghats can flood in August; boat rides may be suspended.',
  },
  BOM: {
    id: 'BOM', name: 'Mumbai', region: 'Maharashtra', lat: 19.076, lon: 72.8777, altitude: 14,
    climate: 'westCoast', bestMonths: [11, 12, 1, 2, 3], minDays: 1, idealDays: 2,
    costs: c(2200, 6500, 18000, 800, 500, 500),
    attractions: ['Kala Ghoda and Fort precinct', 'Gateway of India and Colaba', 'Marine Drive at night', 'Elephanta Caves ferry', 'Bandra street art'],
    notes: 'Heavy monsoon rain June–September can halt local trains.',
  },
  GOI: {
    id: 'GOI', name: 'Goa', region: 'Goa', lat: 15.4909, lon: 73.8278, altitude: 10,
    climate: 'westCoast', bestMonths: [11, 12, 1, 2, 3], minDays: 2, idealDays: 3,
    costs: c(1500, 5000, 16000, 750, 600, 600),
    attractions: ['Fontainhas Latin Quarter', 'Palolem beach', 'Old Goa churches', 'Spice plantation visit', 'Divar Island cycle ride', 'Chapora Fort sunset'],
    notes: 'Many beach shacks close during the monsoon (June–September).',
  },
  BLR: {
    id: 'BLR', name: 'Bengaluru', region: 'Karnataka', lat: 12.9716, lon: 77.5946, altitude: 920,
    climate: 'deccan', bestMonths: [10, 11, 12, 1, 2, 3, 4], minDays: 1, idealDays: 1,
    costs: c(1800, 5500, 15000, 700, 500, 400),
    attractions: ['Lalbagh Botanical Garden', 'Cubbon Park and Vidhana Soudha', 'Microbrewery crawl in Indiranagar', 'Bangalore Palace'],
    notes: 'Southern air hub with pleasant weather year-round.',
  },
  COK: {
    id: 'COK', name: 'Kochi', region: 'Kerala', lat: 9.9312, lon: 76.2673, altitude: 5,
    climate: 'kerala', bestMonths: [10, 11, 12, 1, 2, 3], minDays: 1, idealDays: 2,
    costs: c(1400, 4500, 14000, 600, 400, 500),
    attractions: ['Fort Kochi Chinese fishing nets', 'Mattancherry spice market', 'Kathakali performance', 'Jew Town and Paradesi Synagogue', 'Backwater day cruise'],
    notes: 'South-west monsoon (June–August) brings intense rain.',
  },
  MNR: {
    id: 'MNR', name: 'Munnar', region: 'Kerala', lat: 10.0889, lon: 77.0595, altitude: 1532,
    climate: 'westernGhats', bestMonths: [9, 10, 11, 12, 1, 2, 3], minDays: 2, idealDays: 2,
    costs: c(1500, 4500, 13000, 600, 700, 500),
    attractions: ['Tea estate walk and factory', 'Eravikulam National Park', 'Top Station viewpoint', 'Mattupetty Dam', 'Kolukkumalai sunrise jeep'],
    notes: 'Ghat roads are prone to landslides in heavy monsoon rain.',
  },
  CCU: {
    id: 'CCU', name: 'Kolkata', region: 'West Bengal', lat: 22.5726, lon: 88.3639, altitude: 9,
    climate: 'eastPlains', bestMonths: [10, 11, 12, 1, 2], minDays: 1, idealDays: 2,
    costs: c(1300, 4200, 13000, 600, 350, 400),
    attractions: ['Victoria Memorial', 'College Street book market', 'Kumartuli idol makers', 'Howrah Bridge flower market at dawn', 'Park Street dinner'],
    notes: 'Gateway to Darjeeling and Sikkim.',
  },
  NJP: {
    id: 'NJP', name: 'Siliguri', region: 'West Bengal', lat: 26.7271, lon: 88.3953, altitude: 122,
    climate: 'eastPlains', rainFactor: 1.5, bestMonths: [10, 11, 12, 1, 2, 3], minDays: 0, idealDays: 0,
    costs: c(1100, 3500, 9000, 500, 300, 0),
    attractions: [], transitOnly: true,
    notes: 'Transit hub: Bagdogra airport and New Jalpaiguri station.',
  },
  DJL: {
    id: 'DJL', name: 'Darjeeling', region: 'West Bengal', lat: 27.041, lon: 88.2663, altitude: 2045,
    climate: 'easternHills', bestMonths: [3, 4, 5, 10, 11], minDays: 2, idealDays: 2,
    costs: c(1400, 4200, 12000, 600, 400, 500),
    attractions: ['Tiger Hill sunrise over Kanchenjunga', 'Toy train joyride to Ghum', 'Happy Valley tea estate', 'Batasia Loop', 'Chowrasta and Glenary’s'],
    notes: 'Monsoon cloud often hides the Kanchenjunga view June–September.',
  },
  GTK: {
    id: 'GTK', name: 'Gangtok', region: 'Sikkim', lat: 27.3389, lon: 88.6065, altitude: 1650,
    climate: 'easternHills', tempOffset: 2, bestMonths: [3, 4, 5, 10, 11], minDays: 2, idealDays: 3,
    costs: c(1500, 4500, 12000, 650, 600, 800),
    attractions: ['MG Marg evening walk', 'Rumtek Monastery', 'Tsomgo Lake (permit)', 'Enchey Monastery', 'Ropeway over the valley'],
    notes: 'NH10 from Siliguri is regularly cut by landslides in the monsoon.',
  },
};

export function getDestination(id) {
  return DESTINATIONS[id] ?? null;
}

export function listDestinations() {
  return Object.values(DESTINATIONS)
    .filter((d) => !d.transitOnly)
    .map(({ id, name, region, altitude, bestMonths, minDays, idealDays }) => ({
      id, name, region, altitude, bestMonths, minDays, idealDays,
    }));
}
