import type { AeoFaqItem } from './aeo';

export interface AeoTopicCard {
  id: string;
  question: string;
  answer: string;
  linkTo: string;
  linkLabel: string;
}

export interface PageAeoBlock {
  heading: string;
  summary: string;
  egyptNote: string;
  faqs: AeoFaqItem[];
}

export function getHomepageAnswerSummary(isRTL: boolean) {
  if (isRTL) {
    return {
      heading: 'ما هي منصة أزكاسمارت (AzkaSmart)؟',
      summary:
        'أزكاسمارت هي متجر مصري متخصص في أجهزة المنزل الذكي وخدمة التركيب الاحترافي المعتمدة في القاهرة والقاهرة الجديدة ومصر. تساعد المنصة أصحاب الشقق والفلل في اختيار المفاتيح والأقفال والكاميرات والحساسات والباقات المتوافقة بالذكاء الاصطناعي.',
      egyptNote:
        'الأسعار بالجنيه المصري (EGP) مع الدفع الإلكتروني بالبطاقة عبر XPay أو التحويل عبر إنستاباي (azkasmart@instapay)، وشحن يُحسب بوضوح عند إتمام الطلب.',
    };
  }
  return {
    heading: 'What is AzkaSmart?',
    summary:
      'AzkaSmart is an Egyptian smart-home store and certified installation service based in New Cairo, serving homeowners and apartments across Cairo and Egypt. It combines AI-guided system planning, compatible Wi-Fi, Zigbee, Matter, and Z-Wave devices, and ready-made smart bundles.',
    egyptNote:
      'All catalog prices are shown in EGP with online card payment via XPay and InstaPay (azkasmart@instapay), plus optional certified installation at checkout.',
  };
}

export function getHomepageTopicGuides(isRTL: boolean): AeoTopicCard[] {
  if (isRTL) {
    return [
      {
        id: 'starter-kit',
        question: 'ما أفضل باقة بداية للمنزل الذكي في مصر؟',
        answer:
          'تقدم أزكاسمارت باقة الاستوديو الذكية (Studio Apartment Smart Kit) كبداية عملية للتحكم في ٤ خطوط إضاءة، التكييف عبر الريموت الذكي، هاب Zigbee، حساس حركة، وحساس باب وشباك—بسعر الكتالوج الفعلي مع تركيب احترافي مجاني داخل الباقة.',
        linkTo: '/bundles#studio',
        linkLabel: 'استكشف باقة الاستوديو',
      },
      {
        id: 'cairo-installation',
        question: 'هل توفر أزكاسمارت تركيباً ذكياً في القاهرة والقاهرة الجديدة؟',
        answer:
          'نعم. يعمل فريق أزكاسمارت من القاهرة الجديدة ويقدم خدمة التركيب والبرمجة المعتمدة في القاهرة والقاهرة الجديدة وأنحاء مصر، مع إمكانية اختيار التركيب أثناء الدفع أو الحجز عبر واتساب 01501896456.',
        linkTo: '/services',
        linkLabel: 'خدمات التركيب المعتمدة',
      },
      {
        id: 'protocols-comparison',
        question: 'ما الفرق بين Matter و Zigbee و Wi-Fi للمنازل في مصر؟',
        answer:
          'أجهزة Wi-Fi تتصل مباشرة بالراوتر دون هاب وتناسب البدء السريع بعدد أجهزة محدود. بروتوكول Zigbee (عبر هاب مثل ZBBridge-P) يوفّر شبكة مستقرة منخفضة الطاقة ومناسبة للحساسات وتخفيف الضغط عن الراوتر، بينما يسهّل معيار Matter ربط الأجهزة المعتمدة مع Apple Home وGoogle Home وAlexa.',
        linkTo: '/products',
        linkLabel: 'تصفح الأجهزة حسب البروتوكول',
      },
      {
        id: 'neutral-wire',
        question: 'كيف تختار مفتاح إضاءة ذكياً بدون سلك محايد (نيوترال)؟',
        answer:
          'الكثير من الشقق القديمة في مصر لا تحتوي علب مفاتيحها على سلك محايد (نيوترال). قبل شراء أي مفتاح لمس أو ريليه، راجع مواصفات المنتج أو اسأل أزكاسمارت لاختيار موديل يدعم العمل بدون نيوترال أو التأكد من وجود سلك النيوترال بالعلبة.',
        linkTo: '/products?category=smart-switches',
        linkLabel: 'عرض المفاتيح الذكية',
      },
      {
        id: 'armored-door-locks',
        question: 'ما القفل الذكي المناسب للأبواب المصفحة في مصر؟',
        answer:
          'توفر أزكاسمارت أقفالاً ذكية ببصمة الإصبع والكارت والكود والواي فاي من علامات مثل Levana وLEZN وBosch وSIB. قبل الطلب لباب مصفح، تحقق من سماكة الباب ومقاس الكالون وأرسل صورة الباب لفريقنا لتأكيد التوافق.',
        linkTo: '/products?category=smart-locks',
        linkLabel: 'تصفح الأقفال الذكية',
      },
      {
        id: 'ac-energy',
        question: 'كيف يساعد التحكم الذكي بالتكييف في توفير استهلاك الكهرباء؟',
        answer:
          'باستخدام ريموت تكييف ذكي (WiFi IR Remote) وحساسات الحرارة والحضور مع قواطع قياس الطاقة مثل SONOFF POW Elite، يمكنك جدولة إيقاف التكييف عند خلو الغرفة ومتابعة استهلاك الكهرباء لحظياً.',
        linkTo: '/bundles#energy',
        linkLabel: 'باقة توفير الطاقة',
      },
      {
        id: 'smart-curtains',
        question: 'كيف تعمل الستائر الذكية مع سيناريوهات الاستيقاظ؟',
        answer:
          'تتيح موتورات الستائر الذكية ووحدات التحكم في الشيش والستائر (مثل وحدات Zemismart Zigbee وموتور الستارة الذكية) جدولة الفتح التلقائي صباحاً أو الربط مع الإضاءة والتكييف في مشهد واحد من التطبيق.',
        linkTo: '/products?category=curtains-blinds',
        linkLabel: 'أجهزة الستائر الذكية',
      },
      {
        id: 'villa-security',
        question: 'ماذا تتضمن باقة أمان الفيلا من أزكاسمارت؟',
        answer:
          'تجمع باقة أمان الفيلا (Villa Security Kit) قفلاً ذكياً ببصمة الإصبع وكاميرات مراقبة داخلية وخارجية مع هاب Zigbee وحساسات أبواب وحركة وكاشف دخان وتسريب مياه—بإجمالي محسوب تلقائياً من الكتالوج المباشر مع تركيب مجاني.',
        linkTo: '/bundles#villa-security',
        linkLabel: 'استعراض باقة أمان الفيلا',
      },
      {
        id: 'brands-sold',
        question: 'ما العلامات التجارية المتوفرة في أزكاسمارت؟',
        answer:
          'يوفر المتجر أجهزة أصلية من علامات ذكية عالمية ومحلية تشمل SONOFF وFIBARO وLevana وEZVIZ وAqara وSIB وLEZN وTP-Link وHikvision وRuijie وTuya وMCOHome وZosar، مع بيانات التوافق والبروتوكول لكل منتج.',
        linkTo: '/brands',
        linkLabel: 'استكشف جميع العلامات',
      },
    ];
  }

  return [
    {
      id: 'starter-kit',
      question: 'What is the best smart-home starter kit in Egypt?',
      answer:
        'AzkaSmart’s Studio Apartment Smart Kit is designed as a complete starter package in Egypt—combining 4 SONOFF MINIR4M smart switches, a WiFi IR AC controller, a SONOFF Zigbee Bridge Pro, a motion sensor, and a door/window sensor priced at live catalog totals with free installation.',
      linkTo: '/bundles#studio',
      linkLabel: 'View Studio Starter Kit',
    },
    {
      id: 'cairo-installation',
      question: 'Can AzkaSmart install smart-home systems in Cairo and New Cairo?',
      answer:
        'Yes. Operating from New Cairo, AzkaSmart provides certified smart-home installation, device pairing, and scene configuration across Cairo, New Cairo, and Egypt. Customers can add installation at checkout or book directly via WhatsApp (01501896456).',
      linkTo: '/services',
      linkLabel: 'Explore Installation Services',
    },
    {
      id: 'protocols-comparison',
      question: 'Matter vs Zigbee vs Wi-Fi: which is better for Egyptian homes?',
      answer:
        'Wi-Fi devices connect directly to your router without a hub and suit small upgrades. Zigbee builds a dedicated low-power mesh through a bridge like ZBBridge-P so sensors stay responsive without crowding Wi-Fi, while Matter standardizes cross-ecosystem pairing across Apple Home, Google Home, and Alexa.',
      linkTo: '/products',
      linkLabel: 'Compare Protocol Devices',
    },
    {
      id: 'neutral-wire',
      question: 'Smart switches without a neutral wire: what should you check?',
      answer:
        'Many Egyptian apartments have switch boxes without a neutral wire. Before buying a smart switch or relay, check the product specifications for neutral-wire requirements or ask AzkaSmart to verify your switch wiring and match a compatible no-neutral or neutral-required module.',
      linkTo: '/products?category=smart-switches',
      linkLabel: 'Browse Smart Switches',
    },
    {
      id: 'armored-door-locks',
      question: 'Which smart lock fits an armored door in Egypt?',
      answer:
        'AzkaSmart carries smart locks from Levana, LEZN, Bosch, and SIB with fingerprint, PIN, RFID card, and Wi-Fi options. Because armored doors in Egypt vary in slab thickness and mortise dimensions, send a photo of your door edge to 01501896456 before ordering so we verify mechanical fit.',
      linkTo: '/products?category=smart-locks',
      linkLabel: 'Browse Smart Locks',
    },
    {
      id: 'ac-energy',
      question: 'How do smart AC controls and power meters help save energy?',
      answer:
        'Pairing a WiFi IR remote controller with presence/temperature sensors and power-metering switches such as SONOFF POW Elite lets you schedule AC runtimes, shut off forgotten cooling when rooms are empty, and monitor real-time kWh consumption.',
      linkTo: '/bundles#energy',
      linkLabel: 'View Energy Saving Kit',
    },
    {
      id: 'smart-curtains',
      question: 'How do smart curtains support automated wake-up routines?',
      answer:
        'Motorized curtain systems and Zigbee/Wi-Fi shutter modules automate natural daylight schedules—opening curtains at sunrise or syncing with bedroom lights and climate scenes through one app or voice assistant.',
      linkTo: '/products?category=curtains-blinds',
      linkLabel: 'Explore Curtains & Blinds',
    },
    {
      id: 'villa-security',
      question: 'What is included in the Villa Security smart-home bundle?',
      answer:
        'The Villa Security Kit combines a biometric LEZN K80 smart lock, indoor and outdoor SONOFF security cameras, a Zigbee Bridge Pro, 6 door/window sensors, 2 motion sensors, smoke and water-leak detectors—priced dynamically from live catalog stock with free certified installation.',
      linkTo: '/bundles#villa-security',
      linkLabel: 'Inspect Villa Security Kit',
    },
    {
      id: 'brands-sold',
      question: 'Which smart-home brands does AzkaSmart sell in Egypt?',
      answer:
        'AzkaSmart stocks smart hardware across SONOFF, FIBARO, Levana, EZVIZ, Aqara, SIB, LEZN, TP-Link, Hikvision, Ruijie, Tuya, MCOHome, Zosar, eWeLink, and Bosch with transparent specs and live EGP pricing.',
      linkTo: '/brands',
      linkLabel: 'Browse All Brands',
    },
  ];
}

export function getHomepageFaqs(isRTL: boolean): AeoFaqItem[] {
  if (isRTL) {
    return [
      {
        question: 'ما هو معيار Matter في المنزل الذكي؟',
        answer:
          'Matter هو معيار عالمي موحّد لأجهزة المنزل الذكي يتيح للأجهزة المتوافقة العمل بسلاسة مع Apple Home وGoogle Home وAmazon Alexa وSmartThings من دون الاعتماد على تطبيق مغلق واحد. يمكنك تصفح أجهزة Matter مثل SONOFF MINI Extreme MINIR4M مباشرة من متجر أزكاسمارت.',
      },
      {
        question: 'هل أحتاج إلى سلك محايد (نيوترال) لتركيب المفاتيح الذكية؟',
        answer:
          'بعض المفاتيح الذكية مثل سلسلة SONOFF TX وMINIR4M تتطلب وجود سلك محايد (نيوترال) في علبة الحائط، بينما توجد موديلات أخرى مصممة للعمل بدون نيوترال. افحص جدول المواصفات في صفحة كل منتج أو استشر فريق أزكاسمارت قبل الطلب لتأكيد التوافق مع تأسيس الكهرباء في شقتك.',
      },
      {
        question: 'هل تستطيع أزكاسمارت التركيب في القاهرة والقاهرة الجديدة؟',
        answer:
          'نعم، مقر أزكاسمارت في القاهرة الجديدة ويقدم فريقنا التركيب والبرمجة الاحترافية في القاهرة والقاهرة الجديدة ومناطق مصر. يمكنك إضافة خدمة التركيب عند إتمام الطلب أو التواصل على واتساب 01501896456 لتحديد المعاينة.',
      },
      {
        question: 'أي قفل ذكي يناسب الأبواب المصفحة في مصر؟',
        answer:
          'تناسب عدة موديلات من الأقفال الذكية مثل Levana وLEZN وBosch الأبواب المصفحة بشرط مطابقة سماكة الضلفة ومقاس الكالون الداخلي. يُنصح دائماً بإرسال صورة للباب ومقاس الكالون إلى أزكاسمارت عبر واتساب 01501896456 قبل الطلب لتحديد القفل المناسب.',
      },
      {
        question: 'ماذا تشمل باقة الاستوديو الذكية (Studio Kit)؟',
        answer:
          'تشمل باقة الاستوديو ٤ مفاتيح إضاءة ذكية SONOFF MINI Extreme MINIR4M (داعمة لـ Matter) وريموت تكييف ذكي WiFi IR وهاب SONOFF Zigbee Bridge Pro وحساس حركة وحساس باب وشباك Zigbee، مع حساب السعر الفوري من الكتالوج وتركيب احترافي مجاني.',
      },
    ];
  }

  return [
    {
      question: 'What is Matter?',
      answer:
        'Matter is an open smart-home interoperability standard supported by Apple Home, Google Home, Amazon Alexa, and Samsung SmartThings. It lets certified smart devices work reliably across ecosystems instead of locking your home into a single vendor app.',
    },
    {
      question: 'Do I need a neutral wire?',
      answer:
        'Many Wi-Fi touch and Matter switches—such as the SONOFF MINIR4M and TX series—require a neutral wire inside the wall box, while no-neutral modules are built for older Egyptian apartment wiring. Check each product’s specifications or send a switch-box photo to AzkaSmart on 01501896456 before ordering.',
    },
    {
      question: 'Can AzkaSmart install in Cairo?',
      answer:
        'Yes. AzkaSmart is based in New Cairo and provides certified smart-home installation and configuration across Cairo, New Cairo, and Egypt. Select professional installation during checkout or message 01501896456 on WhatsApp to coordinate setup.',
    },
    {
      question: 'Which smart lock fits an armored door?',
      answer:
        'Smart mortise locks from brands like Levana, LEZN, and Bosch can fit armored doors in Egypt depending on door thickness, mortise backset, and frame clearance. Always check the product specs and share door photos with AzkaSmart on 01501896456 before ordering so a technician verifies fitment.',
    },
    {
      question: 'What is included in the Studio Kit?',
      answer:
        'The Studio Apartment Smart Kit includes 4 SONOFF MINI Extreme (MINIR4M) Matter-enabled smart switches, 1 WiFi IR AC controller, 1 SONOFF Zigbee Bridge Pro, 1 SONOFF Zigbee motion sensor (SNZB-03P), and 1 Zigbee door/window sensor. Bundle pricing updates live from catalog totals and includes free certified installation.',
    },
  ];
}

export function getCategoryAeo(
  slug: string | null,
  categoryName: string | null,
  isRTL: boolean
): PageAeoBlock {
  const key = (slug || 'all').toLowerCase();

  if (key === 'smart-switches') {
    return isRTL
      ? {
          heading: 'إجابة سريعة: المفاتيح والريليه الذكية في مصر',
          summary:
            'تتيح المفاتيح الذكية التحكم في إضاءة المنزل من الهاتف والأوامر الصوتية وجداول التشغيل، وتشمل مفاتيح Wi-Fi وMatter وZigbee ووحدات تركب خلف المفتاح العادي من علامات مثل SONOFF وFIBARO وAVATTO.',
          egyptNote:
            'تتوفر بالأسعار المحدثة بالجنيه المصري؛ راجع متطلب السلك المحايد (نيوترال) لكل موديل أو استعن بفني أزكاسمارت في القاهرة والقاهرة الجديدة.',
          faqs: [
            {
              question: 'هل أحتاج إلى سلك محايد (نيوترال) لجميع المفاتيح الذكية؟',
              answer:
                'لا؛ بينما تتطلب بعض المفاتيح سلك نيوترال، توجد موديلات تدعم التوصيل بدون نيوترال. افحص جدول المواصفات في صفحة المنتج أو أرسل صورة لعلبة الكهرباء لفريق أزكاسمارت على 01501896456 قبل الشراء.',
            },
            {
              question: 'ما الأفضل: مفتاح لمس ذكي أم موديول خلف المفتاح العادي؟',
              answer:
                'مفاتيح اللمس مثل سلسلة SONOFF TX تغير شكل لوحة المفاتيح، بينما وحدات مثل MINIR4M تركب داخل العلبة مع الحفاظ على تصميم مفاتيح ديكور شقتك الحالي.',
            },
            {
              question: 'هل يمكن تركيب المفاتيح الذكية من خلال أزكاسمارت في القاهرة؟',
              answer:
                'نعم، تتوفر خدمة التركيب والبرمجة المعتمدة في القاهرة والقاهرة الجديدة ومصر مع عرض تكلفة الشحن النهائية عند إتمام الطلب.',
            },
          ],
        }
      : {
          heading: 'Quick Answer: Smart Switches & Relays in Egypt',
          summary:
            'AzkaSmart’s Smart Switches category covers touch wall switches, Matter-enabled relays, and Zigbee/Z-Wave in-wall modules from brands including SONOFF, FIBARO, and AVATTO for apartments and villas in Egypt.',
          egyptNote:
            'Prices are displayed in EGP; check each switch’s neutral-wire specification or ask our Cairo / New Cairo team before ordering.',
          faqs: [
            {
              question: 'Do I need a neutral wire for smart switches in Egypt?',
              answer:
                'Not every switch requires a neutral wire—some models work without neutral, while Wi-Fi/Matter modules like SONOFF MINIR4M and TX series typically require one. Always review the product specifications or ask AzkaSmart on 01501896456 before ordering.',
            },
            {
              question: 'Should I choose a wall touch switch or an inline smart relay?',
              answer:
                'Choose a smart wall switch (like SONOFF TX) if you want a new glass touch panel, or an inline module (like SONOFF MINI Extreme) if you want to keep your existing decorative switches.',
            },
            {
              question: 'Does AzkaSmart offer switch installation in Cairo and New Cairo?',
              answer:
                'Yes. Certified installation and scene programming are available across Cairo, New Cairo, and Egypt when selected at checkout or via WhatsApp 01501896456.',
            },
          ],
        };
  }

  if (key === 'smart-locks') {
    return isRTL
      ? {
          heading: 'إجابة سريعة: الأقفال الذكية في مصر',
          summary:
            'تجمع الأقفال الذكية فتح الباب ببصمة الإصبع أو الكارت أو الرقم السري أو التطبيق عن بُعد، من علامات متخصصة مثل Levana وLEZN وBosch وSIB بما يناسب أبواب الشقق والفلل والمكاتب في مصر.',
          egyptNote:
            'لتأكيد توافق القفل مع باب مصفح أو خشبي قبل الطلب، شارك صورة ومقاس الباب مع أزكاسمارت عبر واتساب 01501896456.',
          faqs: [
            {
              question: 'أي قفل ذكي يناسب الباب المصفح؟',
              answer:
                'يعتمد اختيار القفل للباب المصفح على سماكة الباب ومقاس الكالون ونظام اللسان. تواصل مع أزكاسمارت وأرسل صورة لحافة الباب والوجه الداخلي لتحديد الموديل المتوافق من Levana أو LEZN أو Bosch.',
            },
            {
              question: 'ماذا يحدث إذا فرغت بطارية القفل الذكي؟',
              answer:
                'توفر الأقفال الذكية عادةً منفذ طوارئ (مثل USB Type-C لتغذية مؤقتة بالباور بانك) أو مفتاحاً ميكانيكياً تقليدياً—راجع تفاصيل كل موديل في صفحة المنتج.',
            },
            {
              question: 'هل تشمل خدمة أزكاسمارت تركيب الأقفال في القاهرة الجديدة؟',
              answer:
                'نعم، يقدم فريقنا خدمة تركيب وضبط الأقفال الذكية في القاهرة الجديدة والقاهرة وأنحاء مصر، وتظهر الرسوم بوضوح قبل تأكيد الدفع.',
            },
          ],
        }
      : {
          heading: 'Quick Answer: Smart Locks for Egyptian Doors',
          summary:
            'AzkaSmart’s Smart Locks catalog features biometric fingerprint, PIN, RFID card, Wi-Fi mortise, and access-control locks from Levana, LEZN, Bosch, and SIB built for apartments, armored villa entrances, and offices.',
          egyptNote:
            'Before ordering for an armored door in Egypt, send door edge and lock case photos to 01501896456 so we verify compatibility.',
          faqs: [
            {
              question: 'Which smart lock fits an armored door in Egypt?',
              answer:
                'Fitment on armored doors depends on door slab thickness, backset depth, and existing mortise lock clearances. Share door measurements or photos with AzkaSmart on WhatsApp (01501896456) to confirm which Levana, LEZN, or Bosch model matches your door.',
            },
            {
              question: 'Can I still open a smart lock if the battery dies?',
              answer:
                'Most biometric smart locks include emergency power ports and/or mechanical backup keys. Check each product’s specifications or ask our team to confirm emergency access details before ordering.',
            },
            {
              question: 'Does AzkaSmart install smart locks in Cairo and New Cairo?',
              answer:
                'Yes. Professional smart-lock installation is available in New Cairo, Cairo, and across Egypt via checkout or WhatsApp scheduling.',
            },
          ],
        };
  }

  if (key === 'cameras') {
    return isRTL
      ? {
          heading: 'إجابة سريعة: كاميرات المراقبة الذكية',
          summary:
            'تضم فئة الكاميرات كاميرات داخلية متحركة وخارجية مقاومة للعوامل الجوية وكاميرات بالطاقة الشمسية والبطارية من EZVIZ وSONOFF وTapo وEufy وHikvision لمتابعة منزلك من أي مكان.',
          egyptNote:
            'أسعار الكاميرات بالجنيه المصري مع خيار التركيب الاحترافي عبر أزكاسمارت والدفع بالبطاقة (XPay) أو إنستاباي.',
          faqs: [
            {
              question: 'ما الفرق بين الكاميرات الداخلية والخارجية الذكية؟',
              answer:
                'الكاميرات الداخلية (مثل Pan & Tilt) تركز على تغطية الغرف والممرات بزاوية واسعة، بينما الكاميرات الخارجية تأتي بمقاومة للعوامل الجوية وتناسب مداخل الفلل والحدائق. راجع تصنيف الحماية IP في مواصفات كل كاميرا.',
            },
            {
              question: 'هل تتوفر كاميرات تعمل بالبطارية أو الطاقة الشمسية؟',
              answer:
                'نعم، تتوفر في المتجر موديلات لاسلكية ببطارية أو لوح شمسي مثل EZVIZ EB3 وTapo C425 KIT؛ تحقق من جدول المواصفات وتوفر المخزون في صفحة المنتج.',
            },
            {
              question: 'هل تساعد أزكاسمارت في تركيب كاميرات المراقبة وربطها بالتطبيق؟',
              answer:
                'نعم، يوفر فنيو أزكاسمارت خدمة تركيب الكاميرات وتوجيهها وربطها على الهاتف داخل القاهرة والقاهرة الجديدة ومصر.',
            },
          ],
        }
      : {
          heading: 'Quick Answer: Smart Security Cameras in Egypt',
          summary:
            'Browse indoor pan-and-tilt, weather-resistant outdoor, and solar battery smart security cameras from EZVIZ, SONOFF, Tapo, Eufy, and Hikvision on AzkaSmart.',
          egyptNote:
            'Live EGP prices and stock are updated per model, with optional certified installation in Cairo, New Cairo, and Egypt.',
          faqs: [
            {
              question: 'Which smart camera fits an apartment vs. a villa exterior?',
              answer:
                'Indoor pan-and-tilt models (such as SONOFF CAM-PT2 or EZVIZ C6) suit living rooms and nurseries, while weather-rated outdoor or solar models (such as SONOFF CAM-B1P or Tapo C425 KIT) suit gates and gardens. Check each product’s weather rating before ordering.',
            },
            {
              question: 'Do AzkaSmart security cameras require a DVR/NVR?',
              answer:
                'Many Wi-Fi models work standalone with local microSD storage or cloud options, while PoE/network cameras integrate with NVRs. Check individual product specifications or ask AzkaSmart before purchasing.',
            },
            {
              question: 'Can AzkaSmart mount and configure security cameras in Cairo?',
              answer:
                'Yes. Certified installation and app setup are available across Cairo and New Cairo; choose installation at checkout or contact 01501896456.',
            },
          ],
        };
  }

  if (key === 'curtains-blinds') {
    return isRTL
      ? {
          heading: 'إجابة سريعة: الستائر والشيش الذكية',
          summary:
            'تشمل أجهزة الستائر الذكية موتورات الستائر السحابية ووحدات تحكم Wi-Fi وZigbee للشيش والحصيرة والستائر الكهربائية من علامات مثل Zemismart وTuya وeWeLink لفتح وإغلاق الستائر تلقائياً.',
          egyptNote:
            'اسأل أزكاسمارت عن المقاس المناسب لمجرى الستارة أو الشيش قبل التركيب في القاهرة والقاهرة الجديدة.',
          faqs: [
            {
              question: 'هل أحتاج إلى تغيير الستارة الحالية لجعلها ذكية؟',
              answer:
                'إذا كانت الستارة كهربائية بالفعل بموتور تقليدي يمكن استخدام وحدة تحكم inline مثل موديولات Zigbee أو Wi-Fi، أما الستائر اليدوية فتحتاج لموتور ومجرى ستارة ذكي. استشر فريق أزكاسمارت قبل الطلب.',
            },
            {
              question: 'هل يمكن ربط الستائر الذكية بسيناريوهات الاستيقاظ والمغادرة؟',
              answer:
                'نعم، بمجرد توصيلها بتطبيق الهاتف أو الهاب المتوافق يمكنك جدولة فتح الستائر صباحاً أو غلقها تلقائياً مع تشغيل التكييف والإضاءة.',
            },
          ],
        }
      : {
          heading: 'Quick Answer: Smart Curtains & Blinds',
          summary:
            'Control motorized curtain tracks and roller shutters via app, voice, or automated sunrise schedules using curtain motors and inline Zigbee/Wi-Fi/RF modules sold on AzkaSmart.',
          egyptNote:
            'Check track length or switch wiring in specs, or send curtain photos to 01501896456 for New Cairo / Cairo measurement support.',
          faqs: [
            {
              question: 'Can existing motorized shutters or curtains become smart?',
              answer:
                'Yes, inline curtain switch modules (Zigbee or Wi-Fi/RF) can automate existing AC tubular curtain motors if wiring matches; manual tracks require a motorized curtain kit.',
            },
            {
              question: 'How do smart curtains work with wake-up routines?',
              answer:
                'Using app schedules or scene automations, curtains can open gradually at morning alarm times and close automatically during peak afternoon sun.',
            },
          ],
        };
  }

  if (key === 'climate-energy') {
    return isRTL
      ? {
          heading: 'إجابة سريعة: التحكم بالتكييف ومراقبة الطاقة',
          summary:
            'تجمع هذه الفئة أجهزة ريموت التكييف الذكية IR، الثرموستات الذكي (مثل MCOHome وSONOFF)، وقواطع قياس الطاقة مثل POW Elite للمساعدة في إدارة التبريد وتقليل الهدر الكهربائي.',
          egyptNote:
            'متوفرة في مصر بالجنيه المصري؛ راجع قدرة الأمبير والجهد في جدول المواصفات قبل التركيب على خطوط التكييف.',
          faqs: [
            {
              question: 'كيف أحوّل التكييف العادي في مصر إلى تكييف ذكي؟',
              answer:
                'يكفي تركيب جهاز WiFi IR Remote في نطاق الغرفة لينسخ إشارة ريموت التكييف ويتيح التحكم عن بُعد والجدولة من الهاتف دون أي تعديل داخل التكييف نفسه.',
            },
            {
              question: 'هل تقيس المفاتيح والقواطع الذكية استهلاك الكهرباء؟',
              answer:
                'الموديلات المخصصة لقياس الطاقة (مثل SONOFF POW Elite) تعرض قراءات الاستهلاك، بينما المفاتيح العادية تكتفي بالتشغيل والإطفاء—تحقق من مواصفات كل منتج.',
            },
          ],
        }
      : {
          heading: 'Quick Answer: Smart AC Control & Energy Monitoring',
          summary:
            'Automate air conditioning and monitor electrical loads using Wi-Fi IR controllers, smart thermostats (such as MCOHome), and power-metering switches/relays built for Egyptian climate and power loads.',
          egyptNote:
            'Check rated amperage and voltage specs for AC circuits, or bundle devices in our Energy Saving Kit with free installation.',
          faqs: [
            {
              question: 'How do I make an existing split AC smart in Egypt?',
              answer:
                'A compact WiFi IR remote controller sits in line-of-sight of your indoor AC unit and lets you control temperature, modes, and timers from your phone without opening the AC.',
            },
            {
              question: 'Can smart switches handle heavy AC or water heater loads?',
              answer:
                'Only high-amp rated power switches/contactors designed for heavy loads should control heaters or direct AC lines—check amperage specifications or consult AzkaSmart before wiring.',
            },
          ],
        };
  }

  if (key === 'all') {
    return isRTL
      ? {
          heading: 'دليل سريع: كتالوج أزكاسمارت للمنزل الذكي في مصر',
          summary:
            'تصفح كتالوج أزكاسمارت الكامل من الأجهزة الذكية الأصلية في مصر: مفاتيح إضاءة، أقفال أبواب، كاميرات، حساسات، ستائر، تحكم تكييف، وراوترات—مرتبة حسب الفئة وبروتوكول الاتصال والعلامة التجارية.',
          egyptNote:
            'جميع الأسعار بالجنيه المصري ومربوطة بالمخزون المباشر، مع خيارات دفع بالبطاقة (XPay) أو إنستاباي وتركيب معتمد في القاهرة والقاهرة الجديدة.',
          faqs: [
            {
              question: 'كيف أختار بين Wi-Fi وZigbee وMatter عند التسوق من أزكاسمارت؟',
              answer:
                'استخدم فلتر البروتوكولات في هذه الصفحة: Wi-Fi للتركيب السريع لغرفة أو غرفتين بدون هاب، وZigbee لإنشاء شبكة مستقرة لكثرة الحساسات والمفاتيح عبر هاب مثل ZBBridge-P، وMatter للتوافق المباشر مع Apple Home وGoogle Home وAlexa.',
            },
            {
              question: 'هل الأسعار والمخزون في الكتالوج محدثة؟',
              answer:
                'نعم، كل الأسعار المعروضة بالجنيه المصري وحالة التوفر تقرأ مباشرة من قاعدة بيانات المنتجات الحية، وتُحسب تكلفة الشحن عند الدفع.',
            },
            {
              question: 'هل يمكن طلب التركيب مع أي أجهزة أشتريها؟',
              answer:
                'نعم، يمكنك تفعيل خدمة التركيب الاحترافي المعتمدة في صفحة الدفع، أو شراء إحدى الباقات الجاهزة التي تشمل التركيب مجاناً.',
            },
          ],
        }
      : {
          heading: 'Quick Answer: AzkaSmart Egyptian Smart Home Catalog',
          summary:
            'Browse AzkaSmart’s live catalog of smart switches, locks, security cameras, sensors, hubs, curtain controllers, and AC automation devices filtered by category, wireless protocol, brand, and stock status.',
          egyptNote:
            'All listed items display live EGP pricing and real-time stock in Egypt, with XPay card / InstaPay checkout and optional certified installation in Cairo & New Cairo.',
          faqs: [
            {
              question: 'How do I filter devices by Wi-Fi, Zigbee, Matter, or Z-Wave?',
              answer:
                'Use the protocol filters in the sidebar on desktop or the Filters drawer on mobile to narrow devices to Wi-Fi, Matter, Zigbee, Z-Wave, Thread, KNX, or Ethernet.',
            },
            {
              question: 'Are shipping fees and warranty details shown before paying?',
              answer:
                'Shipping is calculated transparently at checkout before payment. Review our Warranty, Shipping, and Returns pages in the footer or inspect each product’s specifications table.',
            },
            {
              question: 'Can I book an AzkaSmart technician with my order?',
              answer:
                'Yes—toggle Certified Professional Installation during checkout, or contact our team on 01501896456 / info@azkasmart.com.',
            },
          ],
        };
  }

  const displayName = categoryName || slug || (isRTL ? 'الأجهزة الذكية' : 'Smart Devices');
  return isRTL
    ? {
        heading: `ملخص سريع: ${displayName} من أزكاسمارت`,
        summary: `تعرض هذه الصفحة منتجات ${displayName} المتوفرة في أزكاسمارت مع البروتوكولات المدعومة والمواصفات الفنية والأسعار المباشرة بالجنيه المصري.`,
        egyptNote:
          'متاحة للشحن داخل مصر مع خيار الدفع بالبطاقة (XPay) أو إنستاباي (azkasmart@instapay) وخدمة التركيب المعتمدة.',
        faqs: [
          {
            question: `كيف أتحقق من توافق أجهزة ${displayName} مع منزلي؟`,
            answer:
              'افحص شارة البروتوكول (Wi-Fi أو Zigbee أو Matter أو Z-Wave) وجدول المواصفات داخل كل منتج، أو تواصل مع أزكاسمارت على 01501896456 لتأكيد التوافق قبل الطلب.',
          },
          {
            question: `هل يتوفر تركيب احترافي لمنتجات ${displayName} في القاهرة؟`,
            answer:
              'نعم، تتوفر خدمة التركيب والتهيئة عبر أزكاسمارت في القاهرة والقاهرة الجديدة ومصر عند تفعيلها في صفحة الدفع أو عبر الباقات.',
          },
        ],
      }
    : {
        heading: `Quick Answer: ${displayName} at AzkaSmart`,
        summary: `Explore live ${displayName} products from AzkaSmart in Egypt, complete with protocol badges, verified specifications, and real-time EGP pricing.`,
        egyptNote:
          'Available across Egypt with card payment (XPay), InstaPay (azkasmart@instapay), checkout shipping calculation, and optional certified installation.',
        faqs: [
          {
            question: `How do I verify compatibility for ${displayName} devices?`,
            answer:
              'Check each product card’s protocol badge and the full Specifications section on its product page, or contact AzkaSmart on WhatsApp 01501896456 before ordering.',
          },
          {
            question: `Can AzkaSmart install ${displayName} products in Cairo and New Cairo?`,
            answer:
              'Yes. Certified installation and configuration are offered in Cairo, New Cairo, and Egypt when added at checkout or included in ready-made bundles.',
          },
        ],
      };
}

export function getBundlesPageAeo(isRTL: boolean): PageAeoBlock {
  if (isRTL) {
    return {
      heading: 'إجابة سريعة: باقات المنزل الذكي في أزكاسمارت',
      summary:
        'باقات أزكاسمارت هي حزم متكاملة للاستوديو والشقق والفيلات في مصر تُجمع من أجهزة الكتالوج المباشر وتُحدّث أسعارها تلقائياً حسب المخزون الفعلي، مع تضمين التركيب الاحترافي مجاناً داخل الباقة.',
      egyptNote:
        'تتيح لك صفحة الباقات تخصيص الأجهزة حسب غرف منزلك أو إضافتها للسلة دفعة واحدة مع الدفع بالبطاقة (XPay) أو إنستاباي في مصر.',
      faqs: [
        {
          question: 'ماذا تشمل باقة الاستوديو الذكية (Studio Kit)؟',
          answer:
            'تشمل باقة الاستوديو ٤ مفاتيح ذكية SONOFF MINIR4M (داعمة لـ Matter)، ١ ريموت تكييف ذكي WiFi IR، ١ هاب SONOFF Zigbee Bridge Pro، ١ حساس حركة Zigbee، و١ حساس باب وشباك Zigbee—محسوبة السعر من الكتالوج المباشر وشاملة التركيب مجاناً.',
        },
        {
          question: 'ماذا تشمل باقة أمان الفيلا (Villa Security Kit)؟',
          answer:
            'تجمع باقة أمان الفيلا قفل ذكي LEZN K80 ببصمة الإصبع، ٢ كاميرا داخلية CAM-PT2، ٢ كاميرا خارجية CAM-B1P، هاب Zigbee Bridge Pro، ٦ حساسات أبواب وشبابيك، ٢ حساس حركة، حساس دخان، وحساس تسريب مياه—مع تركيب احترافي مجاني.',
        },
        {
          question: 'هل تتغير أسعار الباقات إذا تغير سعر منتج في المتجر؟',
          answer:
            'نعم، يتم احتساب إجمالي كل باقة وتحديثه مباشرة من أسعار الأجهزة المتوفرة في قاعدة بيانات المتجر بمجرد اكتمال تحميل البيانات.',
        },
        {
          question: 'هل يمكنني تعديل مكونات أي باقة لتناسب شقتي؟',
          answer:
            'نعم، اضغط زر "تخصيص الباقة" على أي بطاقة لتعديل عدد المفاتيح أو إضافة أجهزة أخرى قبل نقل الباقة إلى السلة، مع استمرار ميزة التركيب المجاني للباقة.',
        },
      ],
    };
  }

  return {
    heading: 'Quick Answer: AzkaSmart Ready-Made Smart Home Bundles',
    summary:
      'AzkaSmart Smart Home Bundles package tested switches, AC controllers, Zigbee hubs, locks, and security sensors for Egyptian studios, apartments, and villas. Bundle totals settle dynamically from live catalog prices and include FREE certified installation.',
    egyptNote:
      'Customizing any bundle lets you adjust device quantities before adding everything to your cart in EGP via XPay card or InstaPay.',
    faqs: [
      {
        question: 'What is included in the Studio Kit?',
        answer:
          'The Studio Apartment Smart Kit includes 4 SONOFF MINI Extreme (MINIR4M) Matter-enabled smart switches, 1 WiFi IR AC remote controller, 1 SONOFF Zigbee Bridge Pro, 1 SONOFF Zigbee motion sensor (SNZB-03P), and 1 Zigbee door/window sensor, plus free certified installation.',
      },
      {
        question: 'What is included in the Villa Security Kit?',
        answer:
          'The Villa Security Kit includes 1 LEZN K80 smart fingerprint lock, 2 indoor CAM-PT2 cameras, 2 outdoor CAM-B1P cameras, 1 SONOFF Zigbee Bridge Pro, 6 door/window sensors, 2 motion sensors, 1 Zigbee smoke sensor, and 1 water leak sensor with free certified installation.',
      },
      {
        question: 'How are AzkaSmart bundle prices calculated?',
        answer:
          'Every bundle total settles automatically from live catalog prices and current stock once product data loads, matching the sum of included devices while waiving standard installation fees.',
      },
      {
        question: 'Can I customize a bundle before ordering?',
        answer:
          'Yes. Click Customize on any bundle card to add or adjust quantities based on your rooms and live stock before adding the bundle to your cart.',
      },
    ],
  };
}

export function getServicesPageAeo(isRTL: boolean): PageAeoBlock {
  if (isRTL) {
    return {
      heading: 'إجابة سريعة: خدمات التركيب والبرمجة في مصر',
      summary:
        'تقدم أزكاسمارت خدمات تركيب الأجهزة الذكية، وتهيئة التطبيقات والسيناريوهات، والاستشارات الهندسية للمنازل في القاهرة والقاهرة الجديدة وأنحاء مصر بدءاً من التخطيط حتى التشغيل الكامل.',
      egyptNote:
        'يتم تنسيق المعاينة والمواعيد مباشرة مع فريق القاهرة الجديدة عبر واتساب 01501896456 أو البريد info@azkasmart.com.',
      faqs: [
        {
          question: 'هل تستطيع أزكاسمارت التركيب في القاهرة والقاهرة الجديدة؟',
          answer:
            'نعم، يغطي فنيو أزكاسمارت القاهرة الجديدة والقاهرة الكبرى وباقي محافظات مصر وفق التنسيق المسبق. تواصل معنا عبر واتساب 01501896456 أو اختر التركيب الاحترافي أثناء الدفع.',
        },
        {
          question: 'ما الذي تشمله خدمة التركيب الاحترافي؟',
          answer:
            'تشمل الخدمة تركيب الأجهزة الكهربائية والذكية، ربط الهاب والحساسات بالتطبيق، وتهيئة أوامر التحكم الصوتي والسيناريوهات اليومية وتجربتها مع العميل.',
        },
        {
          question: 'هل تتوفر خدمة تأسيس المنزل الذكي بدون شراء باقة كاملة؟',
          answer:
            'نعم، يمكنك طلب خدمة التركيب أو الاستشارة أو التهيئة بشكل مستقل للمشروعات القائمة أو التأسيس الجديد عبر صفحة الخدمات أو الحجز مباشرة.',
        },
      ],
    };
  }

  return {
    heading: 'Quick Answer: Smart Home Installation & Consultation in Egypt',
    summary:
      'AzkaSmart provides certified smart-home installation, ecosystem configuration (Apple Home, Google Home, Alexa, Home Assistant, eWeLink), and engineering consultation for apartments and villas in Cairo, New Cairo, and Egypt.',
    egyptNote:
      'Book installation directly during checkout, bundled free with ready-made kits, or via WhatsApp 01501896456 / info@azkasmart.com.',
    faqs: [
      {
        question: 'Can AzkaSmart install in Cairo and New Cairo?',
        answer:
          'Yes. AzkaSmart serves Cairo, New Cairo, and wider Egypt by appointment. Toggle Certified Professional Installation at checkout or reach our New Cairo team on WhatsApp 01501896456.',
      },
      {
        question: 'What does certified smart-home installation include?',
        answer:
          'Installation covers physical mounting and wiring checks for smart switches, hubs, locks, and sensors, app pairing, voice assistant linking, and testing automated scenes.',
      },
      {
        question: 'Can I book system configuration or consultation without a full bundle?',
        answer:
          'Yes. You can start with our free AI Consultant online or book standalone installation, configuration, and on-site consultation services via WhatsApp or phone.',
      },
    ],
  };
}
