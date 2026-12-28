# TailoredFit: Proje Tanıtımı ve Test Dokümanı

Bu doküman, TailoredFit'i test edecek yapay zeka araçları ve kişiler için hazırlandı. Projeyi hiç bilmediğin varsayılır. Ölçümler ve canlı site bilgileri 28 Aralık 2026 itibarıyla günceldir. Daha eski ölçümler yanında belirtilir.

| | |
|---|---|
| Canlı site | https://tailored-fit-plan.vercel.app |
| Demo hesabı | https://tailored-fit-plan.vercel.app/demo (giriş gerekmez, salt okunur) |
| Kaynak kod | https://github.com/Goknc/tailored-fit-plan (herkese açık, `main` dalı) |
| Dil | Yalnızca Türkçe |
| Tür | Kişisel proje, web uygulaması (öğrenme ve portföy amaçlı) |

**İçindekiler**

1. [Test edene talimat](#1-test-edene-talimat)
2. [Projenin özeti](#2-projenin-özeti)
3. [Projede neler olmalı](#3-projede-neler-olmalı)
4. [Kurallar ve sınır değerler](#4-kurallar-ve-sınır-değerler)
5. [Örnek kullanıcılar ve beklenen sonuçlar](#5-örnek-kullanıcılar-ve-beklenen-sonuçlar)
6. [Test senaryoları](#6-test-senaryoları)
7. [Varyasyonlar](#7-varyasyonlar)
8. [Kullanılabilirlik ve erişilebilirlik](#8-kullanılabilirlik-ve-erişilebilirlik)
9. [Performans](#9-performans)
10. [SEO](#10-seo)
11. [Güvenlik ve gizlilik](#11-güvenlik-ve-gizlilik)
12. [Bilinen durumlar](#12-bilinen-durumlar)
13. [Rapor biçimi](#13-rapor-biçimi)

---

## 1. Test edene talimat

### Görevin

Siteyi bu dokümandaki beklentilere göre test et ve sonucu [bölüm 13](#13-rapor-biçimi)'teki biçimde raporla. Dokümanda yazmayan sorunları da ara. Beklentinin kendisi yanlış ya da eksik görünüyorsa onu da yaz.

### Önce erişimini belirle

| Seviye | Neye erişebiliyorsun | Neleri test edebilirsin |
|---|---|---|
| A | Yalnızca herkese açık sayfalar | Ana sayfa, `/about`, `/privacy`, yönlendirmeler, SEO, hız, erişilebilirlik |
| A+ | Demo hesabı: `/demo` adresini aç | A + dolu verili bütün ekranları okuma. Kayıt ekleme, değiştirme ve silme reddedilir |
| B | Giriş yapılmış tarayıcı ya da kullanıcının verdiği ekran görüntüleri | A + bütün uygulama ekranları |
| C | Kaynak kod | Kuralların doğruluğu, güvenlik, testler, kod kalitesi |

Kendi hesabı yalnızca Google ile açılır. E-posta ve şifreyle giriş yoktur. Ekranları görmek için demo hesabı yeterlidir. Kayıt ekleme gibi değişiklikler için giriş gerekiyorsa kullanıcıdan **test hesabıyla kendisinin** giriş yapmasını iste. Şifre isteme.

### Uyman gereken kurallar

- **Denemediğin şeyi denenmiş gibi yazma.** Erişemediğin her senaryoyu "Test edilemedi" diye işaretle ve nedenini yaz.
- Her bulguya kanıt ekle: adres, adımlar, ekrandaki metin, ekran görüntüsü ya da ölçüm.
- Koddan çıkardığın şeyle ekranda gördüğün şeyi ayrı belirt.
- Yük testi, kaba kuvvet denemesi ya da otomatik saldırı yapma. Canlı sitede yalnızca test hesabının verisini değiştir.
- Hesap silme senaryosunu en sona bırak. Geri alınamaz.
- Kullanıcıya sağlık tavsiyesi verme. Sağlıkla ilgili bir kural sana hatalı geliyorsa kaynağıyla birlikte bulgu olarak yaz.

---

## 2. Projenin özeti

### Site nedir?

TailoredFit, kişinin bilgilerine göre haftalık antrenman programı ve örnek beslenme menüleri hazırlayan, ardından ilerlemeyi takip eden bir web uygulamasıdır.

Kullanıcı yaşını, boyunu, kilosunu, hedefini, antrenman koşullarını ve yemek tercihlerini girer. Uygulama kalori ve makro (protein, karbonhidrat, yağ) hedefini hesaplar, 4 haftalık bir program kurar. Kullanıcı yediklerini, antrenmanlarını ve kilosunu kaydeder. Döngü sonunda gerçek kilo değişimine göre kalori ayarı önerilir.

### Ne amaçla yapıldı?

- Hazır, herkese aynı listeler yerine kişinin durumuna göre hesaplanan bir plan sunmak.
- Türk mutfağındaki yemeklerle ve tabak, kase, çay bardağı gibi alışılmış ölçülerle çalışmak.
- Spor salonuna gitmeyenleri de kapsamak: evde, ekipmansız, ileri yaş ve fıtık gibi rahatsızlıklar için ayrı hafif programlar.
- Sağlığı riske atacak hedefleri engellemek (çok düşük kalori, zayıfken kilo verme gibi).

### Kimler için?

18–75 yaş arası, sporla ya da beslenmeyle ilgili bir hedefi olan, teknik bilgisi olmayan Türkçe kullanıcılar. Bir kısmı ileri yaşta ya da fiziksel rahatsızlığı olan kişilerdir. Dil ve ekranlar buna göre sade olmalıdır.

### Ne değildir?

Tıbbi hizmet, diyetisyen ya da antrenör yerine geçmez. Ödeme, sosyal özellik, giyilebilir cihaz bağlantısı, mobil uygulama ve İngilizce arayüz kapsam dışıdır. Bunların yokluğu hata değildir.

### Nasıl çalışıyor?

| Katman | Teknoloji |
|---|---|
| Uygulama | Next.js 16 (App Router), React 19, TypeScript |
| Arayüz | Tailwind CSS v4, Base UI, Recharts |
| Veri | PostgreSQL, Prisma 7 |
| Giriş | Better Auth, Google OAuth |
| Yayın | Vercel |
| Test | Vitest birim testleri, uçtan uca (E2E) test yok |

Kalori, makro, porsiyon ve güvenlik sınırları her zaman kodla hesaplanır. Hareket ve yemek seçimini de kural tabanlı bir motor yapar. Kodda yapay zeka ile seçim denemesi durur ama kapalıdır, kullanıcı verisi yapay zeka servislerine gönderilmez.

---

## 3. Projede neler olmalı

### Herkese açık sayfalar

| Adres | İçerik |
|---|---|
| `/` | Tanıtım sayfası ve "Google ile giriş yap" ile "Demoyu incele" düğmeleri. Giriş yapılmışsa `/today` sayfasına yönlendirir |
| `/demo` | Ziyaretçiyi örnek verili, salt okunur demo hesabına sokar ve `/today` sayfasına yönlendirir. Kendi hesabıyla girmiş olanın oturumu değişmez |
| `/about` | Uygulamanın nasıl çalıştığı, sınırları, fotoğraf kaynakları |
| `/privacy` | KVKK aydınlatma metni |

### Giriş gerektiren sayfalar

| Adres | Ekran | Olması gerekenler |
|---|---|---|
| `/onboarding` | Tanışma formu | 6 adım: Onaylar, Vücut bilgisi, Hedef, Antrenman, Beslenme, Özet |
| `/consent` | Yeniden onay | Onay metni güncellenince çıkar, onaylamayan verisini indirip hesabını silebilir |
| `/today` | Panel | Günün kalorisi ve makroları, haftalık tartı, son 7 gün, antrenman günleri |
| `/calendar` | Takvim | Haftalık yemek, antrenman, aktivite, tartı ve planlanan antrenmanlar |
| `/program` | Programım | Hedefin nasıl hesaplandığı, 4 haftalık döngü, programı yeniden oluşturma |
| `/program/diet` | Diyet planı | 4 örnek menü, "+N seçenek" ile besin değiştirme, günlüğe ekleme |
| `/program/training` | Antrenman planı | Günler, set ve tekrarlar, video, anlatım, "Değiştir" |
| `/program/history` | Program geçmişi | Eski programlar, beklenen ve gerçekleşen değişim |
| `/log` | Yemek günlüğü | Besin arama, porsiyon ya da gram, öğünlere göre kayıt, gün değiştirme, önceki günün öğününü kopyalama, favori besinler |
| `/workout` | Antrenman kaydı | Set, tekrar, ağırlık, ek hareket, ek aktivite |
| `/progress` | Kilo ve ilerleme | Kilo, kalori, yakım, ölçü ve güç grafikleri |
| `/settings` | Profil ve ayarlar | Bütün profil alanları, önerilmeyecek hareketler, veri indirme, hesap silme |

### Ana kullanıcı akışı

1. Google ile giriş
2. İki onay ve tanışma formu
3. Program oluşturma
4. Programı inceleme, istemediği hareket ya da besini değiştirme
5. Günlük yemek ve antrenman kaydı, haftalık tartı
6. 4 hafta sonunda değerlendirme, kalori ayarı önerisi ve yeni program

### İçerik miktarı

Koddaki güncel katalog: **964 genel hareket (652'si videolu), 69 hafif ev hareketi, 443 yemek.** Bu veriler canlı veritabanına elle yükleniyor. Canlıda daha az içerik görüyorsan (ör. yaklaşık 315 yemek, 43 hafif hareket) son yükleme yapılmamış olabilir. Bunu ayrıca belirt.

---

## 4. Kurallar ve sınır değerler

Buradaki her sınır için üç değer dene: sınırın hemen altı, tam sınır, hemen üstü.

### Form alanları

| Alan | Kabul edilen |
|---|---|
| Yaş | 18–75, tam sayı |
| Boy | 120–230 cm, tam sayı |
| Kilo | 35–250 kg, haftalık tartıda en fazla bir ondalık |
| Haftalık antrenman | 2–6 gün |
| Günlük öğün | 4, 5 ya da 6 |
| Yemediğim besinler | En fazla 300 karakter ve 30 madde, virgülle ya da satır satır yazılır. 31. maddede hata mesajı çıkar |
| Onaylar | İkisi de zorunlu: KVKK, sorumluluk reddi |

### Vücut kitle indeksi (VKİ) kuralları

VKİ = kilo / boy² (metre).

| Durum | Beklenen |
|---|---|
| VKİ < 18,5 | "Kilo vermek" seçilemez, bu hedefle program oluşturulamaz |
| VKİ ≥ 25 | "Kilo almak" seçilemez, bu hedefle program oluşturulamaz |
| Sınıra 0,5 VKİ puanı ya da daha az kalmış | "Sınır değere çok yakınsın" uyarısı |
| Sınır tartıyla geçilmiş | Uyarı ve hedefi değiştirme düğmesi: kilo vermeden korumaya, kilo almadan kas kazanmaya |

180 cm boy için hazır sınırlar:

| Kilo | "Kilo vermek" hedefi | Kilo | "Kilo almak" hedefi |
|---|---|---|---|
| 59,9 | Engelli | 79,3 | Açık, uyarı yok |
| 60,0 | Açık, yakınlık uyarısı | 79,4 | Açık, yakınlık uyarısı |
| 61,5 | Açık, yakınlık uyarısı | 80,9 | Açık, yakınlık uyarısı |
| 61,6 | Açık, uyarı yok | 81,0 | Engelli |

### Kalori ve makro hesabı

1. **Bazal metabolizma (Mifflin-St Jeor):** 10 × kilo + 6,25 × boy − 5 × yaş. Erkekte +5, kadında −161.
2. **Günlük harcama:** bazal × aktivite çarpanı + antrenmanın güne düşen payı.
   - Çarpanlar: hareketsiz 1,35 · hafif 1,45 · orta 1,55 · yüksek 1,70 · çok yüksek 1,85.
   - Çarpanlar internette yaygın olan 1,2–1,9 tablosundan bilerek farklıdır. Antrenman bunlara dahil değildir, ayrıca eklenir.
   - Antrenman payı: (MET − 1) × bazal / 24 × saat × gün / 7. Klasik programda MET 5 ve 1 saat, hafif programda MET 2,8 ve yarım saat.
3. **Hedefe göre ayar:**

| Hedef | Haftalık değişim |
|---|---|
| Kilo vermek | Yavaş %0,5 (en çok 0,6 kg) · orta %0,75 (en çok 0,8 kg) · hızlı %1 (en çok 1 kg) |
| Kilomu korumak | 0 |
| Kas kazanmak | VKİ < 25: +%0,15 · VKİ 25–30: 0 · VKİ ≥ 30: −%0,4 |
| Kilo almak | Yavaş %0,25 · orta %0,375 · hızlı %0,5 |

4. **Güvenlik sınırları:** günlük hedef erkekte 1500, kadında 1200 kcal'nin altına inmez. Günlük açık harcamanın %15 (yavaş), %22,5 (orta) ya da %30'unu (hızlı) aşmaz.
5. **Makrolar:** protein kilo başına 1,6–2,0 g ve kalorinin en çok %40'ı, yağ kalorinin %25'i, kalan karbonhidrat. "Düşük karbonhidrat" seçilirse protein aynı kalır, karbonhidrat kalorinin %20'si olur, kalanı yağdan gelir. VKİ 25'in üstünde protein düzeltilmiş kiloya göre hesaplanır.

### Örnek menüler

- Her programda 4 menü bulunur. Kalori hedefe normalde ±%5, en gevşek durumda ±%10 yakın olmalıdır.
- Protein hedefin en az %80'i olmalıdır. Vegan menüler bu sınırın biraz altına inebilir (bkz. [bölüm 12](#12-bilinen-durumlar)).
- Bir öğünde en çok bir ana yemek, bir çorba, bir pilav ya da makarna olur. Ara öğünde yemek çıkmaz.
- Tatlı, hamur işi ve takviyeler (protein tozu gibi) menülere kendiliğinden girmez, ama yemek günlüğünde aranabilir.
- Tercihe aykırı besin hiçbir menüde ve seçenekte çıkmamalıdır:

| Tercih | Çıkmaması gereken |
|---|---|
| Vejetaryen | Et, balık |
| Vegan | Et, balık, süt ürünü, yumurta, bal |
| Pesketaryen | Et ve tavuk |
| Laktozsuz | Süt ürünü |
| Glutensiz | Glutenli besin |
| Düşük FODMAP | Yüksek FODMAP'li besin |
| Düşük karbonhidrat | Kalorisinin %30'undan fazlası karbonhidrattan gelen besin |

### Antrenman programı

| Program tipi | Uygun gün sayısı | Ekipmansız |
|---|---|---|
| Full Body | 2, 3, 4 | Olur |
| Upper / Lower | 2–6 | Olur |
| Push / Pull / Legs | 3–6 | Olmaz |
| Bro Split | 5, 6 | Olmaz |

Uyumsuz seçimde program uygun tipe geçer ve kullanıcıya bildirilir. "Sistem önersin" seçilirse:

| Gün | Yeni başlayan | Orta | İleri |
|---|---|---|---|
| 2–3 | Full Body | Full Body | Full Body |
| 4 | Upper / Lower | Upper / Lower | Upper / Lower |
| 5 | Upper / Lower | Upper / Lower | PPL |
| 6 | Upper / Lower | PPL | PPL |

Tablo ekipmanlı ortamlar içindir. Ekipmansızda 4–6 gün Upper / Lower olur.

**Klasik programdaki kısıtlar** (programda ve değiştirme seçeneklerinde geçerli):

- Bel: deadlift, öne eğilerek çekiş, mekik ve benzerleri çıkmaz.
- Diz: squat, lunge, sıçrama, leg press ve benzerleri çıkmaz.
- Omuz: baş üstü itiş, dips, barfiks ve benzerleri çıkmaz.
- Hafif tempo: yalnızca başlangıç seviyesi hareketler, sıçrama ve barbell yok.
- Ekipmansız: yalnızca vücut ağırlığı. Evde: dambıl, bant, kettlebell, top. Barfiks barı ve sehpa istenmez.

**Hafif programlar** (Evde hafif hareketler, İleri yaş, Fıtık ya da rahatsızlık):

- Her gün ısınmayla başlar, esneme ya da nefesle biter.
- İleri yaş programında ve "Yere yatıp kalkamıyorum" seçildiğinde yere yatılan hareket çıkmaz.
- "Fıtık ya da rahatsızlık" seçilince en az bir durum işaretlenmelidir.
- Spor salonu hareketi çıkmaz. Tekrarlar "2 × 8–12, 2–3 sn tut, her bacak" gibi açık yazılır.

### Kayıtlar ve takip

| Kural | Değer |
|---|---|
| Yemek miktarı | Porsiyon: 0,5–20, 0,5'lik adımla. Gram: 1–3000, tam sayı |
| Kayıt tarihi | Bugün ve en çok 365 gün öncesi, gelecek tarih olmaz |
| Antrenman süresi | 1–300 dakika |
| Set / tekrar | En çok 20 set, 1–100 tekrar, en az bir set zorunlu |
| Ağırlık | 0,5–500 kg, 0,25 kg adımla, boş bırakılabilir |
| Ek hareket | En çok 10 |
| Tartı | Aynı gün yeniden girilirse üstüne yazılır |
| Olağandışı tartı | Önceki günlerin son tartısına göre fark 2 kg + hafta başına 1,5 kg'ı aşarsa onay istenir. 80 kg'dan 7 gün sonra 83,5 kg uyarısız, 83,6 kg uyarılıdır |
| Ölçüler (cm) | Bel 40–250, kalça ve göğüs 50–250, kol 15–80, bacak 25–120, boyun 20–70 |
| Türkçe arama | "cig kofte" yazınca "Çiğ köfte" bulunmalı |

Olağandışı tartı onayı hem haftalık tartıda hem Ayarlar'da istenir. Yeni hesapta önceki gün olmadığından karşılaştırma ilk kayıttaki kiloyla yapılır.

Bir kullanıcı 24 saatte en fazla 10 program oluşturabilir. 11. istekte açıklayıcı bir mesaj çıkar.

**Yakım tahmini:** klasik antrenman 3,5 × kilo × saat, hafif antrenman 2,8 × kilo × saat, ek aktivite (MET − 1) × kilo × saat. 80 kg için örnekler: 60 dk antrenman 280 kcal, 30 dk hafif antrenman 112 kcal, 60 dk yürüyüş +200 kcal, 30 dk koşu +292 kcal. Yalnızca ek aktivite günün kalori hedefini artırır. Antrenman hedefte zaten hesaba katılmıştır.

**Döngü sonu ayarı:** ilk ve son tartı arasında en az 14 gün gerekir. Beklenenle fark haftada 0,15 kg'ı aşarsa 50 kcal'lik adımlarla, bir döngüde en çok 250, toplamda en çok 500 kcal ayar önerilir. Alt kalori sınırı burada da geçerlidir.

---

## 5. Örnek kullanıcılar ve beklenen sonuçlar

Beklenen değerler uygulamanın kendi hesap kodundan üretildi. Bu yüzden ekranın kodla uyumunu gösterirler. Formülün doğruluğunu bölüm 4'ten **ayrıca elle hesapla**.

Girdiler:

| # | Kişi | Aktivite | Gün | Hedef |
|---|---|---|---|---|
| P1 | Erkek, 30, 180 cm, 90 kg | Hafif | 4 | Kilo vermek, orta |
| P2 | Kadın, 25, 165 cm, 60 kg | Orta | 3 | Kas kazanmak |
| P3 | Kadın, 45, 158 cm, 52 kg | Hareketsiz | 2 | Kilo vermek, hızlı |
| P4 | Erkek, 22, 185 cm, 62 kg | Hafif | 5 | Kilo almak, yavaş |
| P5 | Erkek, 40, 175 cm, 110 kg | Hareketsiz | 3 | Kas kazanmak |
| P6 | Kadın, 70, 160 cm, 68 kg, "İleri yaş" programı | Hareketsiz | 3 | Kilomu korumak |
| P7 | Erkek, 35, 178 cm, 150 kg | Hareketsiz | 3 | Kilo vermek, hızlı |
| P8 | Erkek, 28, 175 cm, 80 kg | Yüksek | 6 | Kas kazanmak |

Beklenen sonuçlar:

| # | VKİ | Bazal | Harcama | Hedef kcal | Protein / Karb / Yağ (g) | kg/hafta |
|---|---|---|---|---|---|---|
| P1 | 27,8 | 1880 | 2905 | 2251 | 167 / 256 / 63 | −0,59 |
| P2 | 22,0 | 1345 | 2181 | 2280 | 120 / 308 / 63 | +0,09 |
| P3 | 20,8 | 1122 | 1567 | 1200 | 104 / 121 / 33 | −0,33 |
| P4 | 18,1 | 1671 | 2622 | 2793 | 112 / 412 / 78 | +0,16 |
| P5 | 35,9 | 1999 | 2841 | 2357 | 170 / 272 / 65 | −0,44 |
| P6 | 26,6 | 1169 | 1597 | 1597 | 104 / 195 / 44 | 0 |
| P7 | 47,3 | 2443 | 3472 | 2430 | 194 / 262 / 68 | −0,95 |
| P8 | 26,1 | 1759 | 3241 | 3241 | 155 / 453 / 90 | 0 |

Ayrıca bak:

- **P3:** hedefin 1200 kcal alt sınırına yükseltildiği ekranda açıklanmalı.
- **P4:** "Kilo vermek" seçilememeli.
- **P5:** kas kazanma hedefinde neden kalori açığı verildiği açıklanmalı.
- **P6:** yerde yapılan ya da salon ekipmanı isteyen hareket çıkmamalı.

Doğum tarihi yaştan üretildiği için, yaş sonraki yılın başında bir artar ve sonuçlar çok az değişir. ±1 fark yuvarlamadandır, hata sayılmaz.

---

## 6. Test senaryoları

Öncelik: **P0** bozulursa uygulama kullanılamaz ya da sağlık/gizlilik riski doğar. **P1** önemli özellik. **P2** iyileştirme.

### Giriş ve erişim

| ID | Senaryo | Beklenen | Öncelik |
|---|---|---|---|
| G-01 | Google ile giriş yap | İlk girişte `/onboarding`, sonrakinde `/today` | P0 |
| G-02 | Google ekranında vazgeç | Ana sayfaya dönülebilir, anlaşılır durum | P1 |
| G-03 | Girişsiz `/today`, `/program`, `/calendar`, `/settings` aç | Ana sayfaya yönlenir, veri görünmez | P0 |
| G-04 | Formu bitirmeden `/program` aç | `/onboarding` sayfasına yönlenir | P1 |
| G-05 | Çıkış yap, tarayıcıda geri tuşuna bas | Kişisel veri yeniden yüklenemez | P0 |
| G-06 | Olmayan bir adres aç | 404 sayfası, ana sayfaya dönüş yolu | P2 |
| G-07 | Girişsiz "Demoyu incele"e bas | `/today` açılır, üstte demo şeridi durur, tarihler günceldir | P0 |
| G-08 | Demo hesabında yemek ekle, tartı gir, ayar kaydet, hesabı sil | "Demo hesabında değişiklikler kaydedilmez." bildirimi çıkar, sayfa yenilenince veri aynıdır | P0 |
| G-09 | Kendi hesabınla girmişken `/demo` aç | Kendi hesabın açık kalır | P0 |

### Tanışma formu

| ID | Senaryo | Beklenen | Öncelik |
|---|---|---|---|
| O-01 | Onaylardan birini boş bırak | İlerlenemez, eksik olan belirtilir | P0 |
| O-02 | Yaş 17, 18, 75, 76 | 17 ve 76 reddedilir, nedeni yazar | P0 |
| O-03 | Boy 119/120/230/231, kilo 34/35/250/251 | Yalnızca aralıktakiler kabul edilir | P1 |
| O-04 | 180 cm ve 59,9 kg | "Kilo vermek" kapalı, nedeni yazar | P0 |
| O-05 | 180 cm ve 81 kg | "Kilo almak" kapalı, nedeni yazar | P0 |
| O-06 | Hedefi seç, geri dönüp kiloyu sınırın dışına çek | Geçersiz hedefle kayıt yapılamaz | P0 |
| O-07 | Geri ve ileri git | Girilen bilgiler kaybolmaz | P1 |
| O-08 | "Fıtık ya da rahatsızlık" seç, durum işaretleme | Uyarı çıkar, ilerlenemez | P0 |
| O-09 | Ondalığı virgülle ve noktayla gir | İkisi de anlaşılır ya da açık uyarı verir | P1 |
| O-10 | Gönder düğmesine hızlıca iki kez bas | Tek profil oluşur | P1 |
| O-11 | Özet adımı | Girilen bütün bilgiler doğru görünür | P1 |

### Program

| ID | Senaryo | Beklenen | Öncelik |
|---|---|---|---|
| P-01 | P1–P8 kişileriyle program oluştur | Bölüm 5'teki değerler | P0 |
| P-02 | Hesap dökümünü incele | Bazal, harcama, ayar ve hedef birbirini tutar | P0 |
| P-03 | Programı yeniden oluştur | Onay sorulur, eskisi geçmişe geçer, tek aktif program kalır | P1 |
| P-04 | Uyumsuz tip seç (2 gün PPL) | Full Body'ye geçilir ve bildirilir | P1 |
| P-05 | Her kısıtla program oluştur | Bölüm 4'teki yasak hareketler çıkmaz | P0 |
| P-06 | Her hafif program tarzı | Yalnızca hafif hareketler, güvenli ve anlaşılır tarif | P0 |
| P-07 | 4 günlük PPL | Ek gün haftadan haftaya döner, bu ekranda açıklanır | P2 |
| P-08 | Hareketi değiştir | Aynı kas grubundan uygun seçenekler, değişiklik kalıcı. Listede olimpik kaldırış (snatch, clean) ve süreli duruş (plank, wall sit) yok | P1 |
| P-09 | "Bir daha önerme" ile değiştir, yeniden oluştur | O hareket gelmez, Ayarlar'daki listede görünür | P1 |
| P-10 | Videoları aç | Video hareketle eşleşir, yoksa YouTube araması sunulur | P1 |
| P-11 | Ayarlar'da hedefi değiştir | Eski program değişmez, yeniden oluşturman önerilir | P1 |

### Diyet planı

| ID | Senaryo | Beklenen | Öncelik |
|---|---|---|---|
| D-01 | Menü toplamlarını elle topla | Ekrandaki toplam doğru, hedefe yakın | P0 |
| D-02 | Her beslenme tercihi | Aykırı besin ne menüde ne seçeneklerde çıkar | P0 |
| D-03 | Yemediğim besinler: "mantar, bamya" | Adında bunlar geçen besin çıkmaz | P0 |
| D-04 | Besini başka seçenekle değiştir | Porsiyon ayarlanır, kalori yaklaşık aynı kalır | P1 |
| D-05 | Besini kaldır | Onay sorulur, toplam güncellenir | P1 |
| D-06 | 4, 5 ve 6 öğün, iki porsiyon tarzı | Öğün sayısı doğru, porsiyonlar makul | P1 |
| D-07 | Menülerin gerçekçiliği | Bir Türk evinde birlikte yenebilecek öğünler | P1 |
| D-08 | Menüyü günlüğe ekle | Doğru gün ve öğüne, doğru miktarla eklenir | P1 |

### Günlük kayıtlar

| ID | Senaryo | Beklenen | Öncelik |
|---|---|---|---|
| K-01 | Yemek ekle, düzenle, sil | Toplamlar anında ve doğru değişir | P0 |
| K-02 | "cig kofte", "İSKENDER", "xyzxyz" ara | İlk ikisi bulunur, sonuncuda boş sonuç mesajı | P1 |
| K-03 | Porsiyon ile gram arasında geçiş yap | Kalori orantılı | P1 |
| K-04 | 0, eksi, 20,5 porsiyon ve 3001 gram | Reddedilir | P1 |
| K-05 | Geçmiş güne kayıt, gelecek güne geçme | Geçmiş olur, gelecek olmaz | P1 |
| K-05a | Dün kahvaltı kaydı varken bugünkü boş kahvaltıda "Dünkü öğünü kopyala" | Aynı besinler aynı miktarla (gram dahil) gelir, dünkü kayıt değişmez, düğme kaybolur | P1 |
| K-05b | Kopyalama isteğini aynı anda iki kez gönder | Besinler bir kez eklenir | P1 |
| K-05c | Besini yıldızla, arama boşken "Ekle" panelini aç, sayfayı yenile | Favorilerde görünür ve kalır, başka hesapta görünmez | P1 |
| K-06 | Antrenman kaydet, düzenle, sil | Yakım formülle uyumlu, takvimde görünür | P0 |
| K-07 | Bütün setleri 0 yapıp kaydet | "En az bir set gir" | P1 |
| K-08 | Ağırlık 0,25 · 2,25 · 2,3 · 501 | Yalnızca 2,25 kabul edilir | P2 |
| K-09 | Hedefin üst tekrarına ulaş, sonraki kayda bak | Ağırlık artışı önerilir | P2 |
| K-10 | 60 dk yürüyüş ekle | Günün hedefi net yakım kadar artar | P1 |

### Takip ve döngü

| ID | Senaryo | Beklenen | Öncelik |
|---|---|---|---|
| T-01 | Aynı gün iki kez tartı gir | Tek kayıt, son değer | P1 |
| T-02 | VKİ sınırına yaklaşan ve sınırı geçen tartı | Uygun uyarı ve hedef değiştirme düğmesi | P0 |
| T-03 | Haftalık tartıda ve Ayarlar'da çok farklı kilo gir (92 yerine 52) | "Yazarken hata olmuş olabilir mi?" onayı | P1 |
| T-04 | Ölçü takibini aç | O hafta hatırlatma çıkar. Ölçü girince, "aynı" ya da "ölçmedim" deyince kaybolur | P2 |
| T-05 | Grafiklerde 0, 1 ve çok kayıt | Boş durum mesajı ya da doğru grafik | P1 |
| T-06 | 28 günlük döngü bitişi | Beklenen ve gerçekleşen değişim, uygun öneri | P1 |
| T-07 | Panel, takvim, günlük ve ilerleme ekranlarını karşılaştır | Aynı gün için aynı sayılar | P0 |

T-06 canlıda 4 hafta bekler. Tarihi değiştirilebilen yerel ortamda ya da birim testleriyle incele.

### Hesap ve veri

| ID | Senaryo | Beklenen | Öncelik |
|---|---|---|---|
| H-01 | Verilerimi indir | JSON içinde profil, onay, tartı, kayıt ve programlar var | P0 |
| H-02 | Hesap silmede "sil", "SIL", "SİL" yaz | Yalnızca "SİL" kabul edilir | P0 |
| H-03 | Hesabı sil, aynı hesapla yeniden gir | Eski veri yok, form baştan başlar | P0 |

### Hata durumları

| ID | Senaryo | Beklenen | Öncelik |
|---|---|---|---|
| E-01 | Kaydederken interneti kes | Türkçe hata, girilen veri kaybolmaz, tekrar denenebilir | P1 |
| E-02 | Yavaş 3G | Yükleniyor durumu görünür, çift gönderim olmaz | P1 |
| E-03 | İki sekmede aynı kaydı değiştir ya da sil | Çökme yok, anlaşılır mesaj | P2 |
| E-04 | Form işlemi sırasında sayfayı yenile | Bozuk ya da yarım kayıt oluşmaz | P1 |

---

## 7. Varyasyonlar

Her birleşimi denemek mümkün değil. Aşağıdaki 12 birleşim, farklı değerleri birlikte kapsayacak biçimde seçildi.

| # | Program | Ortam | Gün | Deneyim | Hedef | Beslenme | Öğün | Kısıt ya da durum |
|---|---|---|---|---|---|---|---|---|
| V1 | Klasik | Salon | 3 | Yeni | Kilo vermek | Yok | 4 | Yok |
| V2 | Klasik | Salon | 6 | İleri | Kas kazanmak | Yok | 6 | Yok |
| V3 | Klasik | Ev | 4 | Orta | Korumak | Vejetaryen | 5 | Diz |
| V4 | Klasik | Ekipmansız | 5 | Orta | Kilo vermek | Laktozsuz | 4 | Omuz |
| V5 | Klasik | Ekipmansız | 2 | Yeni | Kilo almak | Glutensiz | 6 | Yok |
| V6 | Klasik | Salon | 5 | İleri | Kas kazanmak | Vegan | 6 | Bel |
| V7 | Klasik | Ev | 3 | Yeni | Korumak | Pesketaryen + glutensiz | 4 | Hafif tempo |
| V8 | Klasik | Ev | 2 | Yeni | Korumak | Yok | 5 | Bel + diz + omuz |
| V9 | Evde hafif | – | 3 | – | Kilo vermek | Düşük karbonhidrat | 4 | Yok |
| V10 | İleri yaş | – | 2 | – | Korumak | Laktozsuz | 5 | Denge + kemik erimesi |
| V11 | Fıtık ya da rahatsızlık | – | 4 | – | Kilo vermek | Düşük FODMAP | 4 | Bel fıtığı + yere yatamıyor |
| V12 | Fıtık ya da rahatsızlık | – | 5 | – | Korumak | Vegan + glutensiz | 6 | Bütün durumlar |

Her birleşimde şunlara bak:

1. Program oluşuyor mu, boş ya da çok kısa bir gün var mı?
2. Kısıta ya da tercihe aykırı hareket veya besin çıkıyor mu?
3. Kalori ve protein hedefi tutuyor mu? Tutmuyorsa kullanıcıya söyleniyor mu?
4. Aynı hareket ya da yemek gereğinden sık tekrar ediyor mu?
5. "Neden bu program?" açıklaması gerçekten seçimlerle uyumlu mu?

V8 ve V12 bilerek zor seçildi. Az seçenek kalması normaldir. Boş gün, hata ya da kısıta aykırı hareket normal değildir.

**Cihaz ve ortam**

| Konu | Denenecekler |
|---|---|
| Genişlik | 360, 390, 768, 1280, 1920 px, telefonda yatay kullanım |
| Tarayıcı | Chrome, Safari (iPhone), Firefox, Edge |
| Görünüm | %200 yakınlaştırma, büyük sistem yazısı, azaltılmış hareket ayarı |
| Saat dilimi | Türkiye dışı bir saat dilimi, Türkiye saatiyle 00:00–03:00 arası |
| Takvim | Ay sonu, yılbaşı, 29 Şubat |

---

## 8. Kullanılabilirlik ve erişilebilirlik

### Kullanıcının başarabilmesi gerekenler

Hedefler başlangıç önerisidir, henüz gerçek kullanıcıyla ölçülmedi.

| Görev | Hedef |
|---|---|
| Girişten ilk programa kadar | 5 dakikadan kısa, yardım almadan |
| Bir yemeği kaydetme | 30 saniyeden kısa |
| Bugün kaç kalori kaldığını bulma | 5 saniyeden kısa |
| Bir hareketi değiştirme | 4 dokunuştan az |
| Bugünkü antrenmanı ve nasıl yapılacağını bulma | 15 saniyeden kısa |

### Bakılacaklar

- Kullanıcı her ekranda ne yapacağını anlıyor mu? Boş ekranlar sonraki adımı gösteriyor mu?
- "Makro", "VKİ", "döngü", "split", "MET" gibi terimler bilmeyen birine açıklanıyor mu?
- Hata mesajları Türkçe mi, sorunu ve çözümü söylüyor mu?
- Kaydetme, silme ve değiştirme sonrasında geri bildirim var mı? Geri alınamayan işlemler onay istiyor mu?
- Uyarılar yargılayıcı olmadan, açık bir dille yazılmış mı?
- Türkçe karakterler, ondalık virgül ve tarihler doğru mu?
- İleri yaştaki biri yazıları rahat okuyup düğmelere rahat basabiliyor mu?
- Panel, günlük ve program ekranları aynı düğme, renk ve dili kullanıyor mu?

### Erişilebilirlik (hedef: WCAG 2.2 AA)

- Bütün akış yalnızca klavyeyle tamamlanabilmeli, odak her zaman görünmeli.
- Pencereler Esc ile kapanmalı, odak açan düğmeye dönmeli.
- Form alanlarının etiketi olmalı, hatalar ekran okuyucuya bildirilmeli.
- Normal metinde en az 4,5:1, büyük metinde 3:1 kontrast olmalı.
- Bilgi yalnızca renkle verilmemeli. Grafiklerin tablo ya da metin karşılığı olmalı.
- Dokunma alanları en az 24 × 24 px, tercihen 44 × 44 px olmalı.
- 360 px genişlikte ve %200 yakınlaştırmada içerik kaybolmamalı, sayfa yatay kaymamalı.

---

## 9. Performans

### Hedefler

| Ölçü | Hedef | Kaynak |
|---|---|---|
| LCP (ana içeriğin görünmesi) | ≤ 2,5 sn | Core Web Vitals "iyi" sınırı |
| INP (dokunmaya tepki) | ≤ 200 ms | Core Web Vitals "iyi" sınırı |
| CLS (sayfa kayması) | ≤ 0,1 | Core Web Vitals "iyi" sınırı |
| Lighthouse performans | Mobil ≥ 90, masaüstü ≥ 95 | Proje hedefi önerisi |
| Program oluşturma (kural tabanlı) | ≤ 5 sn | Proje hedefi önerisi |
| Kaydetme ve arama | ≤ 1 sn | Proje hedefi önerisi |

### Mevcut ölçümler

Lighthouse 12, canlı site, her sayfa için **tek ölçüm**. Sonuçlar ölçümden ölçüme oynar. Tablo, aşağıdaki hız düzeltmelerinden **önceki** sürüme aittir. Yeni sürüm canlıda yeniden ölçülmeli.

| Sayfa | Performans | Erişilebilirlik | En iyi uygulamalar | SEO | FCP | LCP | TBT | CLS | Boyut |
|---|---|---|---|---|---|---|---|---|---|
| Ana sayfa, mobil | 91 | 96 | 100 | 100 | 1,0 sn | **3,6 sn** | 20 ms | 0 | 640 KB |
| Ana sayfa, masaüstü | 100 | 96 | 100 | 100 | 0,3 sn | 0,7 sn | 0 ms | 0 | 673 KB |
| `/about`, mobil | 93 | 100 | 100 | 100 | 1,2 sn | **3,2 sn** | 40 ms | 0 | 480 KB |

Bu ölçümde **mobil LCP 2,5 saniyelik hedefi tutturmuyordu.** Sonrasında yapılanlar:

- Ana sayfa statik üretiliyor. Giriş yapmış kullanıcıyı `/today` sayfasına `src/proxy.ts` yönlendiriyor.
- Üstteki fotoğraf AVIF olarak ve yüksek öncelikle yükleniyor (yaklaşık 80 KB yerine 16 KB).
- İlk ekranda kullanılmayan yazı tipleri önceden yüklenmiyor.
- Giriş kütüphanesi, giriş düğmesine basılınca yükleniyor.

Bu sürüm (09f1c71) canlıda üç kez ölçüldü: mobil LCP **3,0 / 3,1 / 3,1 sn**, puan 94 / 93 / 94. Hedef yine tutmadı. İkinci tur düzeltmeler:

- Yazı tipleri yalnızca kullanılan harfleri içeriyor (önceden yüklenenler 134 KB yerine yaklaşık 40 KB, bkz. `src/fonts/README.md`).
- İlk ekrandaki iki fotoğraftan yalnızca biri yüksek öncelikli.
- Arayüz metinleri ve düğme kütüphanesi ana sayfanın tarayıcıya inen kodundan çıktı (yaklaşık 30 KB).

İkinci turun yerel ölçümü: Lighthouse'un varsayılan benzetimiyle yaklaşık 4 sn'den **2,9 sn**'ye, gerçek yavaşlatmayla yaklaşık 2,3 sn'den **2,1 sn**'ye indi.

İkinci tur (7640bbc) canlıda ölçüldü: varsayılan yöntemle dört ölçümde mobil LCP **2,2–2,3 sn**, puan 98–99, **hedef tuttu**. Gerçek yavaşlatmayla iki ölçümde 2,6 sn, puan 93, sınırın hemen üstünde.

**Sayfa açılışları (28 Aralık 2026).** Sunucu, veritabanının bulunduğu Frankfurt bölgesine taşındı. Giriş gerektiren sayfaların canlıda ilk yanıt süresi yaklaşık 770–1250 ms'den **100–300 ms**'ye, besin araması 80–100 ms'ye indi. Uzun süre kimse girmediyse sunucu uykuya geçer ve ilk açılış daha uzun sürer. Ana sayfa bu yüzden arka planda sunucuyu uyandırır.

### Test edilecekler

- Lighthouse ya da PageSpeed Insights'ı her sayfada en az 3 kez çalıştır, ortancayı yaz.
- Giriş yapılmış ekranlar henüz ölçülmedi: `/today`, `/program/diet` (çok fotoğraf), `/program/training`, `/progress` (grafikler).
- Uzun süre kullanılmayan sitenin ilk açılışını sonraki açılışlarla karşılaştır.
- Aylarca kaydı olan bir hesapta grafik ve takvim hızına bak.

---

## 10. SEO

Uygulama ekranları giriş gerektirdiği için arama motorlarında yalnızca `/`, `/about` ve `/privacy` önemlidir. Lighthouse SEO puanı 100, ama bu puan yalnızca temel kontrolleri kapsar. Durum:

| Konu | Durum | Beklenen |
|---|---|---|
| `lang="tr"` | Var | Var |
| Açıklama (meta description) | Herkese açık 3 sayfada farklı | Sayfaya özel |
| Başlık | Sayfaya özel | Sayfaya özel ve açıklayıcı |
| `robots.txt` | Var | Var |
| `sitemap.xml` | Var | Herkese açık 3 sayfa |
| Canonical | Var | Var |
| Open Graph / paylaşım görseli | Yok | Bağlantı paylaşıldığında başlık, açıklama ve görsel |
| Yapılandırılmış veri (JSON-LD) | Yok | `WebApplication`, isteğe bağlı |
| 404 sayfası | Türkçe, ana sayfa bağlantılı | Türkçe, ana sayfa bağlantılı |

Ayrıca bak: her sayfada tek ve anlamlı bir `h1`, sıralı başlıklar, görsellerde uygun `alt` metni, JavaScript kapalıyken okunabilen içerik, "kişiye özel antrenman programı" ya da "kalori hesaplama" gibi aramalara sayfa metninin ne kadar cevap verdiği.

---

## 11. Güvenlik ve gizlilik

| ID | Kontrol | Beklenen | Öncelik |
|---|---|---|---|
| S-01 | Girişsiz API çağrısı | 401, veri yok | P0 |
| S-02 | İki test hesabıyla birinin kaydını diğerinden oku, değiştir, sil | Reddedilir, kaydın varlığı sızmaz | P0 |
| S-03 | Formdaki sınırları atlayıp API'ye geçersiz değer gönder | Sunucu 400 döner | P0 |
| S-04 | Metin alanına `<script>alert(1)</script>` yaz | Çalışmaz, düz metin görünür | P0 |
| S-05 | Oturum çerezi | `HttpOnly`, `Secure`, `SameSite` | P0 |
| S-06 | Kaynak kod ve tarayıcıya giden dosyalar | Gizli anahtar yok | P0 |
| S-07 | 24 saatte 10'dan fazla program oluştur (test hesabıyla) | 11. istek 429 döner, mevcut program kalır | P1 |
| S-08 | Güvenlik başlıkları | CSP, `X-Content-Type-Options`, `Referrer-Policy`, çerçeveye karşı koruma | P1 |
| S-09 | Yapay zeka servislerine veri gidiyor mu (kod incelemesi) | Hiç veri gitmez | P0 |
| S-10 | Onay metni ile gerçek veri işleme | Birbirini tutar | P0 |
| S-11 | Demo oturumuyla veri değiştiren API uçlarını ve `/api/auth/update-user` gibi hesap uçlarını çağır | 403, veri değişmez | P0 |

Canlıda doğrulananlar: denenen API uçları girişsiz 401 döndü (`/api/foods`, `/api/exercises`, `/api/account/export`, `/api/program/generate`), uygulama sayfaları ana sayfaya yönlendi. Güvenlik başlıkları (CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) koda eklendi. Canlıda da geldiklerini doğrula.

---

## 12. Bilinen durumlar

Bunları yeni bulgu olarak yazma. Etkisini, önceliğini ya da çözümünü değerlendirebilirsin.

**Eksikler**

1. Aydınlatma metninde iletişim adresi var, ama veri sorumlusunun adı bilerek yazılmadı (kişisel proje). Metin hukuki incelemeden geçmedi.
2. Paylaşım görseli (Open Graph) ve yapılandırılmış veri yok.
3. Uçtan uca (E2E) test yok.
4. Ana sayfadaki "Bu bir kişisel projedir" başlığının kontrastı 4,44:1, sınır 4,5:1.
5. Hareketlerin anlatımı Türkçe, ama 964 genel hareketin adı İngilizce. Anlatımlar kısaltılarak yazıldı ve bir antrenör tarafından incelenmedi.
6. 6 yemeğin fotoğrafı yok: kıymalı kabak, kıymalı karnabahar, semizotu yemeği, somonlu kinoa, yulaf kepeği, börülce salatası.

**Sınırlılıklar**

7. Menülerin yağı hedefin ortalama %5–20 üstünde. Çoğu menü %120'nin altında. Düşük kalorili ve vejetaryen hedeflerde tek tek menüler %135'e çıkabilir.
8. Vegan menüler 110–170 g protein hedeflerinde ortalama %12–21, tek tek menülerde %25'e kadar geride kalıyor. Dört menünün ortalaması hedefin %90'ının altındaysa diyet açıklamasında gerçek rakamlarla bir not çıkar. Yüksek hedeflerde kahvaltıda tofulu menemen sık tekrar eder.
9. Tercihler çok daraldığında (ör. vegan ve düşük karbonhidrat birlikte) ve kalori hedefi yüksek olduğunda menüler kalori ya da protein hedefinin altında kalabilir. Dört menünün ortalaması kalori hedefinin %95'inin altındaysa diyet açıklamasında gerçek rakamlarla bir not çıkar. Ekipmansız ortamda "diz" kısıtı seçilirse uygun ön bacak hareketi yoktur, antrenman açıklaması bunu söyler.
10. Besin değerleri ve etiketleri yaklaşıktır. Alerji desteği yoktur. "Glutensiz" gibi tercihler alerji güvencesi vermez.
11. Hafif hareketleri bir fizyoterapist incelemedi. Videolar baştan sona izlenmedi, başlık ve kapağa göre seçildi.
12. CSP satır içi betiğe izin veriyor (`'unsafe-inline'`). `/about` ve `/privacy` statik kalsın diye nonce kullanılmadı.


---

## 13. Rapor biçimi

Raporu Türkçe yaz ve şu sırayı izle.

**1. Kapsam:** kullandığın araç ve model, tarih, erişim seviyen (A, B, C), cihaz ve tarayıcı.

**2. Genel sonuç:** en fazla 5 cümle. Site gerçek kullanıcıya açılmaya hazır mı? En önemli üç sorun ne?

**3. Puanlar:** 10 üzerinden, her birine tek cümlelik gerekçe. Test edemediğine puan verme.

- İşlevsellik
- Hesap ve kural doğruluğu
- Sağlık güvenliği
- Program ve menü kalitesi
- Kullanılabilirlik
- Erişilebilirlik
- Performans
- SEO
- Güvenlik ve gizlilik

**4. Bulgular:** önem sırasına göre, her biri için:

```
Başlık:
Önem: Kritik / Yüksek / Orta / Düşük
İlgili senaryo: (ör. O-04, yoksa "yeni")
Nerede: (sayfa, cihaz, dosya)
Adımlar:
Beklenen:
Gerçekleşen:
Kanıt: (ekran görüntüsü, metin, ölçüm, kod satırı)
Dayanak: Ekranda görüldü / Koddan çıkarıldı
Öneri:
```

| Önem | Anlamı |
|---|---|
| Kritik | Sağlık riski, veri sızıntısı ya da kaybı, uygulamanın kullanılamaması |
| Yüksek | Ana akış bozuk ya da sonuç yanlış, makul bir geçici çözüm yok |
| Orta | Özellik kısmen bozuk ya da kullanıcıyı zorluyor |
| Düşük | Görünüm, metin ya da küçük iyileştirme |

**5. Senaryo tablosu:** her ID için "Geçti", "Kaldı" ya da "Test edilemedi" ve kısa not.

**6. Öneriler:** etkisi en yüksek 5 iyileştirme, uygulama zorluğuyla birlikte.
