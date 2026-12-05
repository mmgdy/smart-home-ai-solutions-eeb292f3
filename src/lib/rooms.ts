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
  bundleId: 'studio' | '2bed' | '3bed' | 'villa-security' | 'energy' | 'villa-full';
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
    headlineEn: '11:40pm, still on the couch, and the door is taken care of',
    headlineAr: '١١:٤٠ بالليل، وانت قاعد مكانك والباب متطمن عليه',
    shortNoteEn: 'No walking back down the hall to twist the handle — one quiet glance tells you the latch is sealed.',
    shortNoteAr: 'من غير ما تقوم تلف على الباب آخر الليل، نظرة واحدة على موبايلك تطمّنك إنه مقفول ومأمن.',
    accentFrom: '#20C589',
    accentTo: '#17CFB9',
    glowRgba: 'rgba(32, 197, 137, 0.25)',
    bundleId: 'villa-security',
    shopHref: '/products?room=entrance',
    hotspots: [
      {
        id: 'entry-lock',
        x: 34,
        y: 54,
        labelEn: 'Front Door',
        labelAr: 'باب الشقة',
        stateEn: 'Locked for Night',
        stateAr: 'مقفول ومأمن',
        matchPattern: /\b(lock|levana|lezn|mortise)\b/i,
        fallbackHref: '/products?category=smart-locks',
      },
      {
        id: 'entry-bell',
        x: 65,
        y: 40,
        labelEn: 'Door View',
        labelAr: 'رؤية المدخل',
        stateEn: 'Clear Outside',
        stateAr: 'واضح أمام الباب',
        matchPattern: /\b(intercom|doorbell|dnake|akubela|camera)\b/i,
        fallbackHref: '/products?category=video-intercom-doorbells',
      },
      {
        id: 'entry-light',
        x: 49,
        y: 22,
        labelEn: 'Hallway Light',
        labelAr: 'نور الطرقة',
        stateEn: 'Welcomes You In',
        stateAr: 'ينوّر مع وصولك',
        matchPattern: /\b(switch|minir4|tx)\b/i,
        fallbackHref: '/products?category=smart-switches',
      },
    ],
    sceneStatus: {
      lightsEn: 'Hallway Soft',
      lightsAr: 'طرقة دافئة',
      climateEn: 'Resting',
      climateAr: 'هادئ',
      securityEn: 'Door Sealed',
      securityAr: 'الباب مقفول',
      curtainsEn: 'Entry Ready',
      curtainsAr: 'المدخل جاهز',
    },
  },
  {
    id: 'living-room',
    nameEn: 'Living Room',
    nameAr: 'غرفة المعيشة',
    headlineEn: 'Friday night, the lights soften and the film begins',
    headlineAr: 'الجمعة بالليل، النور يهدى والفيلم يبدأ',
    shortNoteEn: 'Ceiling glare melts into warm amber, curtains draw shut against street noise, and cool air settles over the sofa.',
    shortNoteAr: 'وهج السقف يذوب في دفء خافت، والستائر تقفل على زحمة الشارع، والجو يبرد على مقاس القعدة.',
    accentFrom: '#17CFB9',
    accentTo: '#8B5CF6',
    glowRgba: 'rgba(139, 92, 246, 0.24)',
    bundleId: '2bed',
    shopHref: '/products?room=living-room',
    hotspots: [
      {
        id: 'living-lights',
        x: 26,
        y: 30,
        labelEn: 'Cinema Glow',
        labelAr: 'نور السهرة',
        stateEn: 'Softened 20%',
        stateAr: 'خافت ٢٠٪',
        matchPattern: /\b(tx ultimate|switch|dimmer)\b/i,
        fallbackHref: '/products?category=smart-switches',
      },
      {
        id: 'living-curtains',
        x: 53,
        y: 44,
        labelEn: 'Balcony Curtain',
        labelAr: 'ستارة البلكونة',
        stateEn: 'Closed Quietly',
        stateAr: 'مقفولة بهدوء',
        matchPattern: /\b(curtain|blind|shutter|roller)\b/i,
        fallbackHref: '/products?category=curtains-blinds',
      },
      {
        id: 'living-ac',
        x: 77,
        y: 27,
        labelEn: 'Cool Breeze',
        labelAr: 'تكييف الصالة',
        stateEn: 'Steady 23°C',
        stateAr: 'ثابت ٢٣°م',
        matchPattern: /\b(ir remote|thermostat|mcohome)\b/i,
        fallbackHref: '/products?category=climate-energy',
      },
    ],
    sceneStatus: {
      lightsEn: 'Warm Cinema',
      lightsAr: 'سينما دافئة',
      climateEn: 'Cool 23°C',
      climateAr: '٢٣°م منعش',
      securityEn: 'Home Calm',
      securityAr: 'البيت هادئ',
      curtainsEn: 'Street Sealed',
      curtainsAr: 'مغلقة بهدوء',
    },
  },
  {
    id: 'bedroom',
    nameEn: 'Bedroom',
    nameAr: 'غرفة النوم',
    headlineEn: '6am, awake before the alarm, and your back does not hurt',
    headlineAr: '٦ الصبح، تصحى قبل المنبه وظهرك مش واجعك',
    shortNoteEn: 'First daylight slips across the pillow gradually after a night where the AC never froze the room at 3am.',
    shortNoteAr: 'أول شعاع شمس يدخل على مهله بعد ليلة التكييف فيها ما تلّجش الأوضة الفجر.',
    accentFrom: '#F59E0B',
    accentTo: '#38BDF8',
    glowRgba: 'rgba(245, 158, 11, 0.24)',
    bundleId: 'studio',
    shopHref: '/products?room=bedroom',
    hotspots: [
      {
        id: 'bed-curtain',
        x: 50,
        y: 32,
        labelEn: 'Morning Window',
        labelAr: 'شباك الشروق',
        stateEn: 'Parting at 6:00am',
        stateAr: 'تفتح ٦:٠٠ ص',
        matchPattern: /\b(curtain|shutter|blind)\b/i,
        fallbackHref: '/products?category=curtains-blinds',
      },
      {
        id: 'bed-scene',
        x: 24,
        y: 60,
        labelEn: 'Bedside Reach',
        labelAr: 'لمسة جنب السرير',
        stateEn: 'One-Tap Sleep',
        stateAr: 'نوم بلمسة',
        matchPattern: /\b(switchman|r5|minir4m|switch)\b/i,
        fallbackHref: '/products?category=smart-switches',
      },
      {
        id: 'bed-climate',
        x: 76,
        y: 46,
        labelEn: 'Night Comfort',
        labelAr: 'هدوء الجو ليلاً',
        stateEn: 'Gentle 24°C',
        stateAr: '٢٤°م مريح',
        matchPattern: /\b(snzb-02|temperature|thermostat|ir remote)\b/i,
        fallbackHref: '/products?category=climate-energy',
      },
    ],
    sceneStatus: {
      lightsEn: 'Sunrise Glow',
      lightsAr: 'دفء الشروق',
      climateEn: 'Gentle 24°C',
      climateAr: '٢٤°م مريح',
      securityEn: 'Rest Quiet',
      securityAr: 'نوم هادئ',
      curtainsEn: 'Opening Slow',
      curtainsAr: 'تفتح ببطء',
    },
  },
  {
    id: 'kids-room',
    nameEn: 'Kids Room',
    nameAr: 'غرفة الأطفال',
    headlineEn: 'From the couch, check on them without getting up',
    headlineAr: 'من الكنبة، تطمّن عليهم من غير ما تقوم',
    shortNoteEn: 'No creaking door hinge to wake a light sleeper — see them breathing peacefully and check that the room feels cozy.',
    shortNoteAr: 'من غير تزييقة باب تصحّيهم، تشوفهم نايمين في أمان وتطمّن إن جو الأوضة مريح.',
    accentFrom: '#38BDF8',
    accentTo: '#2DD4BF',
    glowRgba: 'rgba(56, 189, 248, 0.23)',
    bundleId: '3bed',
    shopHref: '/products?room=kids-room',
    hotspots: [
      {
        id: 'kids-cam',
        x: 70,
        y: 28,
        labelEn: 'Quiet Peek',
        labelAr: 'نظرة هادئة',
        stateEn: 'Clear Night View',
        stateAr: 'رؤية ليلية صافية',
        matchPattern: /\b(c6|cam-pt2|indoor|pan)\b/i,
        fallbackHref: '/products?category=cameras',
      },
      {
        id: 'kids-light',
        x: 30,
        y: 50,
        labelEn: 'Bedtime Glow',
        labelAr: 'نور النوم الهادي',
        stateEn: 'Soft Amber',
        stateAr: 'خافت دافئ',
        matchPattern: /\b(bulb|strip|dimmer|switch)\b/i,
        fallbackHref: '/products?category=lighting',
      },
      {
        id: 'kids-sensor',
        x: 52,
        y: 64,
        labelEn: 'Cozy Air',
        labelAr: 'حرارة مريحة',
        stateEn: '24.5°C Calm',
        stateAr: '٢٤.٥°م لطيفة',
        matchPattern: /\b(snzb-02|temperature|sensor|plug)\b/i,
        fallbackHref: '/products?category=smart-sensors',
      },
    ],
    sceneStatus: {
      lightsEn: 'Soft Nightlight',
      lightsAr: 'نور ليلي ناعم',
      climateEn: '24.5°C Cozy',
      climateAr: '٢٤.٥°م دافئ',
      securityEn: 'Sleeping Soundly',
      securityAr: 'نوم مطمّن',
      curtainsEn: 'Hushed Room',
      curtainsAr: 'هدوء تام',
    },
  },
  {
    id: 'kitchen-dining',
    nameEn: 'Kitchen & Dining',
    nameAr: 'المطبخ والسفرة',
    headlineEn: 'Hands busy, home listening',
    headlineAr: 'ايدك مشغولة، والبيت سامعك',
    shortNoteEn: 'Carrying hot dishes to the table at 8pm — warm pendant lights come up on cue while hidden corners stay watched.',
    shortNoteAr: 'شايل الأطباق السخنة للسفرة ٨ بالليل — الإضاءة تظبط لوحدها وتحت الحوض متأمن بصمت.',
    accentFrom: '#F59E0B',
    accentTo: '#17CFB9',
    glowRgba: 'rgba(245, 158, 11, 0.23)',
    bundleId: 'energy',
    shopHref: '/products?room=kitchen-dining',
    hotspots: [
      {
        id: 'dining-lights',
        x: 48,
        y: 25,
        labelEn: 'Dinner Table',
        labelAr: 'نور السفرة',
        stateEn: 'Warm Gathering',
        stateAr: 'دفء العيلة',
        matchPattern: /\b(minir4m|tx|switch)\b/i,
        fallbackHref: '/products?category=smart-switches',
      },
      {
        id: 'kitchen-safety',
        x: 32,
        y: 65,
        labelEn: 'Under the Sink',
        labelAr: 'تحت الحوض',
        stateEn: 'Dry & Watched',
        stateAr: 'جاف ومؤمّن',
        matchPattern: /\b(water|leak|smoke|snzb-05)\b/i,
        fallbackHref: '/products?category=smart-sensors',
      },
      {
        id: 'kitchen-power',
        x: 68,
        y: 48,
        labelEn: 'Heavy Loads',
        labelAr: 'أجهزة المطبخ',
        stateEn: 'No Forgotten Load',
        stateAr: 'بلا حمل منسي',
        matchPattern: /\b(pow|plug|meter)\b/i,
        fallbackHref: '/products?category=smart-plugs',
      },
    ],
    sceneStatus: {
      lightsEn: 'Dinner Warmth',
      lightsAr: 'إضاءة العشاء',
      climateEn: 'Loads Watched',
      climateAr: 'متابعة الأحمال',
      securityEn: 'Sink & Stove Safe',
      securityAr: 'المطبخ آمن',
      curtainsEn: 'Voice Ready',
      curtainsAr: 'جاهز لصوتك',
    },
  },
  {
    id: 'villa-exterior',
    nameEn: 'Villa Exterior',
    nameAr: 'خارج الفيلا',
    headlineEn: 'Come home to a house already lit and waiting',
    headlineAr: 'ترجع تلاقي البيت منوّر ومستنيك',
    shortNoteEn: 'Turn into the driveway after sunset to glowing garden steps and a clear view of the gate before you step out.',
    shortNoteAr: 'تدخل بالعربية بعد الغروب تلاقي ممرات الجنينة منوّرة والبوابة قدّام عينك قبل ما تنزل.',
    accentFrom: '#21B0F2',
    accentTo: '#20C589',
    glowRgba: 'rgba(33, 176, 242, 0.24)',
    bundleId: 'villa-full',
    shopHref: '/products?room=villa-exterior',
    hotspots: [
      {
        id: 'ext-lights',
        x: 52,
        y: 66,
        labelEn: 'Garden Path',
        labelAr: 'ممر الحديقة',
        stateEn: 'Lit at Sunset',
        stateAr: 'ينوّر مع الغروب',
        matchPattern: /\b(minir4|pow|switch|outdoor)\b/i,
        fallbackHref: '/products?category=smart-switches',
      },
      {
        id: 'ext-camera',
        x: 69,
        y: 29,
        labelEn: 'Driveway Eye',
        labelAr: 'عين الممر الخارجي',
        stateEn: 'Clear After Dark',
        stateAr: 'واضحة بالليل',
        matchPattern: /\b(outdoor|cam-b1p|c425|eb3|camera)\b/i,
        fallbackHref: '/products?category=cameras',
      },
      {
        id: 'ext-gate',
        x: 29,
        y: 53,
        labelEn: 'Main Gate',
        labelAr: 'البوابة الرئيسية',
        stateEn: 'Guarded',
        stateAr: 'مؤمّنة',
        matchPattern: /\b(door|access|lock|panda|siren|sensor)\b/i,
        fallbackHref: '/products?category=security-access-control',
      },
    ],
    sceneStatus: {
      lightsEn: 'Sunset Path',
      lightsAr: 'ممر الغروب',
      climateEn: 'All-Weather',
      climateAr: 'صامد للطقس',
      securityEn: 'Gate Watched',
      securityAr: 'البوابة محمية',
      curtainsEn: 'Welcome Home',
      curtainsAr: 'أهلاً بعودتك',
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
