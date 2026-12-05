import type { Product } from '@/types/store';

export type RoomId =
  | 'living-room'
  | 'bedroom'
  | 'kids-room'
  | 'entrance'
  | 'villa-exterior';

export interface SmartRoomConfig {
  id: RoomId;
  nameEn: string;
  nameAr: string;
  shortNoteEn: string;
  shortNoteAr: string;
  accentFrom: string;
  accentTo: string;
  glowRgba: string;
  bundleId: 'studio' | '2bed' | 'villa-security';
  shopHref: string;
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
    id: 'living-room',
    nameEn: 'Living Room',
    nameAr: 'غرفة المعيشة',
    shortNoteEn: 'Dimmer scenes, motorized curtains & AC comfort.',
    shortNoteAr: 'إضاءة متدرجة، ستائر أوتوماتيكية وتحكم مريح بالتكييف.',
    accentFrom: '#17CFB9',
    accentTo: '#21B0F2',
    glowRgba: 'rgba(23, 207, 185, 0.22)',
    bundleId: '2bed',
    shopHref: '/products?room=living-room',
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
    shortNoteEn: 'Sunrise curtains, quiet dimming & sleep climate.',
    shortNoteAr: 'ستائر الشروق، إضاءة هادئة ومناخ مثالي للنوم.',
    accentFrom: '#38BDF8',
    accentTo: '#8B5CF6',
    glowRgba: 'rgba(139, 92, 246, 0.22)',
    bundleId: 'studio',
    shopHref: '/products?room=bedroom',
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
    shortNoteEn: 'Indoor pan camera, night glow & climate alerts.',
    shortNoteAr: 'كاميرا داخلية متحركة، إضاءة ليلية ومراقبة الحرارة.',
    accentFrom: '#2DD4BF',
    accentTo: '#F59E0B',
    glowRgba: 'rgba(245, 158, 11, 0.2)',
    bundleId: 'studio',
    shopHref: '/products?room=kids-room',
    sceneStatus: {
      lightsEn: 'Nightlight',
      lightsAr: 'إضاءة ليلية',
      climateEn: 'Room 25°C',
      climateAr: 'حرارة ٢٥°م',
      securityEn: 'Cam Active',
      securityAr: 'كاميرا نشطة',
      curtainsEn: 'Safe Lock',
      curtainsAr: 'قفل أمان',
    },
  },
  {
    id: 'entrance',
    nameEn: 'Entrance',
    nameAr: 'المدخل',
    shortNoteEn: 'Biometric smart lock, video bell & welcome lights.',
    shortNoteAr: 'قفل بالبصمة، جرس فيديو وإضاءة ترحيب تلقائية.',
    accentFrom: '#20C589',
    accentTo: '#17CFB9',
    glowRgba: 'rgba(32, 197, 137, 0.22)',
    bundleId: 'villa-security',
    shopHref: '/products?room=entrance',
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
    id: 'villa-exterior',
    nameEn: 'Villa Exterior',
    nameAr: 'خارج الفيلا',
    shortNoteEn: 'Weatherproof cameras, leak alerts & gate security.',
    shortNoteAr: 'كاميرات خارجية مقاومة للطقس وحماية شاملة للمحيط.',
    accentFrom: '#21B0F2',
    accentTo: '#20C589',
    glowRgba: 'rgba(33, 176, 242, 0.22)',
    bundleId: 'villa-security',
    shopHref: '/products?room=villa-exterior',
    sceneStatus: {
      lightsEn: 'Garden Dusk',
      lightsAr: 'إنارة الحديقة',
      climateEn: 'Outdoor IP66',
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
    case 'entrance':
      return (
        ['smart-locks', 'video-intercom-doorbells', 'security-access-control'].includes(catSlug) ||
        /\b(lock|intercom|doorbell|door|fingerprint|rfid|access)\b/i.test(name)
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

export function pickRoomProducts(products: Product[], roomId: RoomId, limit = 3): Product[] {
  const inStockMatches = products.filter((p) => (p.stock ?? 0) > 0 && matchesProductRoom(p, roomId));
  const anyMatches = products.filter((p) => matchesProductRoom(p, roomId));
  const fallbackPool = products.filter((p) => (p.stock ?? 0) > 0);

  const selected: Product[] = [];
  const seenIds = new Set<string>();
  const seenCats = new Set<string>();
  const seenImages = new Set<string>();

  const tryAdd = (candidate: Product, preferDistinctCategory: boolean) => {
    if (selected.length >= limit || !candidate?.id || seenIds.has(candidate.id)) return;
    const catKey = candidate.category?.slug || candidate.category_id || '';
    const imgKey = candidate.image_url || '';
    if (preferDistinctCategory && catKey && seenCats.has(catKey)) return;
    if (preferDistinctCategory && imgKey && seenImages.has(imgKey)) return;
    seenIds.add(candidate.id);
    if (catKey) seenCats.add(catKey);
    if (imgKey) seenImages.add(imgKey);
    selected.push(candidate);
  };

  for (const p of inStockMatches) tryAdd(p, true);
  for (const p of inStockMatches) tryAdd(p, false);
  for (const p of anyMatches) tryAdd(p, true);
  for (const p of anyMatches) tryAdd(p, false);
  for (const p of fallbackPool) tryAdd(p, true);
  for (const p of products) tryAdd(p, false);

  return selected.slice(0, limit);
}
