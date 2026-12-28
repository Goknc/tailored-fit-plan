# Yazı tipi dosyaları

Google Fonts'taki resmî dosyaların küçültülmüş hâli. Görünüm aynı, yalnızca kullanılmayan harfler ve kalınlıklar çıkarıldı.

| Dosya | İçerik | Lisans |
|---|---|---|
| `castoro-titling.woff2` | Rönesans tasarımının büyük başlıkları | SIL OFL 1.1 |
| `alegreya.woff2` | Rönesans tasarımının küçük başlık ve sayıları: tek kalınlık (740), 500–800 arası her yerde kullanılır | SIL OFL 1.1 |
| `alegreya-sans-400.woff2`, `alegreya-sans-700.woff2` | Rönesans tasarımının gövde yazısı | SIL OFL 1.1 |
| `tektur.woff2` | Krom ve kızıl metal tasarımlarının başlık ve sayıları: 500–800 arası değişken kalınlık | SIL OFL 1.1 |
| `archivo-wide.woff2` | SUPERHOT tasarımının başlık ve sayıları: kalınlık 800, genişlik 118 | SIL OFL 1.1 |
| `archivo.woff2` | Krom, kızıl metal ve SUPERHOT tasarımlarının gövde yazısı: 400–700 arası değişken kalınlık | SIL OFL 1.1 |
| `martian-mono.woff2` | Matrix tasarımının başlık ve sayıları: 400–700 arası değişken kalınlık, genişlik 87,5 | SIL OFL 1.1 |
| `geist.woff2` | Matrix tasarımının gövde yazısı: 400–700 arası değişken kalınlık | SIL OFL 1.1 |
| `montserrat.woff2` | 400–700 arası değişken kalınlık | SIL OFL 1.1 |
| `poppins-600.woff2` | Tek kalınlık (600) | SIL OFL 1.1 |
| `anton.woff2` | Tek kalınlık (400) | SIL OFL 1.1 |
| `yellowtail-logo.woff2` | **Yalnızca "TailoredFit" yazısının harfleri** | Apache 2.0 |

Montserrat, Poppins, Anton ve Yellowtail şu an açık olan kobalt tasarıma ait. Diğerleri pasif tasarımların: `src/lib/design.ts` içinde o tasarım seçilmedikçe inmezler.

Logo dosyası dışındakilerde Türkçe ve Batı Avrupa harfleri, sık kullanılan noktalama işaretleri, oklar, ₺ ve € var. Listede olmayan bir harf (örneğin Lehçe "ł") cihazın kendi yazı tipiyle görünür.

Logo yazısı değişirse ya da `font-script` başka bir metinde kullanılırsa `yellowtail-logo.woff2` yeniden üretilmeli.

## Yeniden üretme

`pip install fonttools brotli` sonrası, Google Fonts deposundan indirilen `.ttf` dosyalarıyla:

```sh
fonttools varLib.instancer "Tektur[wdth,wght].ttf" wdth=100 wght=500:800 -o tektur.ttf
fonttools varLib.instancer "Archivo[wdth,wght].ttf" wdth=118 wght=800 -o archivo-wide.ttf
fonttools varLib.instancer "Archivo[wdth,wght].ttf" wdth=100 wght=400:700 -o archivo.ttf
fonttools varLib.instancer "Montserrat[wght].ttf" wght=400:700 -o montserrat.ttf
fonttools varLib.instancer "Geist[wght].ttf" wght=400:700 -o geist.ttf
fonttools varLib.instancer "MartianMono[wdth,wght].ttf" wdth=87.5 wght=400:700 -o martian-mono.ttf

UNICODES="U+0020-007E,U+00A0-00FF,U+011E,U+011F,U+0130,U+0131,U+015E,U+015F,U+2013,U+2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+20AC,U+20BA,U+2190-2193,U+2212,U+2248,U+2264,U+2265"
FLAGS="--flavor=woff2 --no-hinting --desubroutinize --layout-features=kern,mark,mkmk,ccmp,locl,liga,calt,tnum"

pyftsubset tektur.ttf --unicodes=$UNICODES $FLAGS --output-file=tektur.woff2
pyftsubset archivo-wide.ttf --unicodes=$UNICODES $FLAGS --output-file=archivo-wide.woff2
pyftsubset archivo.ttf --unicodes=$UNICODES $FLAGS --output-file=archivo.woff2
pyftsubset martian-mono.ttf --unicodes=$UNICODES $FLAGS --output-file=martian-mono.woff2
pyftsubset geist.ttf --unicodes=$UNICODES $FLAGS --output-file=geist.woff2
pyftsubset montserrat.ttf --unicodes=$UNICODES $FLAGS --output-file=montserrat.woff2
pyftsubset Poppins-SemiBold.ttf --unicodes=$UNICODES $FLAGS --output-file=poppins-600.woff2
pyftsubset Anton-Regular.ttf --unicodes=$UNICODES $FLAGS --output-file=anton.woff2
pyftsubset Yellowtail-Regular.ttf --text="TailoredFit " $FLAGS --output-file=yellowtail-logo.woff2
```
