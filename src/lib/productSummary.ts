import type { Product } from '@/types/store';
import { getLocalizedCategoryName } from '@/lib/categories';

export interface ProductSceneStory {
  moment: string;
  benefit: string;
}

function trimToMaxChars(text: string, max = 92): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const slice = clean.slice(0, max - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const clipped = lastSpace > 24 ? slice.slice(0, lastSpace) : slice;
  return `${clipped.replace(/[,:;.\-–—\s]+$/, '')}…`;
}

/**
 * Scene-first copy rule:
 * First line: a specific moment you can picture with eyes closed (time, place, detail, relief).
 * Second line: one short human benefit — never model numbers, protocol lists, wattage, or feature stacks.
 */
export function getProductSceneStory(product: Product, isRTL: boolean): ProductSceneStory {
  const catSlug = (product.category?.slug || '').toLowerCase();
  const text = `${product.name || ''} ${product.slug || ''} ${catSlug}`.toLowerCase();

  // 1. Smart Door Locks
  if (/\b(lock|mortise|cat[- ]?eye|levana|lezn|panda)\b/.test(text) || catSlug === 'smart-locks') {
    return isRTL
      ? {
          moment: '١١:٤٠ بالليل، وانت على الكنبة والباب مقفول ومأمن.',
          benefit: 'افتح بلمسة بصمة واطمئن على قفل الباب من مكانك.',
        }
      : {
          moment: '11:40pm, already on the couch, and the front door is locked.',
          benefit: 'Step inside with a single touch — no keys to hunt for.',
        };
  }

  // 2. Video Intercoms & Doorbells
  if (/\b(intercom|doorbell|door-bell|dnake|bell)\b/.test(text) || catSlug === 'video-intercom-doorbells') {
    return isRTL
      ? {
          moment: 'الجرس يرن وانت في المطبخ، فتشوف مين على الباب فوراً.',
          benefit: 'رد على ضيوفك بالصوت والصورة حتى لو خارج البيت.',
        }
      : {
          moment: 'The bell rings while your hands are busy, and you see who is there.',
          benefit: 'Answer visitors clearly from your phone, home or away.',
        };
  }

  // 3. Outdoor Security Cameras
  if (/\b(outdoor|solar|cam-b1|c425|eb3|bullet)\b/.test(text) && /\b(cam|camera|ezviz|tapo|hikvision|eufy)\b/.test(text)) {
    return isRTL
      ? {
          moment: 'نص الليل والمطر بره، وبوابة البيت قدّام عينك واضحة.',
          benefit: 'متابعة خارجية صامدة للطقس مع تنبيه فوري لأي حركة.',
        }
      : {
          moment: '2am rain outside, and the garden gate is clear on your screen.',
          benefit: 'Watches the perimeter day and night with instant movement alerts.',
        };
  }

  // 4. Indoor Cameras / Baby & Room Check
  if (/\b(camera|cam-|ezviz|tapo|hikvision|eufy|pan|tilt)\b/.test(text) || catSlug === 'cameras') {
    return isRTL
      ? {
          moment: 'صوت صغير من أوضة الأولاد… وتطمّن عليهم من غير ما تقوم.',
          benefit: 'رؤية هادئة ليلاً ونهاراً من موبايلك في ثانية.',
        }
      : {
          moment: 'A small sound from the kids room, and you check without getting up.',
          benefit: 'Clear day-and-night view right from the couch or office.',
        };
  }

  // 5. Smart Curtains, Shutters & Blinds
  if (/\b(curtain|blind|shutter|roller|zemismart)\b/.test(text) || catSlug === 'curtains-blinds') {
    return isRTL
      ? {
          moment: '٧:٠٥ الصبح، الستائر تفتح على مهلها قبل رنّة المنبه.',
          benefit: 'ضوء الشمس يدخل في ميعادك بلمسة أو جدول يومي هادئ.',
        }
      : {
          moment: '7:05am, the curtains glide open five minutes before your alarm.',
          benefit: 'Wake to natural daylight and seal out afternoon heat automatically.',
        };
  }

  // 6. IR Remote / AC & Thermostats
  if (/\b(ir remote|thermostat|mcohome|climate|ac )\b/.test(text)) {
    return isRTL
      ? {
          moment: 'خرجت وافتكرت التكييف؟ تطفيه وانت في الطريق بثانية.',
          benefit: 'تبرّد الأوضة قبل وصولك وتوقف الهدر لما تفضى.',
        }
      : {
          moment: 'Halfway to work and remembered the AC? Turn it off on the way.',
          benefit: 'Come home to a cool room without paying to cool an empty one.',
        };
  }

  // 7. Water Leak, Smoke & Gas Safety Sensors
  if (/\b(leak|water|smoke|gas|fire|snzb-05)\b/.test(text)) {
    return isRTL
      ? {
          moment: 'نقطة مية تحت الحوض وانت برا، والتنبيه يوصلك قبل ما تكبر.',
          benefit: 'إنذار مبكر على موبايلك يحمي المطبخ والتشطيبات.',
        }
      : {
          moment: 'A quiet drip under the sink while you are out — caught in seconds.',
          benefit: 'Sends an early phone alert before a small issue becomes damage.',
        };
  }

  // 8. Temperature & Humidity Sensors
  if (/\b(temperature|humidity|snzb-02|temp)\b/.test(text)) {
    return isRTL
      ? {
          moment: '٣ الفجر، وأوضة النوم ثابتة على الجو اللي ينيّمك مرتاح.',
          benefit: 'يراقب حرارة الغرفة ليضبط التكييف تلقائياً بهدوء.',
        }
      : {
          moment: '3am, and the bedroom stays cool enough that nobody kicks the blanket.',
          benefit: 'Tracks room comfort so cooling adjusts before you feel it.',
        };
  }

  // 9. Door & Window Sensors
  if (/\b(door.*window|window.*sensor|snzb-04)\b/.test(text)) {
    return isRTL
      ? {
          moment: 'نزلت على السلم، وباب البلكونة يبان مقفول على موبايلك.',
          benefit: 'تعرف فوراً لو اتفتح باب أو شباك وأنت خارج البيت.',
        }
      : {
          moment: 'Already in the elevator, and your phone confirms the balcony is shut.',
          benefit: 'Know the instant any door or window opens while you are away.',
        };
  }

  // 10. Human Presence & Motion Sensors
  if (/\b(presence|motion|snzb-03|snzb-06|pir|radar)\b/.test(text) || catSlug === 'smart-sensors') {
    return isRTL
      ? {
          moment: 'تقوم في الضلمة بالليل، ونور الطرقة يصحى قبلك بهدوء.',
          benefit: 'ينوّر لما تدخل ويطفي لما الأوضة تفضى بدون لمس.',
        }
      : {
          moment: 'Step into a dark hallway at midnight, and a soft path lights ahead.',
          benefit: 'Lights welcome you in and switch off once the room is empty.',
        };
  }

  // 11a. High-Power Energy Monitors & Power Meter Switches (e.g. SONOFF POWR3, POW Elite POWR320D)
  if (/\b(powr\w*|pow\b|power[- ]?meter|high[- ]?power.*switch|energy[- ]?monitor)\b/.test(text)) {
    return isRTL
      ? {
          moment: 'آخر الشهر ييجي أخف لما تتابع سحب السخان والتكييف والأحمال الثقيلة لحظياً.',
          benefit: 'يقيس استهلاك الطاقة العالية مباشرة ويفصل الأحمال المنسية من موبايلك.',
        }
      : {
          moment: 'Month-end bills stay calm when heavy AC and kitchen loads are tracked live.',
          benefit: 'Monitors high-power energy draw in real time and cuts forgotten loads remotely.',
        };
  }

  // 11b. Smart Plugs & Climate/Energy Outlets
  if (/\b(meter|plug|socket|outlet)\b/.test(text) || catSlug === 'smart-plugs' || catSlug === 'climate-energy') {
    return isRTL
      ? {
          moment: 'آخر الشهر ييجي أخف لما تعرف إيه اللي بيسحب كهرباء.',
          benefit: 'تشوف استهلاك الأجهزة لحظياً وتفصل الأحمال المنسية.',
        }
      : {
          moment: 'Month-end feels lighter when nothing runs forgotten all afternoon.',
          benefit: 'Spot hungry appliances live and cut standby waste on schedule.',
        };
  }

  // 12. Wall Panels & Central Touch Screens
  if (/\b(nspanel|panel|akubela|touch screen)\b/.test(text) || catSlug === 'smart-panels') {
    return isRTL
      ? {
          moment: 'معدّي جنب الحيطة، وبلمسة واحدة تهدّي الصالة كلها.',
          benefit: 'شاشة حائط أنيقة تجمع النور والتكييف والستائر في مكان واحد.',
        }
      : {
          moment: 'Walk past the living-room wall and set dinner mood in one tap.',
          benefit: 'Brings lights, climate, and curtains onto one calm wall screen.',
        };
  }

  // 13. Smart Hubs & Bridges
  if (/\b(hub|bridge|zbbridge|gateway|dongle|coordinator)\b/.test(text) || catSlug === 'smart-hubs') {
    return isRTL
      ? {
          moment: 'كلمة واحدة قبل النوم، وكل أوضة في البيت تسمع وتستجيب.',
          benefit: 'يربط الحساسات والمفاتيح معاً بسرعة واستقرار داخل بيتك.',
        }
      : {
          moment: 'One word at bedtime, and every room responds in quiet sync.',
          benefit: 'Unites sensors and switches into one fast, reliable home brain.',
        };
  }

  // 14. Scene Controllers & Wireless Remotes
  if (/\b(switchman|scene|r5|nanmote|button)\b/.test(text)) {
    return isRTL
      ? {
          moment: 'الجمعة بالليل على الكنبة، وبضغطة جنب إيدك تبدأ السهرة.',
          benefit: 'يشغّل مشهد الفيلم أو النوم بلمسة من غير ما تفتح الموبايل.',
        }
      : {
          moment: 'Friday night on the sofa — one bedside tap starts the film.',
          benefit: 'Triggers your favorite room mood without reaching for a phone.',
        };
  }

  // 15. Smart Bulbs, Strips & Ambient Lighting
  if (/\b(bulb|strip|lamp|led|ambient|rgb)\b/.test(text) || catSlug === 'lighting') {
    return isRTL
      ? {
          moment: '٩ بالليل بعد يوم طويل، ونور الصالة يهدى لدرجة تريّح العين.',
          benefit: 'تغيّر دفء وسطوع الإضاءة على مزاج كل وقت في اليوم.',
        }
      : {
          moment: '9pm after a long day, and harsh white glare melts into warm calm.',
          benefit: 'Shift brightness and warmth to match mornings, work, or rest.',
        };
  }

  // 16. Home Networking & Wi-Fi
  if (/\b(router|mesh|access point|archer|ruijie|deco|wifi 6|poe)\b/.test(text) || catSlug === 'networking') {
    return isRTL
      ? {
          moment: 'من الصالة للبلكونة، المكالمة والفيلم شغالين من غير تقطيع.',
          benefit: 'تغطية ثابتة تشيل كل أجهزة البيت الذكي في نفس الوقت.',
        }
      : {
          moment: 'From the bedroom to the terrace, the stream stays smooth.',
          benefit: 'Steady coverage built to carry every room and smart device.',
        };
  }

  // 17. Access Control & Security Peripherals
  if (/\b(rfid|access|siren|keypad|strike|magnetic)\b/.test(text) || catSlug === 'security-access-control') {
    return isRTL
      ? {
          moment: 'باب المكتب أو الفيلا يفتح لأهل البيت ويقفل وراهم بهدوء.',
          benefit: 'دخول منظّم وآمن بدون نسخ مفاتيح أو قلق.',
        }
      : {
          moment: 'The gate clicks open for family and seals behind them quietly.',
          benefit: 'Clean, organized entry control without spare-key guesswork.',
        };
  }

  // 17b. Smart Dimmer Switches & Modules (e.g. SONOFF MINI-DIM)
  if (/\b(mini-dim|dimmer|dimming)\b/.test(text)) {
    return isRTL
      ? {
          moment: '٩:٣٠ بالليل على الكنبة، ووهج السقف يهدى لدرجة تريّح العين.',
          benefit: 'يتحكم في درجة سطوع الإضاءة بسلاسة من الموبايل أو مشاهد اليوم.',
        }
      : {
          moment: '9:30pm on the sofa, and overhead glare softens into a calm evening glow.',
          benefit: 'Smoothly dims compatible room lights from your phone or daily scenes.',
        };
  }

  // 18. Smart Switches & Inline Relays (plain on/off switching)
  return isRTL
    ? {
        moment: 'نص الليل تحت البطانية، وتطفي نور الطرقة المنسي من مكانك.',
        benefit: 'يحوّل مفتاح حيطتك لتحكم تشغيل وإيقاف من الموبايل أو بجدول يومي.',
      }
    : {
        moment: 'Midnight under the covers, and you turn off the hallway light in a tap.',
        benefit: 'Brings effortless on/off phone and schedule control to your wall lights.',
      };
}

export function getProductSceneMoment(product: Product, isRTL: boolean): string {
  return trimToMaxChars(getProductSceneStory(product, isRTL).moment, 95);
}

/**
 * Guarantee a clean, scannable 1-line scene-first benefit (strictly <= 90 chars) for product cards.
 * Never leads with model number, protocol list, wattage, or a feature stack.
 */
export function getShortProductBenefit(product: Product, isRTL: boolean): string {
  return trimToMaxChars(getProductSceneStory(product, isRTL).benefit, 90);
}

export function extractProductHighlights(
  product: Product,
  displayBrand: string | null,
  protocolNames: string[],
  isRTL: boolean,
): string[] {
  const protoText = protocolNames.join(' · ');
  const categoryName =
    product.category?.name && product.category.slug !== 'uncategorized'
      ? getLocalizedCategoryName(product.category, isRTL)
      : null;
  const inStock = Number(product.stock) > 0;

  if (isRTL) {
    return [
      protoText ? `الاتصال المدعوم: ${protoText}` : 'تحكم ذكي عبر التطبيق والجدولة',
      categoryName
        ? `${categoryName}${displayBrand ? ` من ${displayBrand}` : ''}`
        : displayBrand
          ? `منتج أصلي من ${displayBrand}`
          : 'مناسب للشقق والفلل في مصر',
      inStock
        ? 'متوفر الآن في مصر مع خيار التركيب المعتمد'
        : 'غير متوفر مؤقتاً — اسأل عن موعد التوفر عبر واتساب',
    ];
  }

  return [
    protoText ? `Connectivity: ${protoText}` : 'Smart app & automated scene control',
    categoryName
      ? `${categoryName}${displayBrand ? ` by ${displayBrand}` : ''}`
      : displayBrand
        ? `Genuine hardware by ${displayBrand}`
        : 'Built for Egyptian apartments & villas',
    inStock
      ? 'In stock in Egypt with optional certified installation'
      : 'Currently out of stock — check restock via WhatsApp',
  ];
}
