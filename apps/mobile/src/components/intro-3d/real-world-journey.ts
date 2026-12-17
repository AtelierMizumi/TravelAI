export interface RealWorldStop {
  id: string;
  sceneCode: string;
  stageLabel: string;
  name: string;
  shortName: string;
  province: string;
  caption: string;
  imageUrl: string;
  depthMapUrl: string;
  lat: number;
  lng: number;
  altitudeMeters: number;
  /** Radial 2.5D MiDaS depth relief inside the first-person cylindrical panorama */
  depthStrength: number;
  /** Calm first-person eye-level walking trajectory (position & gentle head orientation) */
  camStart: [number, number, number];
  camEnd: [number, number, number];
  yawStart: number;
  yawEnd: number;
  pitchStart: number;
  pitchEnd: number;
  attribution: string;
  license: string;
  sourceUrl: string;
}

export const REAL_WORLD_JOURNEY_STOPS: RealWorldStop[] = [
  {
    id: "hoi-an-corner",
    sceneCode: "01",
    stageLabel: "Đi bộ trong Phố cổ",
    name: "Phố cổ Hội An — Ngã tư nhà cổ",
    shortName: "Hội An 1",
    province: "Quảng Nam",
    caption: "Đứng giữa ngã tư tường vàng đèn lồng, bước tiến chậm rãi dọc theo con phố cổ ngang tầm mắt.",
    imageUrl: "/images/journey/01-hoi-an.jpg",
    depthMapUrl: "/images/journey/01-hoi-an-depth.png",
    lat: 15.8774,
    lng: 108.3261,
    altitudeMeters: 2,
    depthStrength: 0.92,
    camStart: [-0.2, -0.03, 0.34],
    camEnd: [0.16, 0.02, -0.72],
    yawStart: 0.09,
    yawEnd: -0.08,
    pitchStart: -0.015,
    pitchEnd: 0.02,
    attribution: "Wikimedia Commons",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:H%E1%BB%99i_An,_Ancient_Town,_2020-01_CN-05.jpg",
  },
  {
    id: "hoi-an-street",
    sceneCode: "02",
    stageLabel: "Đi bộ dọc dãy phố cổ",
    name: "Phố cổ Hội An — Dãy nhà di sản",
    shortName: "Hội An 2",
    province: "Quảng Nam",
    caption: "Tiếp tục bước sâu vào dãy phố gỗ cổ kính với đèn lồng và ban công rêu phong hai bên.",
    imageUrl: "/images/journey/01b-hoi-an-street.jpg",
    depthMapUrl: "/images/journey/01b-hoi-an-street-depth.png",
    lat: 15.8779,
    lng: 108.3272,
    altitudeMeters: 2,
    depthStrength: 0.92,
    camStart: [0.18, -0.02, 0.32],
    camEnd: [-0.16, 0.03, -0.7],
    yawStart: -0.08,
    yawEnd: 0.08,
    pitchStart: 0.0,
    pitchEnd: 0.025,
    attribution: "Wikimedia Commons",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:H%E1%BB%99i_An,_Ancient_Town,_2020-01_CN-10.jpg",
  },
  {
    id: "hoi-an-alley",
    sceneCode: "03",
    stageLabel: "Khám phá góc phố cổ",
    name: "Phố cổ Hội An — Góc phố thương cảng",
    shortName: "Hội An 3",
    province: "Quảng Nam",
    caption: "Rẽ qua góc phố yên bình trước khi rời mặt đất, nâng dần tầm mắt hướng về dãy núi miền Trung.",
    imageUrl: "/images/journey/01c-hoi-an-alley.jpg",
    depthMapUrl: "/images/journey/01c-hoi-an-alley-depth.png",
    lat: 15.8785,
    lng: 108.3284,
    altitudeMeters: 6,
    depthStrength: 0.9,
    camStart: [-0.16, -0.02, 0.3],
    camEnd: [0.14, 0.12, -0.68],
    yawStart: 0.07,
    yawEnd: -0.07,
    pitchStart: 0.0,
    pitchEnd: 0.05,
    attribution: "Wikimedia Commons",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:H%E1%BB%99i_An,_Ancient_Town,_2020-01_CN-11.jpg",
  },
  {
    id: "ba-na-ascent",
    sceneCode: "04",
    stageLabel: "Trên tầng mây Đà Nẵng",
    name: "Cầu Vàng — Bà Nà Hills",
    shortName: "Cầu Vàng",
    province: "Đà Nẵng",
    caption: "Bước đi chậm rãi dọc nhịp Cầu Vàng giữa biển mây ở độ cao 1.414 m trên đỉnh Bà Nà.",
    imageUrl: "/images/journey/02-ba-na-clouds.jpg",
    depthMapUrl: "/images/journey/02-ba-na-clouds-depth.png",
    lat: 15.995,
    lng: 107.9963,
    altitudeMeters: 1414,
    depthStrength: 0.88,
    camStart: [0.2, -0.03, 0.34],
    camEnd: [-0.18, 0.1, -0.7],
    yawStart: -0.09,
    yawEnd: 0.08,
    pitchStart: -0.015,
    pitchEnd: 0.035,
    attribution: "Vivu Vietnam · Wikimedia Commons",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Golden_Bridge_above_the_clouds_Ba_Na_Hills_Da_Nang_Vietnam.jpg",
  },
  {
    id: "ha-long-sea",
    sceneCode: "05",
    stageLabel: "Khám phá Vịnh Di Sản",
    name: "Vịnh Hạ Long — Đảo Ti Tốp",
    shortName: "Vịnh Hạ Long",
    province: "Quảng Ninh",
    caption: "Tiến qua các tầng đảo đá vôi vươn lên giữa mặt biển ngọc bích rộng mở.",
    imageUrl: "/images/journey/03-ha-long-bay.jpg",
    depthMapUrl: "/images/journey/03-ha-long-bay-depth.png",
    lat: 20.8589,
    lng: 107.0794,
    altitudeMeters: 180,
    depthStrength: 0.9,
    camStart: [-0.22, 0.06, 0.34],
    camEnd: [0.2, -0.02, -0.7],
    yawStart: 0.09,
    yawEnd: -0.09,
    pitchStart: 0.015,
    pitchEnd: -0.015,
    attribution: "Jakub Hałun · Wikimedia Commons",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:View_of_sea_from_Titov_Island,_Ha_Long_Bay,_Vietnam,_20240128_1337_3732.jpg",
  },
  {
    id: "fansipan-mountain",
    sceneCode: "06",
    stageLabel: "Nóc nhà Đông Dương",
    name: "Đỉnh Fansipan & Biển mây Sa Pa",
    shortName: "Fansipan",
    province: "Lào Cai",
    caption: "Tiến sâu vào biển mây cuồn cuộn trên đỉnh Hoàng Liên Sơn ở độ cao 3.143 m.",
    imageUrl: "/images/journey/04-fansipan-clouds.jpg",
    depthMapUrl: "/images/journey/04-fansipan-clouds-depth.png",
    lat: 22.3033,
    lng: 103.775,
    altitudeMeters: 3143,
    depthStrength: 0.88,
    camStart: [0.18, -0.04, 0.32],
    camEnd: [-0.18, 0.09, -0.7],
    yawStart: -0.08,
    yawEnd: 0.08,
    pitchStart: -0.015,
    pitchEnd: 0.03,
    attribution: "Vivu Vietnam · Wikimedia Commons",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Fansipan_summit_spiritual_complex_bare_tree_sea_of_clouds_Sa_Pa_Vietnam.jpg",
  },
  {
    id: "trang-an-finale",
    sceneCode: "07",
    stageLabel: "Non nước Di sản",
    name: "Quần thể danh thắng Tràng An",
    shortName: "Tràng An",
    province: "Ninh Bình",
    caption: "Lướt êm qua dòng sông xanh và núi đá vôi Tràng An — tiếp tục kéo để quay vòng về Hội An.",
    imageUrl: "/images/journey/05-trang-an.jpg",
    depthMapUrl: "/images/journey/05-trang-an-depth.png",
    lat: 20.2506,
    lng: 105.9375,
    altitudeMeters: 120,
    depthStrength: 0.9,
    camStart: [-0.18, 0.05, 0.32],
    camEnd: [0.18, -0.02, -0.7],
    yawStart: 0.08,
    yawEnd: -0.08,
    pitchStart: 0.01,
    pitchEnd: -0.01,
    attribution: "Wikimedia Commons",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Vietnam,_Ninh_Binh,_Trang_An_Area.jpg",
  },
];

export interface RealWorldJourneyState {
  /** Cyclic wrapped progress in [0, 1) — supports infinite forward AND backward walking */
  progress: number;
  currentIndex: number;
  nextIndex: number;
  prevIndex: number;
  localT: number;
  blend: number;
  lat: number;
  lng: number;
  altitudeMeters: number;
}

export function wrapCyclicProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const mod = value % 1;
  return mod < 0 ? mod + 1 : mod;
}

function smootherstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-6, e1 - e0)));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function plateauLocal(localT: number, holdUntil = 0.14): number {
  if (localT <= holdUntil) return 0;
  const x = Math.max(0, Math.min(1, (localT - holdUntil) / (1 - holdUntil)));
  return x * x * (3 - 2 * x);
}

export function evaluateRealWorldJourney(rawProgress: number): RealWorldJourneyState {
  const p = wrapCyclicProgress(rawProgress);
  const stops = REAL_WORLD_JOURNEY_STOPS;
  const total = stops.length;

  const scaled = p * total;
  const currentIndex = Math.floor(scaled) % total;
  const nextIndex = (currentIndex + 1) % total;
  const prevIndex = (currentIndex - 1 + total) % total;
  const rawLocalT = scaled - Math.floor(scaled);
  // Subtle hoa-kit dwell plateau (first 14% of each stop holds calm focus before walking forward)
  const localT = plateauLocal(rawLocalT, 0.14);

  // Walk deeply through the current viewpoint (0..0.76), then smoothly transition into the next (0.76..1.0)
  const blend = smootherstep(0.76, 1.0, localT);

  const cur = stops[currentIndex];
  const nxt = stops[nextIndex];
  const lat = Number(lerp(cur.lat, nxt.lat, blend).toFixed(4));
  const lng = Number(lerp(cur.lng, nxt.lng, blend).toFixed(4));
  const altitudeMeters = Math.round(lerp(cur.altitudeMeters, nxt.altitudeMeters, blend));

  return {
    progress: p,
    currentIndex,
    nextIndex,
    prevIndex,
    localT,
    blend,
    lat,
    lng,
    altitudeMeters,
  };
}

export function formatCoordinates(lat: number, lng: number): string {
  return `${lat.toFixed(4)}° N · ${lng.toFixed(4)}° E`;
}
