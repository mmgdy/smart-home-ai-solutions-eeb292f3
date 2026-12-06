import type { Product } from '@/types/store';
import {
  MINI_DIM_SLUG,
  MINIR4M_SLUG,
  SCENE_IMAGES,
  type SceneHotspotConfig,
} from '@/lib/sceneVisuals';

export type RoomId =
  | 'entrance'
  | 'living-room'
  | 'bedroom'
  | 'kids-room'
  | 'kitchen-dining'
  | 'villa-exterior';

export interface AlternateRoomScene {
  id: string;
  labelEn: string;
  labelAr: string;
  imageSrc: string;
  imageAltEn: string;
  imageAltAr: string;
  headlineEn: string;
  headlineAr: string;
  shortNoteEn: string;
  shortNoteAr: string;
  hotspots: SceneHotspotConfig[];
}

export interface SmartRoomConfig {
  id: RoomId;
  nameEn: string;
  nameAr: string;
  imageSrc: string;
  imageAltEn: string;
  imageAltAr: string;
  headlineEn: string;
  headlineAr: string;
  shortNoteEn: string;
  shortNoteAr: string;
  glowRgba: string;
  bundleId: 'studio' | '2bed' | '3bed' | 'villa-security' | 'energy' | 'villa-full';
  shopHref: string;
  hotspots: SceneHotspotConfig[];
  alternateScene?: AlternateRoomScene;
}

export const KITCHEN_ENERGY_HOTSPOTS: SceneHotspotConfig[] = [
  {
    id: 'kitchen-energy-ac',
    x: 77,
    y: 11,
    pinLabelEn: 'AC Smart Control',
    pinLabelAr: 'تحكم التكييف الذكي',
    targetKind: 'product',
    preferredSlugs: ['wifi-ir-remote-control-2069'],
    productMatch: /\b(wifi ir remote|ir remote)\b/i,
    categorySlug: 'climate-energy',
    fallbackHref: '/products?category=climate-energy',
    fallbackTitleEn: 'Smart AC & Climate Control',
    fallbackTitleAr: 'تحكم التكييف والمناخ الذكي',
    benefitEn: 'Remembered the AC after leaving? Turn it off on the way from your phone.',
    benefitAr: 'خرجت وافتكرت التكييف؟ اطفيه وانت في الطريق من موبايلك.',
    ctaLabelEn: 'View IR Remote',
    ctaLabelAr: 'عرض الريموت الذكي',
  },
  {
    id: 'kitchen-energy-monitor',
    x: 67,
    y: 44,
    pinLabelEn: 'Energy Monitor',
    pinLabelAr: 'عداد وقاطع الطاقة الذكي',
    targetKind: 'product',
    preferredSlugs: [
      'sonoff-powr3-high-power-smart-switch',
      'sonoff-pow-elite-smart-power-meter-switch-powr320d',
    ],
    productMatch: /\b(powr3|pow elite|power meter)\b/i,
    categorySlug: 'climate-energy',
    fallbackHref: '/products?category=climate-energy',
    fallbackTitleEn: 'Smart Energy Monitors',
    fallbackTitleAr: 'أجهزة قياس ومراقبة الطاقة',
    benefitEn: 'Watches heavy circuits in real time so month-end bills stay calm.',
    benefitAr: 'يراقب الأحمال الثقيلة لحظياً عشان فاتورة آخر الشهر تيجي أهدى.',
    ctaLabelEn: 'View Energy Switch',
    ctaLabelAr: 'عرض قاطع الطاقة',
  },
  {
    id: 'kitchen-energy-plug',
    x: 85,
    y: 45,
    pinLabelEn: 'Smart Plug',
    pinLabelAr: 'الفيشة الذكية',
    targetKind: 'category',
    preferredSlugs: [
      'avatto-tuya-wifi-smart-plug-16a-with-energy-monitoring-compatible-with-alexa-google-home',
      'aqara-smart-plug-eu-version',
    ],
    categorySlug: 'smart-plugs',
    fallbackHref: '/products?category=smart-plugs',
    fallbackTitleEn: 'Smart Plugs',
    fallbackTitleAr: 'البرايز والفيش الذكية',
    benefitEn: 'Schedules coffee makers and cuts standby power on kitchen sockets.',
    benefitAr: 'تجدول ماكينة القهوة وتفصل الاستهلاك المهدر عن الفيش تلقائياً.',
    ctaLabelEn: 'Explore Plugs',
    ctaLabelAr: 'تصفح الفيش الذكية',
  },
  {
    id: 'kitchen-energy-appliances',
    x: 88,
    y: 73,
    pinLabelEn: 'Energy Saving Kit',
    pinLabelAr: 'باقة توفير الطاقة',
    targetKind: 'bundle',
    bundleId: 'energy',
    preferredSlugs: ['sonoff-powr3-high-power-smart-switch'],
    fallbackHref: '/bundles#energy',
    fallbackTitleEn: 'Energy Saving Kit',
    fallbackTitleAr: 'باقة توفير الطاقة',
    benefitEn: 'A calmer bill without feeling restricted — complete energy package with free install.',
    benefitAr: 'فاتورة أهدى من غير ما تحس إنك مقصّر — باقة متكاملة شاملة التركيب مجاناً.',
    ctaLabelEn: 'View Energy Kit',
    ctaLabelAr: 'عرض الباقة',
  },
];

export const BEDROOM_SCENE_HOTSPOTS: SceneHotspotConfig[] = [
  {
    id: 'bedroom-sensor',
    x: 54,
    y: 24,
    pinLabelEn: 'Climate Sensor',
    pinLabelAr: 'حساس الحرارة والرطوبة',
    targetKind: 'product',
    preferredSlugs: ['sonoff-snzb-02d-zigbee-lcd-smart-temperature-humidity-sensor'],
    productMatch: /\b(snzb-02d|temperature.*humidity)\b/i,
    categorySlug: 'smart-sensors',
    fallbackHref: '/products?category=smart-sensors',
    fallbackTitleEn: 'Smart Temperature Sensors',
    fallbackTitleAr: 'حساسات الحرارة والرطوبة',
    benefitEn: 'Keeps bedroom comfort balanced all night so you wake refreshed at 6am.',
    benefitAr: 'يحافظ على اعتدال حرارة الأوضة طول الليل لتصحى مرتاح ٦ الصبح.',
    ctaLabelEn: 'View SNZB-02D',
    ctaLabelAr: 'عرض الحساس',
  },
  {
    id: 'bedroom-switch',
    x: 54,
    y: 37,
    pinLabelEn: 'Bedside Wall Switch (On/Off)',
    pinLabelAr: 'مفتاح الحائط الذكي',
    targetKind: 'product',
    preferredSlugs: [MINIR4M_SLUG],
    productMatch: /\b(minir4m)\b/i,
    categorySlug: 'smart-switches',
    fallbackHref: '/products?category=smart-switches',
    fallbackTitleEn: 'Smart Switches',
    fallbackTitleAr: 'المفاتيح الذكية',
    benefitEn: 'Turn off bedroom and hallway lights from under the covers in a single tap.',
    benefitAr: 'اطفِ إضاءة الأوضة والطرقة وانت على السرير بلمسة واحدة.',
    ctaLabelEn: 'View Switch',
    ctaLabelAr: 'عرض المفتاح',
  },
  {
    id: 'bedroom-curtains',
    x: 76,
    y: 35,
    pinLabelEn: 'Sunrise Curtains',
    pinLabelAr: 'ستائر الشروق الذكية',
    targetKind: 'category',
    preferredSlugs: ['smart-curtain-3-meters-1305'],
    categorySlug: 'curtains-blinds',
    fallbackHref: '/products?category=curtains-blinds',
    fallbackTitleEn: 'Smart Curtains & Blinds',
    fallbackTitleAr: 'الستائر والشيش الذكي',
    benefitEn: '6am — sheer curtains part silently so morning sunlight wakes you gently.',
    benefitAr: '٦ الصبح — الستائر تفتح بهدوء عشان نور الشمس يصحّيك مش المنبه.',
    ctaLabelEn: 'Explore Curtains',
    ctaLabelAr: 'تصفح الستائر',
  },
  {
    id: 'bedroom-pendant',
    x: 36,
    y: 34,
    pinLabelEn: 'Bedside Pendant Dimmer · MINI-DIM',
    pinLabelAr: 'ديمر الإضاءة الجانبية · MINI-DIM',
    targetKind: 'product',
    preferredSlugs: [MINI_DIM_SLUG],
    productMatch: /\b(mini-dim|dimmer)\b/i,
    categorySlug: 'smart-switches',
    fallbackHref: '/products?category=smart-switches',
    fallbackTitleEn: 'Smart Dimmer Switches',
    fallbackTitleAr: 'مفاتيح التعتيم الذكية',
    benefitEn: 'Dims the bedside pendant to a calm amber glow before sleep and eases on at dawn.',
    benefitAr: 'يهدّي الإضاءة الجانبية لدفء مريح قبل النوم ويعليها بنعومة مع الصباح.',
    ctaLabelEn: 'View Dimmer',
    ctaLabelAr: 'عرض الديمر',
  },
];

export const SMART_ROOMS: SmartRoomConfig[] = [
  {
    id: 'entrance',
    nameEn: 'Entrance',
    nameAr: 'المدخل',
    imageSrc: SCENE_IMAGES.heroAway,
    imageAltEn: 'Smart Egyptian apartment entrance with fingerprint lock, camera, wall sensor, and phone status',
    imageAltAr: 'مدخل شقة ذكية في مصر مع قفل ذكي وكاميرا وحساس باب',
    headlineEn: '11:40pm, still on the couch, and the door is taken care of',
    headlineAr: '١١:٤٠ بالليل، وانت قاعد مكانك والباب متطمن عليه',
    shortNoteEn: 'No walking back down the hall to twist the handle — one quiet glance tells you the latch is sealed.',
    shortNoteAr: 'من غير ما تقوم تلف على الباب آخر الليل، نظرة واحدة على موبايلك تطمّنك إنه مقفول ومأمن.',
    glowRgba: 'rgba(32, 197, 137, 0.22)',
    bundleId: 'villa-security',
    shopHref: '/products?room=entrance',
    hotspots: [
      {
        id: 'entrance-door-lock',
        x: 72,
        y: 43,
        pinLabelEn: 'Smart Door Lock',
        pinLabelAr: 'قفل الباب الذكي',
        targetKind: 'category',
        preferredSlugs: ['levana-k1i-black-fingerprint-smart-door-lock', 'lezn-k80-black-2393'],
        categorySlug: 'smart-locks',
        fallbackHref: '/products?category=smart-locks',
        fallbackTitleEn: 'Smart Door Locks',
        fallbackTitleAr: 'الأقفال الذكية',
        benefitEn: '11:40pm on the couch — confirm the front door is locked without getting up.',
        benefitAr: '١١:٤٠ بالليل وانت مكانك — تتأكد إن باب الشقة مقفول ومأمن.',
        ctaLabelEn: 'Explore Locks',
        ctaLabelAr: 'تصفح الأقفال',
      },
      {
        id: 'entrance-camera',
        x: 85,
        y: 10,
        pinLabelEn: 'Entrance Camera',
        pinLabelAr: 'كاميرا المدخل',
        targetKind: 'category',
        preferredSlugs: [
          'ezviz-c6-2k-pan-tilt-indoor-camera',
          'sonoff-cam-pan-tilt-2-smart-indoor-home-security-camera-cam-pt2',
        ],
        categorySlug: 'cameras',
        fallbackHref: '/products?category=cameras',
        fallbackTitleEn: 'Security Cameras',
        fallbackTitleAr: 'كاميرات المراقبة',
        benefitEn: 'See who is near the entrance day or night with instant phone alerts.',
        benefitAr: 'تشوف المدخل بوضوح ليلاً ونهاراً مع تنبيه فوري على هاتفك.',
        ctaLabelEn: 'Explore Cameras',
        ctaLabelAr: 'تصفح الكاميرات',
      },
      {
        id: 'entrance-wall-sensor',
        x: 70,
        y: 20,
        pinLabelEn: 'Door/Window Sensor',
        pinLabelAr: 'حساس الباب والشباك',
        targetKind: 'product',
        preferredSlugs: [
          'zigbee-door-and-window-sensor-2030',
          'sonoff-zigbee-door-window-sensor-snzb-04p',
        ],
        productMatch: /\b(door.*window.*sensor|snzb-04)\b/i,
        categorySlug: 'smart-sensors',
        fallbackHref: '/products?category=smart-sensors',
        fallbackTitleEn: 'Smart Entry Sensors',
        fallbackTitleAr: 'حساسات الأبواب والشبابيك',
        benefitEn: 'Triggers hallway welcome light on arrival and alerts you when away.',
        benefitAr: 'ينوّر الطرقة أول ما توصل ويبعت تنبيه لو اتفتح وأنت بالخارج.',
        ctaLabelEn: 'View Sensor',
        ctaLabelAr: 'عرض الحساس',
      },
      {
        id: 'entrance-phone-guard',
        x: 68,
        y: 82,
        pinLabelEn: 'Security Bundle',
        pinLabelAr: 'باقة أمان المنزل',
        targetKind: 'bundle',
        bundleId: 'villa-security',
        preferredSlugs: ['lezn-k80-black-2393'],
        fallbackHref: '/bundles#villa-security',
        fallbackTitleEn: 'Villa Security Kit',
        fallbackTitleAr: 'باقة أمان الفيلا',
        benefitEn: 'The house stays guarded while you are out — complete lock & camera package.',
        benefitAr: 'البيت مقفول عليك وانت برا — باقة متكاملة للقفل والكاميرات والحساسات.',
        ctaLabelEn: 'View Security Kit',
        ctaLabelAr: 'عرض الباقة',
      },
    ],
  },
  {
    id: 'living-room',
    nameEn: 'Living Room',
    nameAr: 'غرفة المعيشة',
    imageSrc: SCENE_IMAGES.livingRoom,
    imageAltEn: 'Cairo smart living room overlooking the Nile and Cairo Tower at dusk with dimmer switch, scene controller, curtains, and TV',
    imageAltAr: 'غرفة معيشة ذكية تطل على النيل وبرج القاهرة وقت الغروب مع مفتاح تعتيم ومتحكم مشاهد وستائر وتلفزيون',
    headlineEn: 'Friday night, the lights soften and the film begins',
    headlineAr: 'الجمعة بالليل، النور يهدى والفيلم يبدأ',
    shortNoteEn: 'Ceiling glare melts into warm amber, curtains draw shut against street noise, and cool air settles over the sofa.',
    shortNoteAr: 'وهج السقف يذوب في دفء خافت، والستائر تقفل على زحمة الشارع، والجو يبرد على مقاس القعدة.',
    glowRgba: 'rgba(245, 158, 11, 0.22)',
    bundleId: '2bed',
    shopHref: '/products?room=living-room',
    hotspots: [
      {
        id: 'living-wall-switch',
        x: 9,
        y: 28,
        pinLabelEn: 'Living Room Dimmer · MINI-DIM',
        pinLabelAr: 'ديمر إضاءة المعيشة · MINI-DIM',
        targetKind: 'product',
        preferredSlugs: [MINI_DIM_SLUG],
        productMatch: /\b(mini-dim|dimmer)\b/i,
        categorySlug: 'smart-switches',
        fallbackHref: '/products?category=smart-switches',
        fallbackTitleEn: 'Smart Dimmer Switches',
        fallbackTitleAr: 'مفاتيح التعتيم الذكية',
        benefitEn: 'Softens living room lights from the sofa or dims automatically at sunset.',
        benefitAr: 'هدّي إضاءة الصالة بسلاسة وانت على الكنبة أو تلقائياً وقت الغروب.',
        ctaLabelEn: 'View Dimmer',
        ctaLabelAr: 'عرض الديمر',
      },
      {
        id: 'living-scene-controller',
        x: 16,
        y: 73,
        pinLabelEn: 'Scene Controller',
        pinLabelAr: 'متحكم المشاهد',
        targetKind: 'product',
        preferredSlugs: ['sonoff-switchman-r5-white-scene-controller-1114'],
        productMatch: /\b(switchman|r5|scene)\b/i,
        categorySlug: 'smart-switches',
        fallbackHref: '/products?category=smart-switches',
        fallbackTitleEn: 'Scene Controllers',
        fallbackTitleAr: 'متحكمات المشاهد',
        benefitEn: 'Friday night in one tap — lights dim, curtains close, and the film begins.',
        benefitAr: 'ضغطة واحدة جنب إيدك تبدأ سهرة الجمعة من غير ما تفتح الموبايل.',
        ctaLabelEn: 'View Controller',
        ctaLabelAr: 'عرض المتحكم',
      },
      {
        id: 'living-curtains',
        x: 64,
        y: 32,
        pinLabelEn: 'Smart Curtains',
        pinLabelAr: 'الستائر الذكية',
        targetKind: 'category',
        preferredSlugs: ['smart-curtain-3-meters-1305'],
        categorySlug: 'curtains-blinds',
        fallbackHref: '/products?category=curtains-blinds',
        fallbackTitleEn: 'Smart Curtains & Blinds',
        fallbackTitleAr: 'الستائر والشيش الذكي',
        benefitEn: 'Frame the Cairo sunset at dusk, then glide shut when movie night starts.',
        benefitAr: 'تستمتع بمنظر الغروب وبعدها تقفل بهدوء أول ما الفيلم يبدأ.',
        ctaLabelEn: 'Explore Curtains',
        ctaLabelAr: 'تصفح الستائر',
      },
      {
        id: 'living-tv',
        x: 95,
        y: 34,
        pinLabelEn: 'TV & AC IR Control',
        pinLabelAr: 'تحكم التلفزيون والتكييف',
        targetKind: 'product',
        preferredSlugs: ['wifi-ir-remote-control-2069'],
        productMatch: /\b(wifi ir remote|ir remote)\b/i,
        categorySlug: 'climate-energy',
        fallbackHref: '/products?category=climate-energy',
        fallbackTitleEn: 'Smart IR & Climate Control',
        fallbackTitleAr: 'تحكم التلفزيون والتكييف الذكي',
        benefitEn: 'Unites your TV and split AC into one phone tap and voice scene.',
        benefitAr: 'يجمع ريموت التلفزيون والتكييف في لمسة واحدة من موبايلك.',
        ctaLabelEn: 'View IR Remote',
        ctaLabelAr: 'عرض الريموت الذكي',
      },
    ],
  },
  {
    id: 'bedroom',
    nameEn: 'Bedroom',
    nameAr: 'غرفة النوم',
    imageSrc: SCENE_IMAGES.bedroom,
    imageAltEn: 'Sunlit Egyptian bedroom at 6am with climate sensor, smart wall switch, sheer curtains, and warm bedside pendant',
    imageAltAr: 'غرفة نوم مشمسة الساعة ٦ صباحاً مع حساس حرارة ومفتاح ذكي وستائر وإضاءة جانبية دافئة',
    headlineEn: '6am, sunlight wakes you, not the alarm',
    headlineAr: '٦ الصبح، تصحى على نور الشمس مش المنبه',
    shortNoteEn: 'First daylight slips across the bed gradually while the room holds a calm, steady temperature.',
    shortNoteAr: 'أول شعاع شمس يدخل الأوضة على مهله بعد ليلة هادية جوّها معتدل ومريح.',
    glowRgba: 'rgba(251, 191, 36, 0.22)',
    bundleId: 'studio',
    shopHref: '/products?room=bedroom',
    hotspots: BEDROOM_SCENE_HOTSPOTS,
  },
  {
    id: 'kids-room',
    nameEn: 'Kids Room',
    nameAr: 'غرفة الأطفال',
    imageSrc: SCENE_IMAGES.kidsRoom,
    imageAltEn: 'Cozy Egyptian kids bedroom with indoor camera, sheer curtains, warm bedside lamp, and door sensor',
    imageAltAr: 'غرفة أطفال دافئة وهادئة مع كاميرا داخلية وستائر وأباجورة جانبية وحساس باب',
    headlineEn: 'From the couch, check on them without getting up',
    headlineAr: 'من الكنبة، تطمّن عليهم من غير ما تقوم',
    shortNoteEn: 'No creaking door hinge to wake a light sleeper — peek in quietly on your phone and relax.',
    shortNoteAr: 'من غير تزييقة باب تصحّيهم، تطمّن عليهم بالصوت والصورة وانت قاعد مكانك.',
    glowRgba: 'rgba(56, 189, 248, 0.22)',
    bundleId: '3bed',
    shopHref: '/products?room=kids-room',
    hotspots: [
      {
        id: 'kids-room-camera',
        x: 77,
        y: 11,
        pinLabelEn: 'Indoor Camera',
        pinLabelAr: 'كاميرا غرفة الأطفال',
        targetKind: 'category',
        preferredSlugs: [
          'ezviz-c6-2k-pan-tilt-indoor-camera',
          'sonoff-cam-pan-tilt-2-smart-indoor-home-security-camera-cam-pt2',
        ],
        categorySlug: 'cameras',
        fallbackHref: '/products?category=cameras',
        fallbackTitleEn: 'Indoor Cameras',
        fallbackTitleAr: 'كاميرات الغرف الداخلية',
        benefitEn: 'Check on sleeping kids in crisp night view without opening their door.',
        benefitAr: 'تطمّن على أطفالك برؤية ليلية واضحة من غير ما تفتح باب الأوضة.',
        ctaLabelEn: 'Explore Cameras',
        ctaLabelAr: 'تصفح الكاميرات',
      },
      {
        id: 'kids-room-curtains',
        x: 40,
        y: 35,
        pinLabelEn: 'Smart Curtains',
        pinLabelAr: 'ستائر غرفة الأطفال',
        targetKind: 'category',
        preferredSlugs: ['smart-curtain-3-meters-1305'],
        categorySlug: 'curtains-blinds',
        fallbackHref: '/products?category=curtains-blinds',
        fallbackTitleEn: 'Smart Curtains & Blinds',
        fallbackTitleAr: 'الستائر والشيش الذكي',
        benefitEn: 'Draws shut for quiet afternoon naps and opens gently for school mornings.',
        benefitAr: 'تقفل بهدوء وقت القيلولة وتفتح بنعومة مع صحيان المدرسة.',
        ctaLabelEn: 'Explore Curtains',
        ctaLabelAr: 'تصفح الستائر',
      },
      {
        id: 'kids-room-lamp',
        x: 56,
        y: 55,
        pinLabelEn: 'Nightstand Dimmer · MINI-DIM',
        pinLabelAr: 'ديمر أباجورة النوم · MINI-DIM',
        targetKind: 'product',
        preferredSlugs: [MINI_DIM_SLUG],
        productMatch: /\b(mini-dim|dimmer)\b/i,
        categorySlug: 'smart-switches',
        fallbackHref: '/products?category=smart-switches',
        fallbackTitleEn: 'Smart Dimmer Switches',
        fallbackTitleAr: 'مفاتيح التعتيم الذكية',
        benefitEn: 'Dims bedtime lighting gently once storytime is over — right from your phone.',
        benefitAr: 'يهدّي نور النوم بهدوء بعد وقت الحكاية من موبايلك.',
        ctaLabelEn: 'View Dimmer',
        ctaLabelAr: 'عرض الديمر',
      },
      {
        id: 'kids-room-door',
        x: 5,
        y: 51,
        pinLabelEn: 'Door Sensor',
        pinLabelAr: 'حساس باب الغرفة',
        targetKind: 'product',
        preferredSlugs: [
          'zigbee-door-and-window-sensor-2030',
          'sonoff-zigbee-door-window-sensor-snzb-04p',
        ],
        productMatch: /\b(door.*window.*sensor|snzb-04)\b/i,
        categorySlug: 'smart-sensors',
        fallbackHref: '/products?category=smart-sensors',
        fallbackTitleEn: 'Door & Window Sensors',
        fallbackTitleAr: 'حساسات الأبواب والشبابيك',
        benefitEn: 'Notifies you softly and lights the hallway if the door opens late at night.',
        benefitAr: 'ينبّهك بهدوء وينوّر الطرقة لو باب الأوضة اتفتح بالليل.',
        ctaLabelEn: 'View Sensor',
        ctaLabelAr: 'عرض الحساس',
      },
    ],
  },
  {
    id: 'kitchen-dining',
    nameEn: 'Kitchen & Dining',
    nameAr: 'المطبخ والسفرة',
    imageSrc: SCENE_IMAGES.kitchen,
    imageAltEn: 'Warm Egyptian kitchen counter while cooking with smart plug, water leak sensor near sink, appliances, and under-cabinet light',
    imageAltAr: 'مطبخ مصري دافئ أثناء الطبخ مع فيشة ذكية وحساس تسرب مياه بجانب الحوض وإضاءة خزائن ذكية',
    headlineEn: 'Hands busy, home listening',
    headlineAr: 'ايدك مشغولة، والبيت سامعك',
    shortNoteEn: 'Chopping vegetables at 7pm — under-cabinet lights brighten on cue while sockets and the sink stay watched.',
    shortNoteAr: 'وإيدك مشغولة في تحضير العشا — إضاءة الرخامة تنوّر بصوتك والفيش والحوض متأمنين تحت عينك.',
    glowRgba: 'rgba(245, 158, 11, 0.22)',
    bundleId: 'energy',
    shopHref: '/products?room=kitchen-dining',
    hotspots: [
      {
        id: 'kitchen-smart-plug',
        x: 52,
        y: 39,
        pinLabelEn: 'Smart Plug',
        pinLabelAr: 'الفيشة الذكية',
        targetKind: 'category',
        preferredSlugs: [
          'avatto-tuya-wifi-smart-plug-16a-with-energy-monitoring-compatible-with-alexa-google-home',
          'aqara-smart-plug-eu-version',
        ],
        categorySlug: 'smart-plugs',
        fallbackHref: '/products?category=smart-plugs',
        fallbackTitleEn: 'Smart Plugs',
        fallbackTitleAr: 'الفيش والبرايز الذكية',
        benefitEn: 'Powers off forgotten countertop appliances automatically on your schedule.',
        benefitAr: 'يفصل أجهزة الرخامة المنسية تلقائياً أو بلمسة من الموبايل.',
        ctaLabelEn: 'Explore Plugs',
        ctaLabelAr: 'تصفح الفيش الذكية',
      },
      {
        id: 'kitchen-sink-sensor',
        x: 66,
        y: 55,
        pinLabelEn: 'Water Leak Sensor',
        pinLabelAr: 'حساس تسرب المياه',
        targetKind: 'category',
        preferredSlugs: [
          'sonoff-zigbee-water-leak-sensor-snzb-05p',
          'zigbee-door-and-window-sensor-2030',
        ],
        categorySlug: 'smart-sensors',
        fallbackHref: '/products?category=smart-sensors',
        fallbackTitleEn: 'Water Leak & Safety Sensors',
        fallbackTitleAr: 'حساسات تسرب المياه والأمان',
        benefitEn: 'Catches an early drip beside the sink before it reaches your cabinets.',
        benefitAr: 'يلقط أي نقطة مية جنب الحوض ويبعتلك تنبيه قبل ما تضر الخشب.',
        ctaLabelEn: 'Explore Sensors',
        ctaLabelAr: 'تصفح الحساسات',
      },
      {
        id: 'kitchen-appliances',
        x: 42,
        y: 46,
        pinLabelEn: 'Heavy Appliance Monitor',
        pinLabelAr: 'مراقب طاقة الأجهزة',
        targetKind: 'product',
        preferredSlugs: [
          'sonoff-powr3-high-power-smart-switch',
          'sonoff-pow-elite-smart-power-meter-switch-powr320d',
        ],
        productMatch: /\b(powr3|pow elite|power meter)\b/i,
        categorySlug: 'climate-energy',
        fallbackHref: '/products?category=climate-energy',
        fallbackTitleEn: 'High-Power Energy Switches',
        fallbackTitleAr: 'قواطع ومراقبة الطاقة العالية',
        benefitEn: 'Tracks heavy kitchen loads and prevents surprise power spikes.',
        benefitAr: 'يتابع استهلاك أجهزة المطبخ العالية ويحمي من هدر الكهرباء.',
        ctaLabelEn: 'View POWR3',
        ctaLabelAr: 'عرض قاطع الطاقة',
      },
      {
        id: 'kitchen-cabinet-light',
        x: 45,
        y: 28,
        pinLabelEn: 'Counter Light Switch (On/Off)',
        pinLabelAr: 'مفتاح إضاءة المطبخ',
        targetKind: 'product',
        preferredSlugs: [MINIR4M_SLUG],
        productMatch: /\b(minir4m)\b/i,
        categorySlug: 'smart-switches',
        fallbackHref: '/products?category=smart-switches',
        fallbackTitleEn: 'Smart Lighting Switches',
        fallbackTitleAr: 'مفاتيح الإضاءة الذكية',
        benefitEn: 'Hands busy chopping — one voice command switches the counter light on or off.',
        benefitAr: 'إيدك مشغولة بالتقطيع — أمر صوتي واحد يشغّل أو يطفي إضاءة الرخامة.',
        ctaLabelEn: 'View Switch',
        ctaLabelAr: 'عرض المفتاح',
      },
    ],
    alternateScene: {
      id: 'kitchen-ac-energy',
      labelEn: 'AC & Energy View',
      labelAr: 'عرض التكييف والطاقة',
      imageSrc: SCENE_IMAGES.kitchenEnergy,
      imageAltEn: 'Open-plan kitchen and dining AC, digital energy monitor, smart plug, and coffee appliances',
      imageAltAr: 'مطبخ مفتوح مع تكييف وعداد طاقة رقمي وفيشة ذكية وأجهزة قهوة',
      headlineEn: 'Remembered the AC after leaving? Turn it off on the way',
      headlineAr: 'خرجت وافتكرت التكييف؟ اطفيه وانت في الطريق',
      shortNoteEn:
        'Halfway to work and remembered the AC? Shut off forgotten cooling from your phone while heavy circuits and smart plugs track live electricity draw.',
      shortNoteAr:
        'وانت في الطريق وافتكرت التكييف — اطفيه من موبايلك وتابع استهلاك الكهرباء والأحمال الثقيلة والفيش الذكية لحظياً.',
      hotspots: KITCHEN_ENERGY_HOTSPOTS,
    },
  },
  {
    id: 'villa-exterior',
    nameEn: 'Villa Exterior',
    nameAr: 'خارج الفيلا',
    imageSrc: SCENE_IMAGES.villaExterior,
    imageAltEn: 'Modern Egyptian villa entrance at dusk with warm wall sconce, door sensor, motion sensor, and smart door lock',
    imageAltAr: 'مدخل فيلا عصري وقت الغروب مع إضاءة حائط دافئة وحساس باب وحساس حركة وقفل ذكي',
    headlineEn: 'Come home to a house already lit and waiting',
    headlineAr: 'ترجع تلاقي البيت منوّر ومستنيك',
    shortNoteEn: 'Pull up after sunset to warm entrance sconces, motion-aware steps, and a guarded front door.',
    shortNoteAr: 'توصل بعد الغروب تلاقي إضاءة المدخل منوّرة قدّامك وكل باب وزاوية مأمنة.',
    glowRgba: 'rgba(33, 176, 242, 0.22)',
    bundleId: 'villa-security',
    shopHref: '/products?room=villa-exterior',
    hotspots: [
      {
        id: 'villa-door-sensor',
        x: 36,
        y: 15,
        pinLabelEn: 'Door Sensor',
        pinLabelAr: 'حساس البوابة والباب',
        targetKind: 'product',
        preferredSlugs: [
          'zigbee-door-and-window-sensor-2030',
          'sonoff-zigbee-door-window-sensor-snzb-04p',
        ],
        productMatch: /\b(door.*window.*sensor|snzb-04)\b/i,
        categorySlug: 'smart-sensors',
        fallbackHref: '/products?category=smart-sensors',
        fallbackTitleEn: 'Door & Window Sensors',
        fallbackTitleAr: 'حساسات الأبواب والشبابيك',
        benefitEn: 'Know immediately on your phone whenever the exterior door opens or closes.',
        benefitAr: 'تعرف فوراً على موبايلك أول ما باب الفيلا يتفتح أو يتقفل.',
        ctaLabelEn: 'View Sensor',
        ctaLabelAr: 'عرض الحساس',
      },
      {
        id: 'villa-motion-sensor',
        x: 70,
        y: 11,
        pinLabelEn: 'Motion Sensor',
        pinLabelAr: 'حساس الحركة الخارجي',
        targetKind: 'product',
        preferredSlugs: ['sonoff-zigbee-motion-sensor-snzb-03p'],
        productMatch: /\b(snzb-03p|motion sensor)\b/i,
        categorySlug: 'smart-sensors',
        fallbackHref: '/products?category=smart-sensors',
        fallbackTitleEn: 'Motion Sensors',
        fallbackTitleAr: 'حساسات الحركة الذكية',
        benefitEn: 'Welcomes your footsteps with warm porch light the moment you walk up.',
        benefitAr: 'يستقبلك بإضاءة المدخل أول ما تقرّب من الباب بالليل.',
        ctaLabelEn: 'View SNZB-03P',
        ctaLabelAr: 'عرض الحساس',
      },
      {
        id: 'villa-door-lock',
        x: 59,
        y: 50,
        pinLabelEn: 'Villa Door Lock',
        pinLabelAr: 'قفل باب الفيلا الذكي',
        targetKind: 'category',
        preferredSlugs: [
          'smart-lock-panda-2625-i18-cat-eye-1594',
          'lezn-k80-black-2393',
          'levana-k1i-black-fingerprint-smart-door-lock',
        ],
        categorySlug: 'smart-locks',
        fallbackHref: '/products?category=smart-locks',
        fallbackTitleEn: 'Smart Villa Locks',
        fallbackTitleAr: 'أقفال الفلل الذكية',
        benefitEn: 'Keyless biometric entry built for heavy villa and armored doors.',
        benefitAr: 'دخول ذكي بالبصمة والتطبيق مصمّم لأبواب الفلل والأبواب المصفحة.',
        ctaLabelEn: 'Explore Locks',
        ctaLabelAr: 'تصفح الأقفال',
      },
      {
        id: 'villa-wall-light',
        x: 22,
        y: 18,
        pinLabelEn: 'Exterior Wall Light',
        pinLabelAr: 'تحكم إنارة الواجهة',
        targetKind: 'category',
        preferredSlugs: ['sonoff-tx-ultimate-smart-touch-wall-switch-t5', MINIR4M_SLUG],
        categorySlug: 'smart-switches',
        fallbackHref: '/products?category=smart-switches',
        fallbackTitleEn: 'Outdoor Lighting & Switches',
        fallbackTitleAr: 'مفاتيح وإنارة الواجهة الذكية',
        benefitEn: 'Turns facade sconces on automatically at sunset and off at dawn.',
        benefitAr: 'ينوّر واجهة الفيلا تلقائياً مع الغروب ويطفيها مع الشروق.',
        ctaLabelEn: 'Explore Switches',
        ctaLabelAr: 'تصفح المفاتيح',
      },
    ],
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
        /\b(curtain|blind|dimmer|bulb|temperature|presence|thermostat|ir remote|snzb-02)\b/i.test(name)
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
        /\b(plug|pow|powr3|meter|water|leak|smoke|gas|switch)\b/i.test(name)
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
    MINI_DIM_SLUG,
    'sonoff-switchman-r5-white-scene-controller-1114',
    'wifi-ir-remote-control-2069',
  ],
  bedroom: [
    MINI_DIM_SLUG,
    'sonoff-snzb-02d-zigbee-lcd-smart-temperature-humidity-sensor',
    MINIR4M_SLUG,
  ],
  'kids-room': [
    'ezviz-c6-2k-pan-tilt-indoor-camera',
    MINI_DIM_SLUG,
    'zigbee-door-and-window-sensor-2030',
  ],
  'kitchen-dining': [
    'sonoff-powr3-high-power-smart-switch',
    'avatto-tuya-wifi-smart-plug-16a-with-energy-monitoring-compatible-with-alexa-google-home',
    'wifi-ir-remote-control-2069',
  ],
  'villa-exterior': [
    'sonoff-zigbee-motion-sensor-snzb-03p',
    'zigbee-door-and-window-sensor-2030',
    'smart-lock-panda-2625-i18-cat-eye-1594',
  ],
};

export function pickRoomProducts(products: Product[], roomId: RoomId, limit = 3): Product[] {
  const nonAccessory = products.filter(
    (p) => !/\b(belt|bracket|cable|adapter|gigabit|unmanaged)\b/i.test(`${p.name} ${p.slug}`),
  );
  const inStockMatches = nonAccessory.filter((p) => (p.stock ?? 0) > 0 && matchesProductRoom(p, roomId));
  const fallbackPool = nonAccessory.filter((p) => (p.stock ?? 0) > 0);

  const selected: Product[] = [];
  const seenIds = new Set<string>();
  const seenCats = new Set<string>();
  const seenImages = new Set<string>();

  const tryAdd = (candidate: Product | undefined, preferDistinctCategory: boolean) => {
    if (!candidate || selected.length >= limit || !candidate.id || seenIds.has(candidate.id)) return;
    if ((candidate.stock ?? 0) <= 0) return;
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
  for (const p of fallbackPool) tryAdd(p, true);
  for (const p of fallbackPool) tryAdd(p, false);

  return selected.slice(0, limit);
}
