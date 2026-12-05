import type { Product } from '@/types/store';

export type RoomId =
  | 'entrance'
  | 'living-room'
  | 'bedroom'
  | 'kids-room'
  | 'kitchen-dining'
  | 'villa-exterior';

export interface RoomHotspot {
  id: string;
  x: number;
  y: number;
  labelEn: string;
  labelAr: string;
  stateEn: string;
  stateAr: string;
  matchPattern: RegExp;
  fallbackHref: string;
}

export interface SmartRoomConfig {
  id: RoomId;
  nameEn: string;
  nameAr: string;
  headlineEn: string;
  headlineAr: string;
  shortNoteEn: string;
  shortNoteAr: string;
  accentFrom: string;
  accentTo: string;
  glowRgba: string;
  bundleId: 'studio' | '2bed' | '3bed' | 'villa-security' | 'energy';
  shopHref: string;
  hotspots: RoomHotspot[];
  sceneStatus: {
    lightsEn: string;
    lightsAr: string;
    climateEn: string;
    climateAr: string;
    securityEn: string;
    securityAr: string;
    curtainsEn: string;
    curtainsAr: string;
  };
}

export const SMART_ROOMS: SmartRoomConfig[] = [
  {
    id: 'entrance',
    nameEn: 'Entrance',
    nameAr: 'المدخل',
    headlineEn: 'Arrive home without fumbling for keys',
    headlineAr: 'ادخل بيتك بلمسة واحدة بدون مفاتيح',
    shortNoteEn: 'Fingerprint locks, video doorbells, and welcome hallway lights.',
    shortNoteAr: 'قفل ذكي بالبصمة، جرس فيديو، وإضاءة استقبال تشتغل فور وصولك.',
    accentFrom: '#20C589',
    accentTo: '#17CFB9',
    glowRgba: 'rgba(32, 197, 137, 0.24)',
    bundleId: 'villa-security',
    shopHref: '/products?room=entrance',
    hotspots: [
      {
        id: 'entry-lock',
        x: 34,
        y: 52,
        labelEn: 'Smart Door Lock',
        labelAr: 'قفل الباب الذكي',
        stateEn: 'Fingerprint · Locked',
        stateAr: 'بصمة · مؤمّن',
        matchPattern: /\b(lock|levana|lezn|mortise)\b/i,
        fallbackHref: '/products?category=smart-locks',
      },
      {
        id: 'entry-bell',
        x: 62,
        y: 38,
        labelEn: 'Video Intercom',
        labelAr: 'إنتركم وجرس ذكي',
        stateEn: 'HD Live View',
        stateAr: 'بث مباشر',
        matchPattern: /\b(intercom|doorbell|dnake|akubela|camera)\b/i,
        fallbackHref: '/products?category=video-intercom-doorbells',
      },
      {
        id: 'entry-light',
        x: 50,
        y: 20,
        labelEn: 'Welcome Switch',
        labelAr: 'مفتاح إضاءة المدخل',
        stateEn: 'Auto On at Dusk',
        stateAr: 'تلقائي عند الوصول',
        matchPattern: /\b(switch|minir4|tx)\b/i,
        fallbackHref: '/products?category=smart-switches',
      },
    ],
    sceneStatus: {
      lightsEn: 'Entry Auto',
      lightsAr: 'إضاءة تلقائية',
      climateEn: 'Eco Mode',
      climateAr: 'وضع موفر',
      securityEn: 'Door Locked',
      securityAr: 'الباب مقفول',
      curtainsEn: 'Bell Ready',
      curtainsAr: 'الجرس جاهز',
    },
  },
  {
    id: 'living-room',
    nameEn: 'Living Room',
    nameAr: 'غرفة المعيشة',
    headlineEn: 'From bright family time to cinema in one tap',
    headlineAr: 'من أجواء العائلة المشرقة إلى السينما بضغطة',
    shortNoteEn: 'Dimmer scenes, motorized curtains, and pre-cooled AC comfort.',
    shortNoteAr: 'سيناريوهات إضاءة دافئة، ستائر كهربائية، وتكييف جاهز قبل وصولك.',
    accentFrom: '#17CFB9',
    accentTo: '#21B0F2',
    glowRgba: 'rgba(23, 207, 185, 0.24)',
    bundleId: '2bed',
    shopHref: '/products?room=living-room',
    hotspots: [
      {
        id: 'living-lights',
        x: 28,
        y: 30,
        labelEn: 'Touch Wall Switch',
        labelAr: 'مفتاح حائط لمس',
        stateEn: 'Warm 65%',
        stateAr: 'دافئة ٦٥٪',
        matchPattern: /\b(tx ultimate|switch|dimmer)\b/i,
        fallbackHref: '/products?category=smart-switches',
      },
      {
        id: 'living-curtains',
        x: 54,
        y: 44,
        labelEn: 'Smart Curtain',
        labelAr: 'موتور الستارة الذكية',
        stateEn: 'Sheer Open',
        stateAr: 'مفتوحة بهدوء',
        matchPattern: /\b(curtain|blind|shutter|roller)\b/i,
        fallbackHref: '/products?category=curtains-blinds',
      },
      {
        id: 'living-ac',
        x: 76,
        y: 28,
        labelEn: 'Smart AC Control',
        labelAr: 'تحكم ذكي بالتكييف',
        stateEn: 'Cool 23°C',
        stateAr: 'تبريد ٢٣°م',
        matchPattern: /\b(ir remote|thermostat|mcohome)\b/i,
        fallbackHref: '/products?category=climate-energy',
      },
    ],
    sceneStatus: {
      lightsEn: 'Warm 65%',
      lightsAr: 'دافئة ٦٥٪',
      climateEn: 'AC 23°C',
      climateAr: 'تكييف ٢٣°م',
      securityEn: 'Home Armed',
      securityAr: 'حماية منزلية',
      curtainsEn: 'Sheer Open',
      curtainsAr: 'ستارة مفتوحة',
    },
  },
  {
    id: 'bedroom',
    nameEn: 'Bedroom',
    nameAr: 'غرفة النوم',
    headlineEn: 'Wake up to sunlight, fall asleep in one tap',
    headlineAr: 'استيقظ على ضوء الصباح ونَم بلمسة هادئة',
    shortNoteEn: 'Automated sunrise curtains, bedside scene switches, and quiet AC.',
    shortNoteAr: 'ستائر تفتح مع الشروق، مفتاح مشاهد بجانب السرير، وتكييف نوم هادئ.',
    accentFrom: '#38BDF8',
    accentTo: '#8B5CF6',
    glowRgba: 'rgba(139, 92, 246, 0.24)',
    bundleId: 'studio',
    shopHref: '/products?room=bedroom',
    hotspots: [
      {
        id: 'bed-curtain',
        x: 48,
        y: 34,
        labelEn: 'Sunrise Curtains',
        labelAr: 'ستارة الشروق التلقائية',
        stateEn: '7:00 AM Schedule',
        stateAr: 'جدولة ٧:٠٠ ص',
        matchPattern: /\b(curtain|shutter|blind)\b/i,
        fallbackHref: '/products?category=curtains-blinds',
      },
      {
        id: 'bed-scene',
        x: 26,
        y: 58,
        labelEn: 'Bedside Scene Switch',
        labelAr: 'ريموت مشاهد بجانب السرير',
        stateEn: 'Goodnight Tap',
        stateAr: 'وضع النوم',
        matchPattern: /\b(switchman|r5|minir4m|switch)\b/i,
        fallbackHref: '/products?category=smart-switches',
      },
      {
        id: 'bed-climate',
        x: 74,
        y: 46,
        labelEn: 'Climate Sensor',
        labelAr: 'حساس الحرارة والرطوبة',
        stateEn: 'Sleep 24°C',
        stateAr: 'نوم ٢٤°م',
        matchPattern: /\b(snzb-02|temperature|thermostat|ir remote)\b/i,
        fallbackHref: '/products?category=climate-energy',
      },
    ],
    sceneStatus: {
      lightsEn: 'Night 15%',
      lightsAr: 'ليلي ١٥٪',
      climateEn: 'Sleep 24°C',
      climateAr: 'نوم ٢٤°م',
      securityEn: 'Window Sealed',
      securityAr: 'النوافذ مؤمّنة',
      curtainsEn: 'Closed 100%',
      curtainsAr: 'مغلقة ١٠٠٪',
    },
  },
  {
    id: 'kids-room',
    nameEn: 'Kids Room',
    nameAr: 'غرفة الأطفال',
    headlineEn: 'Check in anytime without opening the door',
    headlineAr: 'اطمئن على أطفالك بهدوء في أي لحظة',
    shortNoteEn: 'Pan-tilt indoor camera, gentle night glow, and safe plug timers.',
    shortNoteAr: 'كاميرا داخلية متحركة، إضاءة ليلية ناعمة، ومؤقتات أمان للمقابس.',
    accentFrom: '#2DD4BF',
    accentTo: '#F59E0B',
    glowRgba: 'rgba(245, 158, 11, 0.22)',
    bundleId: 'studio',
    shopHref: '/products?room=kids-room',
    hotspots: [
      {
        id: 'kids-cam',
        x: 68,
        y: 28,
        labelEn: 'Indoor Pan Camera',
        labelAr: 'كاميرا داخلية ٣٦٠°',
        stateEn: '2K Live View',
        stateAr: 'رؤية ليلية واضحة',
        matchPattern: /\b(c6|cam-pt2|indoor|pan)\b/i,
        fallbackHref: '/products?category=cameras',
      },
      {
        id: 'kids-light',
        x: 32,
        y: 48,
        labelEn: 'Soft Night Light',
        labelAr: 'إضاءة ليلية هادئة',
        stateEn: 'Warm 10%',
        stateAr: 'دافئة ١٠٪',
        matchPattern: /\b(bulb|strip|dimmer|switch)\b/i,
        fallbackHref: '/products?category=lighting',
      },
      {
        id: 'kids-sensor',
        x: 52,
        y: 62,
        labelEn: 'Room Temp Monitor',
        labelAr: 'مراقب حرارة الغرفة',
        stateEn: '24.5°C Ideal',
        stateAr: '٢٤.٥°م مثالية',
        matchPattern: /\b(snzb-02|temperature|sensor|plug)\b/i,
        fallbackHref: '/products?category=smart-sensors',
      },
    ],
    sceneStatus: {
      lightsEn: 'Nightlight',
      lightsAr: 'إضاءة ليلية',
      climateEn: 'Room 24.5°C',
      climateAr: 'حرارة ٢٤.٥°م',
      securityEn: 'Cam Active',
      securityAr: 'كاميرا نشطة',
      curtainsEn: 'Safe Lock',
      curtainsAr: 'قفل أمان',
    },
  },
  {
    id: 'kitchen-dining',
    nameEn: 'Kitchen & Dining',
    nameAr: 'المطبخ والسفرة',
    headlineEn: 'Safer appliances and effortless dinner lighting',
    headlineAr: 'أمان ذكي للأجهزة وإضاءة مثالية للسفرة',
    shortNoteEn: 'Water-leak & smoke sensors, heavy-duty power meters, and dining scenes.',
    shortNoteAr: 'حساسات تسريب مياه ودخان، عدادات طاقة للأحمال، وإضاءة سفرة دافئة.',
    accentFrom: '#F59E0B',
    accentTo: '#17CFB9',
    glowRgba: 'rgba(245, 158, 11, 0.22)',
    bundleId: 'energy',
    shopHref: '/products?room=kitchen-dining',
    hotspots: [
      {
        id: 'kitchen-safety',
        x: 34,
        y: 64,
        labelEn: 'Water Leak & Smoke',
        labelAr: 'حساس تسريب ودخان',
        stateEn: 'Dry & Protected',
        stateAr: 'حماية نشطة',
        matchPattern: /\b(water|leak|smoke|snzb-05)\b/i,
        fallbackHref: '/products?category=smart-sensors',
      },
      {
        id: 'kitchen-power',
        x: 64,
        y: 46,
        labelEn: 'Smart Power Meter',
        labelAr: 'عداد وقاطع طاقة ذكي',
        stateEn: 'Live kWh Track',
        stateAr: 'قياس الاستهلاك',
        matchPattern: /\b(pow|plug|meter)\b/i,
        fallbackHref: '/products?category=smart-plugs',
      },
      {
        id: 'dining-lights',
        x: 48,
        y: 26,
        labelEn: 'Dining Pendant Switch',
        labelAr: 'مفتاح إضاءة السفرة',
        stateEn: 'Dinner Scene',
        stateAr: 'مشهد العشاء',
        matchPattern: /\b(minir4m|tx|switch)\b/i,
        fallbackHref: '/products?category=smart-switches',
      },
    ],
    sceneStatus: {
      lightsEn: 'Dining Warm',
      lightsAr: 'إضاءة دافئة',
      climateEn: '0.8 kW Live',
      climateAr: 'قياس فوري',
      securityEn: 'Leak Guard ON',
      securityAr: 'حماية التسريب',
      curtainsEn: 'Plugs Timed',
      curtainsAr: 'مؤقت المقابس',
    },
  },
  {
    id: 'villa-exterior',
    nameEn: 'Villa Exterior',
    nameAr: 'خارج الفيلا',
    headlineEn: 'Eyes on every gate, garden, and perimeter',
    headlineAr: 'رؤية واضحة وحماية لكل بوابة وحديقة',
    shortNoteEn: 'Weatherproof outdoor cameras, dusk garden lights, and perimeter sensors.',
    shortNoteAr: 'كاميرات خارجية مقاومة للعوامل الجوية، إنارة حدائق، وحساسات محيط.',
    accentFrom: '#21B0F2',
    accentTo: '#20C589',
    glowRgba: 'rgba(33, 176, 242, 0.24)',
    bundleId: 'villa-security',
    shopHref: '/products?room=villa-exterior',
    hotspots: [
      {
        id: 'ext-camera',
        x: 68,
        y: 30,
        labelEn: 'Outdoor Camera',
        labelAr: 'كاميرا مراقبة خارجية',
        stateEn: 'Weatherproof HD',
        stateAr: 'مقاومة للطقس',
        matchPattern: /\b(outdoor|cam-b1p|c425|eb3|camera)\b/i,
        fallbackHref: '/products?category=cameras',
      },
      {
        id: 'ext-gate',
        x: 30,
        y: 54,
        labelEn: 'Perimeter & Gate',
        labelAr: 'تأمين البوابة والمداخل',
        stateEn: 'Armed',
        stateAr: 'مؤمّنة',
        matchPattern: /\b(door|access|lock|siren|sensor)\b/i,
        fallbackHref: '/products?category=security-access-control',
      },
      {
        id: 'ext-lights',
        x: 52,
        y: 66,
        labelEn: 'Garden Flood Switch',
        labelAr: 'تحكم إنارة الحديقة',
        stateEn: 'Sunset Schedule',
        stateAr: 'تشغيل مع الغروب',
        matchPattern: /\b(minir4|pow|switch|outdoor)\b/i,
        fallbackHref: '/products?category=smart-switches',
      },
    ],
    sceneStatus: {
      lightsEn: 'Garden Dusk',
      lightsAr: 'إنارة الحديقة',
      climateEn: 'Outdoor Rated',
      climateAr: 'مقاوم للطقس',
      securityEn: 'Perimeter ON',
      securityAr: 'المحيط مؤمّن',
      curtainsEn: 'Gate Guarded',
      curtainsAr: 'البوابة مراقبة',
    },
  },
];

export function isRoomId(value: string | null | undefined): value is RoomId {
  return SMART_ROOMS.some((room) => room.id === value);
}

export function getRoomConfig(roomId: RoomId): SmartRoomConfig {
  return SMART_ROOMS.find((room) => room.id === roomId) ?? SMART_ROOMS[0];
}

export function matchesProductRoom(product: Product, roomId: RoomId): boolean {
  const catSlug = (product.category?.slug || '').toLowerCase();
  const name = (product.name || '').toLowerCase();

  switch (roomId) {
    case 'entrance':
      return (
        ['smart-locks', 'video-intercom-doorbells', 'security-access-control'].includes(catSlug) ||
        /\b(lock|intercom|doorbell|door|fingerprint|rfid|access)\b/i.test(name)
      );
    case 'living-room':
      return (
        ['smart-switches', 'curtains-blinds', 'climate-energy', 'lighting', 'smart-panels', 'smart-hubs'].includes(catSlug) ||
        /\b(switch|dimmer|curtain|ir remote|scene|strip|panel|bridge)\b/i.test(name)
      );
    case 'bedroom':
      return (
        ['curtains-blinds', 'smart-switches', 'lighting', 'climate-energy', 'smart-sensors'].includes(catSlug) ||
        /\b(curtain|blind|dimmer|bulb|temperature|presence|thermostat|ir remote)\b/i.test(name)
      );
    case 'kids-room':
      if (/\boutdoor\b/i.test(name)) return false;
      return (
        ['cameras', 'smart-sensors', 'smart-plugs', 'lighting'].includes(catSlug) ||
        /\b(indoor|pan|tilt|c6|pt2|plug|bulb|temp|humidity|motion)\b/i.test(name)
      );
    case 'kitchen-dining':
      return (
        ['smart-plugs', 'smart-sensors', 'smart-switches', 'climate-energy'].includes(catSlug) ||
        /\b(plug|pow|meter|water|leak|smoke|gas|switch)\b/i.test(name)
      );
    case 'villa-exterior':
      return (
        ['cameras', 'security-access-control', 'smart-locks', 'networking'].includes(catSlug) ||
        /\b(outdoor|solar|battery|ip6\d?|weather|cam-b1|gate|siren|smoke|water|leak)\b/i.test(name)
      );
    default:
      return true;
  }
}

const ROOM_PREFERRED_SLUGS: Record<RoomId, string[]> = {
  entrance: [
    'levana-k1i-black-fingerprint-smart-door-lock',
    'lezn-k80-black-2393',
    'zigbee-door-and-window-sensor-2030',
  ],
  'living-room': [
    'sonoff-tx-ultimate-smart-touch-wall-switch-t5',
    'wifi-ir-remote-control-2069',
    'sonoff-switchman-r5-white-scene-controller-1114',
  ],
  bedroom: [
    'smart-curtain-3-meters-1305',
    'sonoff-mini-extreme-wi-fi-smart-switch-matter-enabled-minir4m',
    'sonoff-snzb-02d-zigbee-lcd-smart-temperature-humidity-sensor',
  ],
  'kids-room': [
    'ezviz-c6-2k-pan-tilt-indoor-camera',
    'sonoff-cam-pan-tilt-2-smart-indoor-home-security-camera-cam-pt2',
    'sonoff-zigbee-motion-sensor-snzb-03p',
  ],
  'kitchen-dining': [
    'sonoff-pow-elite-smart-power-meter-switch-powr320d',
    'sonoff-zigbee-water-leak-sensor-snzb-05p',
    'zigbee-smoke-sensor-without-battery-2055',
  ],
  'villa-exterior': [
    'sonoff-cam-outdoor-smart-security-camera-cam-b1p',
    'smart-lock-panda-2625-i18-cat-eye-1594',
    'sonoff-zigbee-bridge-ultra-zbbridge-u',
  ],
};

export function pickRoomProducts(products: Product[], roomId: RoomId, limit = 3): Product[] {
  const nonAccessory = products.filter(
    (p) => !/\b(belt|bracket|cable|adapter|gigabit|unmanaged)\b/i.test(`${p.name} ${p.slug}`),
  );
  const inStockMatches = nonAccessory.filter((p) => (p.stock ?? 0) > 0 && matchesProductRoom(p, roomId));
  const anyMatches = nonAccessory.filter((p) => matchesProductRoom(p, roomId));
  const fallbackPool = nonAccessory.filter((p) => (p.stock ?? 0) > 0);

  const selected: Product[] = [];
  const seenIds = new Set<string>();
  const seenCats = new Set<string>();
  const seenImages = new Set<string>();

  const tryAdd = (candidate: Product | undefined, preferDistinctCategory: boolean) => {
    if (!candidate || selected.length >= limit || !candidate.id || seenIds.has(candidate.id)) return;
    const catKey = candidate.category?.slug || candidate.category_id || '';
    const imgKey = candidate.image_url || '';
    if (preferDistinctCategory && catKey && seenCats.has(catKey)) return;
    if (preferDistinctCategory && imgKey && seenImages.has(imgKey)) return;
    seenIds.add(candidate.id);
    if (catKey) seenCats.add(catKey);
    if (imgKey) seenImages.add(imgKey);
    selected.push(candidate);
  };

  for (const slug of ROOM_PREFERRED_SLUGS[roomId] ?? []) {
    const preferred = nonAccessory.find((p) => p.slug === slug && (p.stock ?? 0) > 0);
    tryAdd(preferred, false);
  }
  for (const p of inStockMatches) tryAdd(p, true);
  for (const p of inStockMatches) tryAdd(p, false);
  for (const p of anyMatches) tryAdd(p, true);
  for (const p of anyMatches) tryAdd(p, false);
  for (const p of fallbackPool) tryAdd(p, true);
  for (const p of products) tryAdd(p, false);

  return selected.slice(0, limit);
}
