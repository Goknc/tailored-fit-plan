# TailoredFit

[![Testler](https://github.com/Goknc/tailored-fit-plan/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Goknc/tailored-fit-plan/actions/workflows/ci.yml)

Sana özel **antrenman programı** ve **beslenme menüleri** hazırlayan, ilerlemeni takip eden Türkçe bir fitness uygulaması.

**[Demoyu incele](https://tailored-fit-plan.vercel.app/demo)** (kayıt gerekmez) · **[Canlı site](https://tailored-fit-plan.vercel.app)** · [Test dokümanı](TEST-DOKUMANI.md)

> Demo linki seni örnek verilerle dolu bir hesaba sokar. Bütün sayfaları gezebilirsin. Yaptığın değişiklikler kaydedilmez.

![TailoredFit ana sayfası](docs/screenshots/ana-sayfa.webp)

## Neden TailoredFit?

İnternetteki diyet ve antrenman listelerinin çoğu herkese aynı şeyi söyler. Oysa salona giden 25 yaşındaki biriyle evde çalışan, bel fıtığı olan 60 yaşındaki birinin ihtiyacı aynı değildir.

TailoredFit önce seni tanır, sonra planını kurar:

- **Sana göre hesaplar.** Günlük kalori, protein, karbonhidrat ve yağ hedefin yaşına, boyuna, kilona ve amacına göre çıkar.
- **Bildiğin yemekleri kullanır.** Menülerde mercimek çorbası, menemen, pilav gibi yemekler var. Ölçüler de tabak, kase, çay bardağı gibi bildiğin şeyler.
- **Salon şart değil.** Salon, ev ya da ekipmansız program seçebilirsin. İleri yaş ve fıtık gibi durumlar için ayrı hafif programlar var.
- **Riskli hedefe izin vermez.** Örneğin zayıf birine kilo verme programı hazırlamaz, kaloriyi güvenli sınırın altına indirmez.

## Nasıl çalışır?

1. **Kendini tanıt.** Hedefini, haftada kaç gün çalışabileceğini, ekipmanını ve yemediğin besinleri seç.
2. **Planını al.** 4 haftalık antrenman programın ve 4 farklı günlük menün hazırlanır.
3. **Beğenmediğini değiştir.** İstemediğin hareketin ya da yemeğin yerine benzerini seç.
4. **Kaydet ve ilerle.** Yediklerini, antrenmanlarını ve kilonu gir. 4 haftanın sonunda gidişatına göre kalori ayarı önerilir.

## Ekran görüntüleri

Görüntülerdeki kişi ve kayıtlar örnektir.

| Panel: günün kalorisi, makrolar ve haftalık tartı | Diyet planı: örnek menüler ve besin seçenekleri |
| --- | --- |
| ![Panel sayfası](docs/screenshots/panel.webp) | ![Diyet planı sayfası](docs/screenshots/diyet-plani.webp) |

| Antrenman planı: hareketler, video ve kas haritası | Yemek günlüğü: dünkü öğünü kopyalama ve favoriler |
| --- | --- |
| ![Antrenman planı sayfası](docs/screenshots/antrenman-plani.webp) | ![Yemek günlüğü sayfası](docs/screenshots/yemek-gunlugu.webp) |

| İlerleme: güç gelişimi ve vücut ölçüleri |
| --- |
| ![İlerleme sayfası](docs/screenshots/ilerleme.webp) |

| Mobil: panel | Mobil: antrenman planı | Mobil: ilerleme |
| --- | --- | --- |
| ![Mobil panel](docs/screenshots/mobil-panel.webp) | ![Mobil antrenman planı](docs/screenshots/mobil-antrenman.webp) | ![Mobil ilerleme](docs/screenshots/mobil-ilerleme.webp) |

## Neler var?

| | |
| --- | --- |
| **Antrenman** | 960+ hareket, 650+ hareketin videosu, haftada 2–6 günlük programlar, tek tıkla hareket değiştirme |
| **Beslenme** | 430+ yemek ve besin, 4 örnek menü, 7 beslenme tercihi (vejetaryen, vegan, glutensiz gibi) |
| **Günlük takip** | Yemek günlüğü, favori besinler, dünkü öğünü kopyalama, antrenman kaydı, takvim |
| **İlerleme** | Kilo, kalori ve güç grafikleri, vücut ölçüleri, haftalık tartı |
| **Gizlilik** | Verilerini indirme, hesabını kalıcı silme, KVKK onay adımları |

## Yapay zeka ne yapıyor?

Program ve menüler varsayılan olarak yapay zeka olmadan, kurallarla çalışan bir motorla hazırlanır. İstenirse sunucu ayarıyla hareket ve yemek seçimi yapay zekaya bırakılabilir.

İki durumda da sayıları yapay zeka belirlemez:

- Kalori ve makro hedefleri Mifflin-St Jeor formülüyle, porsiyonlar kodla hesaplanır.
- Yapay zeka yalnızca sana uygun hareket ve yemeklerin olduğu hazır listeden seçim yapar.
- Verdiği cevap kontrol edilir. Kurala uymazsa yeniden istenir, yine olmazsa kurallı motora dönülür.

---

## Teknik bilgiler

| Katman | Teknoloji |
| --- | --- |
| Uygulama | Next.js 16 (App Router), React 19, TypeScript |
| Arayüz | Tailwind CSS v4, Base UI, Recharts |
| Veri | PostgreSQL, Prisma 7 |
| Giriş | Better Auth (Google) |
| Yapay zeka (isteğe bağlı) | Groq, Gemini, Claude (biri çalışmazsa sıradakine geçilir) |
| Test | Vitest (960+ birim testi), GitHub Actions |

```
src/
  domain/   iş kuralları: kalori hesabı, program ve menü kurma, güvenlik sınırları
  server/   veritabanı işlemleri
  ai/       yapay zeka sağlayıcıları ve cevap kontrolü
  app/      sayfalar ve API
prisma/     veritabanı şeması, hareket, besin ve video verileri
tests/      birim testleri
```

İş kuralları `src/domain` altında, arayüzden ve veritabanından ayrı durur. Testlerin çoğu burayı kontrol eder. Demo hesabından gelen değişiklikleri arayüz değil sunucu reddeder ve bir test, veri değiştiren her API ucunda bu kontrolün olduğunu denetler.

## Yerelde çalıştırma

```bash
npm install                 # prisma generate otomatik çalışır
cp .env.example .env        # değerleri doldur
npx prisma migrate deploy
npx prisma db seed          # hareketler, videolar, besinler
npm run dev                 # http://localhost:3000
```

Testler: `npm run test:run` · Kod kontrolü: `npm run lint`

## Yayına alma (Vercel)

1. Bir PostgreSQL veritabanı oluştur (Neon, Supabase vb.) ve `DATABASE_URL`'i al.
2. Vercel'de projeyi içe aktar, `.env.example`'daki değişkenleri ekle. `BETTER_AUTH_URL` canlı adres olmalı.
3. Google Cloud Console'da OAuth istemcisine yönlendirme adresini ekle: `https://<alan-adı>/api/auth/callback/google`.
4. Veritabanını bir kez hazırla: yerelde `DATABASE_URL`'i canlı veritabanına çevirip `npm run db:deploy`.

## Notlar

Uygulama tıbbi tavsiye vermez. Öneriler genel bilgilendirme amaçlıdır.
