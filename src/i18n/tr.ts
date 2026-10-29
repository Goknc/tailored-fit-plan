export const tr = {
  onboarding: {
    title: "Seni tanıyalım",
    steps: ["Onaylar", "Vücut bilgisi", "Hedef", "Antrenman", "Beslenme", "Özet"],
    back: "Geri",
    next: "Devam",
    submit: "Programımı oluştur",
    submitting: "Kaydediliyor...",
    submitError: "Bir şeyler ters gitti. Lütfen tekrar dene.",
    consent: {
      intro:
        "Sana özel program oluşturabilmemiz için boy, kilo, yaş gibi bilgilerini işlememiz gerekiyor. Devam etmeden önce iki onayına ihtiyacımız var.",
      kvkk:
        "Sağlık verisi niteliğindeki bilgilerimin (boy, kilo, hedef, yemek ve antrenman kayıtları) programımı oluşturmak amacıyla işlenmesine açık rıza veriyorum.",
      disclaimer:
        "ShapeOnYou'nun tıbbi, diyetisyen veya antrenör tavsiyesi olmadığını; önerilerin yapay zekâ destekli ve tahmini olduğunu anlıyorum. Bir sağlık sorunum varsa önce bir uzmana danışacağım.",
      readMore: "Aydınlatma metni",
    },
    body: {
      sex: "Cinsiyet",
      birthDate: "Doğum tarihi",
      height: "Boy (cm)",
      weight: "Kilo (kg)",
    },
    goal: {
      goal: "Hedefin ne?",
      pace: "Ne kadar hızlı?",
      activity: "Günlük aktivite seviyen",
      lossBlocked:
        "Boy ve kilona göre vücut kitle indeksin 18.5'in altında; bu yüzden kilo verme hedefini sunmuyoruz.",
    },
    training: {
      env: "Nerede çalışacaksın?",
      days: "Haftada kaç gün?",
      daysOption: (d: string) => `${d} gün`,
      experience: "Deneyim seviyen",
      split: "Program tipi",
    },
    diet: {
      prefs: "Beslenme tercihlerin (birden fazla seçebilirsin)",
      prefsHint:
        "Glutensiz veya düşük FODMAP gibi tercihler bir sağlık durumundan kaynaklanıyorsa ürün etiketlerini mutlaka kontrol et; buradaki etiketler tahminidir.",
      excluded: "Yemediğin besinler",
      excludedHint: "Virgülle ayır: mantar, ciğer, bamya",
    },
    summary: {
      intro: "Bilgilerini kontrol et. Sonradan profil ayarlarından değiştirebilirsin.",
      none: "Yok",
    },
  },
  common: {
    signIn: "Google ile giriş yap",
    signOut: "Çıkış yap",
    disclaimerBand:
      "Bu program tıbbi veya diyetisyen tavsiyesi değildir; öneriler yapay zekâ destekli ve tahminidir. Gebelik, kronik hastalık veya ilaç kullanımı varsa önce bir uzmana danış.",
  },
  landing: {
    tagline: "Sana özel diyet ve antrenman programı, günlük takip ve ilerleme grafikleri.",
  },
  today: {
    title: "Bugün",
    greeting: (name: string) => `Merhaba ${name}, ana sayfa yakında burada.`,
    programLink: "Programım",
  },
  program: {
    title: "Programım",
    empty: "Henüz bir programın yok. Bilgilerine göre kalori hedefini hesaplayıp haftalık antrenman programını hazırlayalım.",
    generate: "Programımı oluştur",
    regenerate: "Programı yeniden oluştur",
    regenerateConfirm:
      "Mevcut programın arşive alınacak ve yenisi oluşturulacak. Devam edilsin mi?",
    generating: "Programın hazırlanıyor, bu 10–30 saniye sürebilir...",
    errors: {
      daily_limit: "Bugün için program oluşturma sınırına ulaştın. Yarın tekrar deneyebilirsin.",
      profile_incomplete: "Profilin eksik görünüyor. Lütfen önce profil bilgilerini tamamla.",
      weight_loss_blocked:
        "Boy ve kilona göre vücut kitle indeksin 18.5'in altında; bu yüzden kilo verme programı oluşturmuyoruz. Hedefini \"kilomu korumak\" veya \"kas kazanmak\" olarak değiştirmen gerekiyor.",
      ai_busy: "Yapay zekâ servisi şu an yoğun. Birkaç dakika sonra tekrar dene.",
      generation_failed: "Program oluşturulamadı. Lütfen tekrar dene.",
      unknown: "Bir şeyler ters gitti. Lütfen tekrar dene.",
    },
    week: (week: number, total: number) => `${week}. hafta / ${total}`,
    dateRange: (start: string, end: string) => `${start} – ${end}`,
    nutrition: {
      title: "Günlük hedefin",
      kcal: "kcal",
      protein: "Protein",
      carb: "Karbonhidrat",
      fat: "Yağ",
      grams: (g: number) => `${g} g`,
      weeklyChange: (kg: string) => `Beklenen haftalık değişim: ${kg} kg`,
      floor: (kcal: number) => `Güvenlik alt sınırı: ${kcal} kcal`,
      floorHint: "Hedef kalorin hiçbir zaman bu değerin altına inmez.",
      clamped: (kcal: number) =>
        `Hesaplanan hedefin ${kcal} kcal'lik güvenlik alt sınırının altında kaldığı için hedefin bu sınıra yükseltildi. Bu yüzden kilo kaybın seçtiğin hızdan biraz yavaş olabilir.`,
      tdee: (bmr: number, tdee: number) => `Bazal metabolizma ${bmr} kcal · Günlük harcama ${tdee} kcal`,
    },
    why: "Neden bu program?",
    splitAdjusted: (split: string) =>
      `Seçtiğin program tipi haftalık gün sayınla uyumlu olmadığı için ${split} programına geçildi.`,
    training: "Haftalık antrenman",
    day: (index: number) => `${index}. gün`,
    setsReps: (sets: number, reps: string) => `${sets} set × ${reps} tekrar`,
    rest: (sec: number) => `${sec} sn dinlenme`,
    dayKeys: {
      full_body_a: "Full Body A",
      full_body_b: "Full Body B",
      upper: "Üst vücut",
      lower: "Alt vücut",
      push: "Push (itiş)",
      pull: "Pull (çekiş)",
      legs: "Bacak",
      chest: "Göğüs",
      back: "Sırt",
      shoulders: "Omuz",
      arms: "Kol",
      core: "Karın ve bel",
    } as Record<string, string>,
  },
  enums: {
    sex: { MALE: "Erkek", FEMALE: "Kadın" },
    goal: { LOSE: "Kilo vermek", MAINTAIN: "Kilomu korumak", GAIN: "Kas kazanmak" },
    pace: { SLOW: "Yavaş", MEDIUM: "Orta", FAST: "Hızlı" },
    paceHint: {
      SLOW: "Haftada kilonun yaklaşık %0.5'i, önerilen",
      MEDIUM: "Haftada kilonun yaklaşık %0.75'i",
      FAST: "Haftada kilonun yaklaşık %1'i",
    },
    activityLevel: {
      SEDENTARY: "Hareketsiz (masa başı)",
      LIGHT: "Hafif (haftada 1–3 gün hareket)",
      MODERATE: "Orta (haftada 3–5 gün)",
      HIGH: "Yüksek (haftada 6–7 gün)",
      VERY_HIGH: "Çok yüksek (fiziksel iş + antrenman)",
    },
    trainingEnv: {
      GYM: "Spor salonu",
      HOME: "Evde (dambıl gibi temel ekipman)",
      BODYWEIGHT: "Ekipmansız",
    },
    experience: { BEGINNER: "Yeni başlıyorum", INTERMEDIATE: "Orta", ADVANCED: "İleri" },
    splitType: {
      AUTO: "Sistem önersin",
      FULL_BODY: "Full Body",
      UPPER_LOWER: "Upper / Lower",
      PPL: "Push / Pull / Legs",
      BRO_SPLIT: "Bro Split",
    },
    dietPref: {
      VEGETARIAN: "Vejetaryen",
      VEGAN: "Vegan",
      PESCATARIAN: "Pesketaryen",
      LACTOSE_FREE: "Laktozsuz",
      GLUTEN_FREE: "Glutensiz",
      LOW_FODMAP: "Düşük FODMAP",
      LOW_CARB: "Düşük karbonhidrat / keto",
    },
  },
} as const;