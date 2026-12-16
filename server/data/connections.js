// Intercity connections. Every connection runs in both directions.
// hours: door-to-door estimate including check-in/transfer time
// cost: INR per traveller (taxis are priced per seat assuming a shared vehicle)
// exposure: how weather affects it — null | 'mountain-road' | 'hill-flight' | 'monsoon-road' | 'coastal-rail'
// season: months the connection operates (omitted = all year)

const ALL = undefined;

const raw = [
  // North India plains
  ['DEL', 'AGR', 'train', 2.5, 1100, 'Gatimaan Express', null, ALL],
  ['DEL', 'AGR', 'taxi', 4, 1600, 'Yamuna Expressway cab', null, ALL],
  ['DEL', 'JAI', 'train', 5, 800, 'Shatabdi Express', null, ALL],
  ['DEL', 'JAI', 'flight', 3, 3800, 'IndiGo / Air India', null, ALL],
  ['DEL', 'JAI', 'bus', 6, 700, 'RSRTC Volvo', null, ALL],
  ['AGR', 'JAI', 'taxi', 5, 1900, 'Cab via Fatehpur Sikri', null, ALL],
  ['AGR', 'JAI', 'train', 4.5, 550, 'Intercity Express', null, ALL],
  ['JAI', 'UDR', 'train', 7.5, 650, 'Chetak Express', null, ALL],
  ['JAI', 'UDR', 'bus', 8, 750, 'Sleeper bus', null, ALL],
  ['JAI', 'UDR', 'flight', 3, 4200, 'IndiGo', null, ALL],
  ['DEL', 'UDR', 'flight', 3.5, 4800, 'IndiGo / Air India', null, ALL],
  ['DEL', 'VNS', 'train', 9, 1900, 'Vande Bharat Express', null, ALL],
  ['DEL', 'VNS', 'flight', 3.5, 5200, 'IndiGo', null, ALL],
  ['AGR', 'VNS', 'train', 10, 850, 'Marudhar Express', null, ALL],
  ['DEL', 'RSK', 'bus', 6.5, 650, 'Uttarakhand Volvo', null, ALL],
  ['DEL', 'RSK', 'train', 5.5, 800, 'Shatabdi to Haridwar + cab', null, ALL],
  ['DEL', 'CHD', 'train', 4, 950, 'Shatabdi Express', null, ALL],
  ['DEL', 'CHD', 'bus', 5.5, 750, 'HRTC Volvo', null, ALL],
  ['CHD', 'RSK', 'bus', 5.5, 650, 'UTC bus', null, ALL],

  // Himachal & Ladakh
  ['CHD', 'SML', 'train', 6, 450, 'Kalka–Shimla toy train', 'mountain-road', ALL],
  ['CHD', 'SML', 'bus', 4, 550, 'HRTC bus', 'mountain-road', ALL],
  ['DEL', 'SML', 'bus', 9, 1100, 'HRTC Volvo overnight', 'mountain-road', ALL, true],
  ['DEL', 'MNL', 'bus', 13, 1600, 'HRTC Volvo overnight', 'mountain-road', ALL, true],
  ['DEL', 'MNL', 'flight', 4, 7800, 'Flight to Bhuntar + cab', 'hill-flight', ALL],
  ['DEL', 'MNL', 'taxi', 12, 4800, 'Shared cab via Mandi', 'mountain-road', ALL],
  ['CHD', 'MNL', 'bus', 9, 950, 'HRTC Volvo', 'mountain-road', ALL],
  ['SML', 'MNL', 'bus', 8, 750, 'HRTC bus via Mandi', 'mountain-road', ALL],
  ['SML', 'MNL', 'taxi', 7, 2600, 'Shared cab', 'mountain-road', ALL],
  ['MNL', 'LEH', 'taxi', 20, 3800, 'Shared Tempo Traveller via Sarchu', 'mountain-road', [6, 7, 8, 9]],
  ['MNL', 'LEH', 'bus', 22, 1800, 'HRTC Himsuta (overnight in Keylong)', 'mountain-road', [6, 7, 8, 9]],
  ['DEL', 'LEH', 'flight', 3, 8500, 'IndiGo / Air India', 'hill-flight', ALL],
  ['DEL', 'SXR', 'flight', 3, 6200, 'IndiGo / Air India', null, ALL],
  ['SXR', 'LEH', 'taxi', 16, 3000, 'Shared taxi via Zoji La & Kargil', 'mountain-road', [5, 6, 7, 8, 9, 10]],
  ['SXR', 'LEH', 'flight', 2, 5400, 'IndiGo', 'hill-flight', ALL],

  // West & South
  ['DEL', 'BOM', 'flight', 4, 5200, 'IndiGo / Air India', null, ALL],
  ['DEL', 'BOM', 'train', 16, 3100, 'Rajdhani Express', null, ALL, true],
  ['UDR', 'BOM', 'flight', 3, 4600, 'IndiGo', null, ALL],
  ['JAI', 'BOM', 'flight', 3.5, 4900, 'IndiGo', null, ALL],
  ['BOM', 'GOI', 'flight', 3, 3600, 'IndiGo / Akasa', null, ALL],
  ['BOM', 'GOI', 'train', 8.5, 1500, 'Konkan Vande Bharat', 'coastal-rail', ALL],
  ['BOM', 'GOI', 'bus', 12, 1200, 'Sleeper bus via NH66', 'monsoon-road', ALL, true],
  ['BOM', 'BLR', 'flight', 3.5, 4600, 'IndiGo / Air India', null, ALL],
  ['GOI', 'BLR', 'flight', 3, 3700, 'IndiGo', null, ALL],
  ['GOI', 'BLR', 'bus', 12, 1300, 'Sleeper bus', 'monsoon-road', ALL, true],
  ['GOI', 'COK', 'train', 14, 1400, 'Netravati Express', 'coastal-rail', ALL, true],
  ['DEL', 'GOI', 'flight', 4.5, 5600, 'IndiGo / Air India', null, ALL],
  ['DEL', 'BLR', 'flight', 4.5, 6000, 'IndiGo / Air India', null, ALL],
  ['DEL', 'COK', 'flight', 5, 7200, 'IndiGo / Air India', null, ALL],
  ['BLR', 'COK', 'flight', 3, 3600, 'IndiGo', null, ALL],
  ['BLR', 'COK', 'train', 11, 950, 'Kochuveli Express', null, ALL, true],
  ['BLR', 'MNR', 'bus', 12, 1300, 'KSRTC sleeper via Coimbatore', 'monsoon-road', ALL, true],
  ['COK', 'MNR', 'taxi', 4.5, 1500, 'Cab via Neriamangalam ghat', 'monsoon-road', ALL],
  ['COK', 'MNR', 'bus', 5.5, 250, 'KSRTC bus', 'monsoon-road', ALL],

  // East & North-east
  ['DEL', 'CCU', 'flight', 4, 5600, 'IndiGo / Air India', null, ALL],
  ['DEL', 'CCU', 'train', 17, 2900, 'Rajdhani Express', null, ALL, true],
  ['VNS', 'CCU', 'train', 9.5, 950, 'Vibhuti Express', null, ALL, true],
  ['VNS', 'CCU', 'flight', 3, 4300, 'IndiGo', null, ALL],
  ['CCU', 'NJP', 'train', 10, 1050, 'Darjeeling Mail', null, ALL, true],
  ['CCU', 'NJP', 'flight', 2.5, 4100, 'Flight to Bagdogra', null, ALL],
  ['DEL', 'NJP', 'flight', 4, 6300, 'Flight to Bagdogra', null, ALL],
  ['NJP', 'DJL', 'taxi', 3.5, 450, 'Shared jeep via Rohini road', 'mountain-road', ALL],
  ['NJP', 'GTK', 'taxi', 4.5, 550, 'Shared jeep via NH10', 'mountain-road', ALL],
  ['DJL', 'GTK', 'taxi', 4.5, 650, 'Shared jeep via Teesta Bazaar', 'mountain-road', ALL],

  // Treks: Himachal
  ['DEL', 'DHM', 'bus', 12, 1400, 'HRTC Volvo overnight to McLeod Ganj', 'mountain-road', ALL, true],
  ['DEL', 'DHM', 'flight', 4, 6800, 'Flight to Gaggal (Dharamshala) + cab', 'hill-flight', ALL],
  ['CHD', 'DHM', 'bus', 7.5, 750, 'HRTC bus via Una', 'mountain-road', ALL],
  ['ATQ', 'DHM', 'taxi', 5.5, 1600, 'Cab via Pathankot', 'mountain-road', ALL],
  ['DHM', 'MNL', 'bus', 9, 850, 'HRTC bus via Mandi', 'mountain-road', ALL],
  ['DEL', 'KSL', 'bus', 12.5, 1500, 'Volvo overnight to Bhuntar + local bus', 'mountain-road', ALL, true],
  ['CHD', 'KSL', 'bus', 8.5, 850, 'HRTC bus to Bhuntar + local bus', 'mountain-road', ALL],
  ['MNL', 'KSL', 'taxi', 3, 700, 'Shared cab via Bhuntar', 'mountain-road', ALL],
  ['DHM', 'KSL', 'bus', 8.5, 800, 'HRTC bus via Mandi', 'mountain-road', ALL],

  // Treks and temples: Uttarakhand (yatra roads open with the temples)
  ['DEL', 'SKR', 'bus', 13, 1500, 'Overnight bus via Dehradun and Purola', 'mountain-road', ALL, true],
  ['RSK', 'SKR', 'taxi', 9.5, 1300, 'Shared cab via Dehradun and Mori', 'mountain-road', ALL],
  ['RSK', 'CHP', 'taxi', 8, 1100, 'Shared cab via Rudraprayag and Ukhimath', 'mountain-road', ALL],
  ['RSK', 'KED', 'taxi', 9, 1200, 'Shared cab to Sonprayag', 'mountain-road', [5, 6, 7, 8, 9, 10]],
  ['DEL', 'KED', 'taxi', 14, 2400, 'Yatra bus via Haridwar', 'mountain-road', [5, 6, 7, 8, 9, 10], true],
  ['CHP', 'KED', 'taxi', 3, 800, 'Cab via Ukhimath to Sonprayag', 'mountain-road', [5, 6, 7, 8, 9, 10]],
  ['RSK', 'VOF', 'taxi', 10.5, 1400, 'Shared cab to Govindghat via Joshimath', 'mountain-road', [6, 7, 8, 9, 10]],
  ['CHP', 'VOF', 'taxi', 6, 1500, 'Cab via Chamoli to Govindghat', 'mountain-road', [6, 7, 8, 9, 10]],
  ['KED', 'VOF', 'taxi', 8, 1600, 'Cab via Rudraprayag and Chamoli', 'mountain-road', [6, 7, 8, 9, 10]],

  // Sandakphu
  ['NJP', 'SDK', 'taxi', 4, 600, 'Shared jeep via Mirik to Maneybhanjang', 'mountain-road', ALL],
  ['DJL', 'SDK', 'taxi', 1.5, 400, 'Shared jeep to Maneybhanjang', 'mountain-road', ALL],

  // Temples: north
  ['DEL', 'ATQ', 'train', 6.5, 1250, 'Shatabdi Express', null, ALL],
  ['DEL', 'ATQ', 'flight', 3, 4500, 'IndiGo / Air India', null, ALL],
  ['CHD', 'ATQ', 'bus', 5, 550, 'PRTC Volvo', null, ALL],
  ['DEL', 'KTR', 'train', 8.5, 1800, 'Vande Bharat Express', null, ALL],
  ['ATQ', 'KTR', 'taxi', 5.5, 1700, 'Cab via Pathankot', null, ALL],
  ['KTR', 'SXR', 'train', 3.5, 800, 'Vande Bharat over the Chenab bridge', 'mountain-road', ALL],
  ['DEL', 'HJR', 'train', 11, 1300, 'UP Sampark Kranti overnight', null, ALL, true],
  ['AGR', 'HJR', 'train', 8, 850, 'Express via Jhansi', null, ALL],
  ['VNS', 'HJR', 'train', 11, 950, 'Bundelkhand Express overnight', null, ALL, true],
  ['VNS', 'GAY', 'train', 4, 500, 'Express to Gaya + auto', null, ALL],
  ['VNS', 'GAY', 'taxi', 5.5, 1900, 'Cab via the Grand Trunk Road', null, ALL],
  ['DEL', 'GAY', 'flight', 3.5, 5600, 'Flight to Gaya', null, ALL],
  ['CCU', 'GAY', 'train', 7, 800, 'Express to Gaya + auto', null, ALL],

  // Temples: east and south
  ['CCU', 'PUR', 'train', 8.5, 950, 'Puri Express overnight', 'coastal-rail', ALL, true],
  ['DEL', 'PUR', 'flight', 4.5, 5900, 'Flight to Bhubaneswar + cab', null, ALL],
  ['BLR', 'IXM', 'flight', 2.5, 3600, 'IndiGo', null, ALL],
  ['BLR', 'IXM', 'train', 9.5, 750, 'Express overnight', null, ALL, true],
  ['DEL', 'IXM', 'flight', 5, 7100, 'IndiGo / Air India', null, ALL],
  ['COK', 'IXM', 'bus', 7, 650, 'KSRTC via Theni', 'monsoon-road', ALL],
  ['MNR', 'IXM', 'taxi', 4.5, 1600, 'Cab down the Bodi ghat', 'monsoon-road', ALL],
  ['BLR', 'HMP', 'train', 8, 650, 'Hampi Express overnight to Hosapete', null, ALL, true],
  ['GOI', 'HMP', 'bus', 8, 950, 'KSRTC sleeper via Hubli', 'monsoon-road', ALL, true],
];

export const CONNECTIONS = raw.map(([from, to, mode, hours, cost, operator, exposure, season, overnight]) => ({
  id: `${from}-${to}-${mode}`,
  from,
  to,
  mode,
  hours,
  cost,
  operator,
  exposure,
  season: season ?? null,
  overnight: Boolean(overnight),
}));

const byId = new Map(CONNECTIONS.map((c) => [c.id, c]));

export function getConnection(id) {
  return byId.get(id) ?? null;
}

/** All connections touching `cityId`, oriented so that `from === cityId`. */
export function connectionsFrom(cityId) {
  const out = [];
  for (const c of CONNECTIONS) {
    if (c.from === cityId) out.push({ ...c, reversed: false });
    else if (c.to === cityId) out.push({ ...c, from: c.to, to: c.from, reversed: true });
  }
  return out;
}
