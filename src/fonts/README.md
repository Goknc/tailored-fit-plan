# Yazı tipi dosyaları

Google Fonts'taki resmî dosyaların küçültülmüş hâli. Görünüm aynı; yalnızca kullanılmayan harfler ve kalınlıklar çıkarıldı.

| Dosya | İçerik | Lisans |
|---|---|---|
| `montserrat.woff2` | 400–700 arası değişken kalınlık | SIL OFL 1.1 |
| `poppins-600.woff2` | Tek kalınlık (600) | SIL OFL 1.1 |
| `anton.woff2` | Tek kalınlık (400) | SIL OFL 1.1 |
| `yellowtail-logo.woff2` | **Yalnızca "TailoredFit" yazısının harfleri** | Apache 2.0 |

İlk üçünde Türkçe ve Batı Avrupa harfleri, sık kullanılan noktalama işaretleri, oklar, ₺ ve € var. Listede olmayan bir harf (örneğin Lehçe "ł") cihazın kendi yazı tipiyle görünür.

Logo yazısı değişirse ya da `font-script` başka bir metinde kullanılırsa `yellowtail-logo.woff2` yeniden üretilmeli.

## Yeniden üretme

`pip install fonttools brotli` sonrası, Google Fonts deposundan indirilen `.ttf` dosyalarıyla:

```sh
fonttools varLib.instancer "Montserrat[wght].ttf" wght=400:700 -o montserrat.ttf

UNICODES="U+0020-007E,U+00A0-00FF,U+011E,U+011F,U+0130,U+0131,U+015E,U+015F,U+2013,U+2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+20AC,U+20BA,U+2190-2193,U+2212,U+2248,U+2264,U+2265"
FLAGS="--flavor=woff2 --no-hinting --desubroutinize --layout-features=kern,mark,mkmk,ccmp,locl,liga,calt,tnum"

pyftsubset montserrat.ttf --unicodes=$UNICODES $FLAGS --output-file=montserrat.woff2
pyftsubset Poppins-SemiBold.ttf --unicodes=$UNICODES $FLAGS --output-file=poppins-600.woff2
pyftsubset Anton-Regular.ttf --unicodes=$UNICODES $FLAGS --output-file=anton.woff2
pyftsubset Yellowtail-Regular.ttf --text="TailoredFit " $FLAGS --output-file=yellowtail-logo.woff2
```
