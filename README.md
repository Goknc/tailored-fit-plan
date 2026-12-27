# TailoredFit

[![Testler](https://github.com/Goknc/tailored-fit-plan/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Goknc/tailored-fit-plan/actions/workflows/ci.yml)

Kişisel bilgilerine göre **haftalık antrenman programı** ve **beslenme menüleri** hazırlayan, ilerlemeyi takip eden Türkçe bir fitness uygulaması.

Kullanıcı hedefini (yağ yakmak, kas kazanmak, kilo almak, formu korumak), deneyimini, ekipmanını, kısıtlarını ve yemek tercihlerini girer. Uygulama kalori ve makro hedeflerini hesaplar, uygun hareketleri ve besinleri seçer, programı ve menüleri kurar. Seçimi varsayılan olarak kural tabanlı bir motor yapar; sunucu ayarıyla yapay zekâya geçilebilir ve cevabı aynı kurallarla doğrulanır.

**Canlı site:** https://tailored-fit-plan.vercel.app · **Test dokümanı:** [TEST-DOKUMANI.md](TEST-DOKUMANI.md)

![TailoredFit ana sayfası](docs/screenshots/ana-sayfa.webp)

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

## Özellikler

- **Onboarding:** yaş, boy, kilo, hedef, aktivite, ekipman, sakatlık/kısıt, beslenme tercihi, öğün sayısı ve porsiyon tarzı; KVKK açık rıza akışı
- **Antrenman programı:** Full body, Upper/Lower, PPL ve Bro split bölünmeleri; evde hafif, ileri yaş ve fıtık/rahatsızlık için ayrı hafif programlar; haftalık rotasyon; 960+ hareket, 650+ hareketin YouTube videosu; hareket değiştirme ve alternatif önerisi
- **Beslenme:** Mifflin-St Jeor ile kalori/makro hedefi, 430+ Türk mutfağı besini, günlük 4 farklı menü, menüde besin değiştirme
- **Günlük takip:** yemek günlüğü (dünkü öğünü kopyalama, favori besinler), antrenman kaydı (set/tekrar/ağırlık), takvim
- **İlerleme:** kilo trendi grafiği, vücut ölçüleri, haftalık tartı hatırlatıcısı
- **Güvenlik:** BMI'ye göre hedef kısıtları (ör. BMI 25 ve üstünde kilo alma hedefi kapalı), program üretimine 24 saatte 10 sınırı

## Mimari

| Katman | Teknoloji |
| --- | --- |
| Uygulama | Next.js 16 (App Router, Server Components, Route Handlers), React 19, TypeScript |
| Arayüz | Tailwind CSS v4, Base UI, Recharts, Lucide |
| Veri | PostgreSQL, Prisma 7 (driver adapter) |
| Kimlik | Better Auth (Google OAuth) |
| Yapay zekâ | Groq, Gemini, isteğe bağlı Claude; sağlayıcılar arası otomatik yedekleme |
| Test | Vitest (930+ birim testi) |

```
src/
  domain/   saf iş kuralları: kalori/makro, bölünme, hareket uygunluğu, porsiyon, menü sınırları
  ai/       sağlayıcılar, istemler, JSON şemaları ve cevap doğrulama
  server/   veritabanı ve yapay zekâyı birleştiren sunucu işlemleri
  app/      sayfalar ve API rotaları
prisma/     şema, migration'lar, seed verisi (hareketler, besinler, videolar)
tests/unit/ domain ve ai katmanı testleri
```

### Yapay zekâ ne yapar, ne yapmaz?

Program varsayılan olarak kural tabanlı motorla hazırlanır. Yapay zekâ açıldığında yalnızca **seçim ve açıklama** yapar. Sayısal ve güvenlik açısından kritik kısımlar deterministik koddadır:

- Kalori ve makro hedefleri formülle hesaplanır.
- Aday hareketler ve besinler; ekipman, deneyim, kısıt ve diyet tercihine göre kodla filtrelenir. Yapay zekâ yalnızca bu listeden seçebilir.
- Cevap JSON şemasıyla doğrulanır: gün yapısı, hareket sayısı, menü kalori/protein sınırları kontrol edilir. Kurala uymayan cevap hata mesajıyla yeniden istenir.
- Porsiyonlar yapay zekâdan değil, optimizasyonla (`fitServings`) hedefe oturtulur.
- Bir sağlayıcı kota/hata verirse sıradaki denenir.

## Yerelde çalıştırma

```bash
npm install                 # prisma generate otomatik çalışır
cp .env.example .env        # değerleri doldur
npx prisma migrate deploy
npx prisma db seed          # hareketler, videolar, besinler
npm run dev                 # http://localhost:3000
```

Testler: `npm run test:run` · Lint: `npm run lint`

## Yayına alma (Vercel)

1. Bir PostgreSQL veritabanı oluştur (Neon, Supabase vb.) ve `DATABASE_URL`'i al.
2. Vercel'de projeyi içe aktar; `.env.example`'daki değişkenleri ekle. `BETTER_AUTH_URL` canlı adres olmalı.
3. Google Cloud Console'da OAuth istemcisine yönlendirme adresini ekle: `https://<alan-adı>/api/auth/callback/google`.
4. Veritabanını bir kez hazırla: yerelde `DATABASE_URL`'i canlı veritabanına çevirip `npm run db:deploy`.

## Notlar

Uygulama tıbbi tavsiye vermez; öneriler genel bilgilendirme amaçlıdır.
