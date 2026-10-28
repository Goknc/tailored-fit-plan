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