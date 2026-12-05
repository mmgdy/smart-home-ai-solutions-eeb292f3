import type { Product } from '@/types/store';
import { SCENE_IMAGES, type SceneHotspotConfig } from '@/lib/sceneVisuals';

export type RoomId =
  | 'entrance'
  | 'living-room'
  | 'bedroom'
  | 'kids-room'
  | 'kitchen-dining'
  | 'villa-exterior';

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
}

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
        x: 86,
        y: 11,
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
        x: 67,
        y: 42,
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
        x: 67,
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
    imageAltEn: 'Cairo smart living room overlooking the Nile and Cairo Tower at dusk with wall switch, scene controller, curtains, and TV',
    imageAltAr: 'غرفة معيشة ذكية تطل على النيل وبرج القاهرة وقت الغروب مع مفتاح حائط ومتحكم مشاهد وستائر وتلفزيون',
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
        pinLabelEn: 'Wall Switch',
        pinLabelAr: 'مفتاح الحائط الذكي',
        targetKind: 'product',
        preferredSlugs: ['sonoff-mini-extreme-wi-fi-smart-switch-matter-enabled-minir4m'],
        productMatch: /\b(minir4m|tx ultimate|switch)\b/i,
        categorySlug: 'smart-switches',
        fallbackHref: '/products?category=smart-switches',
        fallbackTitleEn: 'Smart Switches',
        fallbackTitleAr: 'المفاتيح الذكية',
        benefitEn: 'Soften living room lights from the sofa or set sunset schedules automatically.',
        benefitAr: 'هدّي إضاءة الصالة وانت على الكنبة أو بجدول تلقائي وقت الغروب.',
        ctaLabelEn: 'View Switch',
        ctaLabelAr: 'عرض المفتاح',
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
    imageSrc: SCENE_IMAGES.heroMorning,
    imageAltEn: 'Morning sunlight streaming softly through smart curtains with wall switch and calm room mood',
    imageAltAr: 'ضوء الصباح يدخل بهدوء عبر الستائر الذكية مع مفتاح حائط ذكي',
    headlineEn: '6am, awake before the alarm, and your back does not hurt',
    headlineAr: '٦ الصبح، تصحى قبل المنبه وظهرك مش واجعك',
    shortNoteEn: 'First daylight slips across the room gradually after a night where cooling stayed steady until dawn.',
    shortNoteAr: 'أول شعاع شمس يدخل على مهله بعد ليلة التكييف فيها حافظ على جو هادي لحد الفجر.',
    glowRgba: 'rgba(251, 191, 36, 0.22)',
    bundleId: 'studio',
    shopHref: '/products?room=bedroom',
    hotspots: [
      {
        id: 'bedroom-curtains',
        x: 78,
        y: 30,
        pinLabelEn: 'Sunrise Curtains',
        pinLabelAr: 'ستائر الشروق الذكية',
        targetKind: 'category',
        preferredSlugs: ['smart-curtain-3-meters-1305'],
        categorySlug: 'curtains-blinds',
        fallbackHref: '/products?category=curtains-blinds',
        fallbackTitleEn: 'Smart Curtains & Blinds',
        fallbackTitleAr: 'الستائر والشيش الذكي',
        benefitEn: '6:00am — natural daylight wakes you gently instead of a jarring alarm.',
        benefitAr: '٦:٠٠ الصبح — نور الشمس يصحّيك بهدوء بدل صوت المنبه المزعج.',
        ctaLabelEn: 'Explore Curtains',
        ctaLabelAr: 'تصفح الستائر',
      },
      {
        id: 'bedroom-switch',
        x: 46,
        y: 38,
        pinLabelEn: 'Smart Wall Switch',
        pinLabelAr: 'مفتاح الإضاءة الذكي',
        targetKind: 'product',
        preferredSlugs: ['sonoff-mini-extreme-wi-fi-smart-switch-matter-enabled-minir4m'],
        productMatch: /\b(minir4m|tx ultimate|switch)\b/i,
        categorySlug: 'smart-switches',
        fallbackHref: '/products?category=smart-switches',
        fallbackTitleEn: 'Smart Switches',
        fallbackTitleAr: 'المفاتيح الذكية',
        benefitEn: 'Turn off room lights from under the blanket without getting up.',
        benefitAr: 'اطفِ النور وانت تحت البطانية من غير ما تقوم من مكانك.',
        ctaLabelEn: 'View Switch',
        ctaLabelAr: 'عرض المفتاح',
      },
      {
        id: 'bedroom-kit',
        x: 82,
        y: 68,
        pinLabelEn: 'Room Starter Kit',
        pinLabelAr: 'باقة الغرفة الذكية',
        targetKind: 'bundle',
        bundleId: 'studio',
        preferredSlugs: ['wifi-ir-remote-control-2069'],
        fallbackHref: '/bundles#studio',
        fallbackTitleEn: 'Studio Smart Kit',
        fallbackTitleAr: 'باقة الاستوديو الذكية',
        benefitEn: 'Keeps night AC steady and morning lights effortless — free install included.',
        benefitAr: 'تكييف متوازن طول الليل وإضاءة مريحة الصبح — شاملة التركيب مجاناً.',
        ctaLabelEn: 'View Studio Kit',
        ctaLabelAr: 'عرض الباقة',
      },
    ],
  },
  {
    id: 'kids-room',
    nameEn: 'Kids Room',
    nameAr: 'غرفة الأطفال',
    imageSrc: SCENE_IMAGES.heroAway,
    imageAltEn: 'Quiet evening home view with indoor camera, entry sensor, and phone check from the sofa',
    imageAltAr: 'متابعة هادئة للغرف من الكنبة عبر الكاميرا الداخلية والموبايل',
    headlineEn: 'From the couch, check on them without getting up',
    headlineAr: 'من الكنبة، تطمّن عليهم من غير ما تقوم',
    shortNoteEn: 'No creaking door hinge to wake a light sleeper — peek in quietly on your phone and relax.',
    shortNoteAr: 'من غير تزييقة باب تصحّيهم، تطمّن عليهم بالصوت والصورة وانت قاعد مكانك.',
    glowRgba: 'rgba(56, 189, 248, 0.22)',
    bundleId: '3bed',
    shopHref: '/products?room=kids-room',
    hotspots: [
      {
        id: 'kids-camera',
        x: 86,
        y: 11,
        pinLabelEn: 'Indoor Camera',
        pinLabelAr: 'كاميرا داخلية هادئة',
        targetKind: 'category',
        preferredSlugs: [
          'ezviz-c6-2k-pan-tilt-indoor-camera',
          'sonoff-cam-pan-tilt-2-smart-indoor-home-security-camera-cam-pt2',
        ],
        categorySlug: 'cameras',
        fallbackHref: '/products?category=cameras',
        fallbackTitleEn: 'Indoor Cameras',
        fallbackTitleAr: 'كاميرات الغرف الداخلية',
        benefitEn: 'A small sound from the room — check clear night vision right from the couch.',
        benefitAr: 'صوت صغير من الأوضة… وتشوف كل حاجة بوضوح ليلي من مكانك.',
        ctaLabelEn: 'Explore Cameras',
        ctaLabelAr: 'تصفح الكاميرات',
      },
      {
        id: 'kids-door-sensor',
        x: 67,
        y: 42,
        pinLabelEn: 'Room Door Sensor',
        pinLabelAr: 'حساس باب الغرفة',
        targetKind: 'product',
        preferredSlugs: [
          'zigbee-door-and-window-sensor-2030',
          'sonoff-zigbee-door-window-sensor-snzb-04p',
        ],
        productMatch: /\b(door.*window.*sensor|snzb-04)\b/i,
        categorySlug: 'smart-sensors',
        fallbackHref: '/products?category=smart-sensors',
        fallbackTitleEn: 'Smart Room Sensors',
        fallbackTitleAr: 'حساسات الغرف الذكية',
        benefitEn: 'Softly lights the hallway path if little feet step out at night.',
        benefitAr: 'ينوّر الطرقة بإضاءة خافتة لو حد من الأولاد فتح الباب بالليل.',
        ctaLabelEn: 'View Sensor',
        ctaLabelAr: 'عرض الحساس',
      },
      {
        id: 'kids-phone-check',
        x: 67,
        y: 82,
        pinLabelEn: 'Family 3BR Package',
        pinLabelAr: 'باقة العائلة ٣ غرف',
        targetKind: 'bundle',
        bundleId: '3bed',
        preferredSlugs: ['sonoff-snzb-02d-zigbee-lcd-smart-temperature-humidity-sensor'],
        fallbackHref: '/bundles#3bed',
        fallbackTitleEn: '3-Bedroom Family Kit',
        fallbackTitleAr: 'باقة شقة ٣ غرف',
        benefitEn: 'Every room tuned to the person in it — comfort, sensors, and free install.',
        benefitAr: 'كل أوضة على مزاج اللي فيها — راحة وأمان مع تركيب مجاني.',
        ctaLabelEn: 'View 3BR Kit',
        ctaLabelAr: 'عرض الباقة',
      },
    ],
  },
  {
    id: 'kitchen-dining',
    nameEn: 'Kitchen & Dining',
    nameAr: 'المطبخ والسفرة',
    imageSrc: SCENE_IMAGES.heroSleep,
    imageAltEn: 'Warm evening apartment dining and reception lighting with smart wall switch and ambient glow',
    imageAltAr: 'إضاءة دافئة للسفرة والاستقبال مع مفتاح حائط ذكي وتحكم صوتي',
    headlineEn: 'Hands busy, home listening',
    headlineAr: 'ايدك مشغولة، والبيت سامعك',
    shortNoteEn: 'Carrying hot dishes to the table at 8pm — warm lights come up on cue while heavy loads stay watched.',
    shortNoteAr: 'شايل الأطباق السخنة للسفرة ٨ بالليل — الإضاءة تظبط بصوتك واستهلاك الأجهزة تحت عينك.',
    glowRgba: 'rgba(245, 158, 11, 0.2)',
    bundleId: 'energy',
    shopHref: '/products?room=kitchen-dining',
    hotspots: [
      {
        id: 'kitchen-wall-switch',
        x: 49,
        y: 40,
        pinLabelEn: 'Voice & Wall Switch',
        pinLabelAr: 'مفتاح السفرة والمطبخ',
        targetKind: 'product',
        preferredSlugs: ['sonoff-mini-extreme-wi-fi-smart-switch-matter-enabled-minir4m'],
        productMatch: /\b(minir4m|tx ultimate|switch)\b/i,
        categorySlug: 'smart-switches',
        fallbackHref: '/products?category=smart-switches',
        fallbackTitleEn: 'Smart Switches',
        fallbackTitleAr: 'المفاتيح الذكية',
        benefitEn: 'Hands covered in flour — ask your voice assistant to brighten the room.',
        benefitAr: 'إيدك مشغولة في المطبخ — كلمة واحدة تظبط نور السفرة فوراً.',
        ctaLabelEn: 'View Switch',
        ctaLabelAr: 'عرض المفتاح',
      },
      {
        id: 'kitchen-energy-kit',
        x: 67,
        y: 35,
        pinLabelEn: 'Smart Energy Control',
        pinLabelAr: 'توفير ومتابعة الطاقة',
        targetKind: 'bundle',
        bundleId: 'energy',
        preferredSlugs: ['sonoff-pow-elite-smart-power-meter-switch-powr320d'],
        fallbackHref: '/bundles#energy',
        fallbackTitleEn: 'Energy Saving Kit',
        fallbackTitleAr: 'باقة توفير الطاقة',
        benefitEn: 'A calmer bill without feeling restricted — watches heavy loads in real time.',
        benefitAr: 'فاتورة أهدى من غير ما تحس إنك مقصّر — متابعة لحظية للأحمال.',
        ctaLabelEn: 'View Energy Kit',
        ctaLabelAr: 'عرض باقة الطاقة',
      },
      {
        id: 'kitchen-curtains',
        x: 78,
        y: 30,
        pinLabelEn: 'Dining Drapes',
        pinLabelAr: 'ستائر السفرة',
        targetKind: 'category',
        preferredSlugs: ['smart-curtain-3-meters-1305'],
        categorySlug: 'curtains-blinds',
        fallbackHref: '/products?category=curtains-blinds',
        fallbackTitleEn: 'Smart Curtains & Blinds',
        fallbackTitleAr: 'الستائر والشيش الذكي',
        benefitEn: 'Draws the dining curtains smoothly when guests sit down for dinner.',
        benefitAr: 'تقفل ستائر السفرة بنعومة وقت العشاء بلمسة واحدة.',
        ctaLabelEn: 'Explore Curtains',
        ctaLabelAr: 'تصفح الستائر',
      },
    ],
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
        preferredSlugs: ['sonoff-mini-extreme-wi-fi-smart-switch-matter-enabled-minir4m'],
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
    'sonoff-mini-extreme-wi-fi-smart-switch-matter-enabled-minir4m',
    'sonoff-switchman-r5-white-scene-controller-1114',
    'wifi-ir-remote-control-2069',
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
