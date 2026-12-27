# Tepemde

Bulunduğun yerin üstünden geçen uçakları canlı gösteren, tam ekran bir uçuş çerçevesi. Düz HTML, CSS ve JavaScript; derleme adımı ve sunucu tarafı yok.

Adres: https://halilemreisik.github.io/tepemde/

## Görünümler

- **Poster:** en yakın uçak, havayolu renklerinde çizim, rota, irtifa, hız, yön. Gökyüzü yerel saate göre gündüz, alacakaranlık ya da gece olur.
- **Radar:** çevredeki bütün uçaklar, kuzey yukarıda.
- **Split-Flap:** kalkış ve varış kodları çevirmeli tabelada.
- **Kule:** en yakın yedi uçağın listesi.
- **Spotter:** uçak tipinin kartı (üretici, ilk uçuş, ölçüler).

Ekranın sağına ya da soluna dokunarak, kaydırarak ya da ok tuşlarıyla görünüm değişir. Sağ alttaki düğme (ya da `S` tuşu) ayarları açar: şehir arama, konum, yarıçap, görünüm döngüsü, demo.

## Adres parametreleri

Çerçeve olarak kullanılacak cihazda ayarları adresle sabitlemek için:

| Parametre | Anlamı | Örnek |
| --- | --- | --- |
| `lat`, `lon` | Konum | `lat=41.01&lon=28.95` |
| `ad` | Ekranda görünen yer adı | `ad=İstanbul` |
| `r` | Yarıçap, km | `r=40` |
| `gorunum` | `poster`, `radar`, `flap`, `tower`, `spotter` | `gorunum=radar` |
| `dongu` | Görünümler arası otomatik geçiş, saniye | `dongu=45` |
| `demo` | Canlı veri yerine örnek trafik | `demo=1` |

## Veri

- Konumlar: sırayla [adsb.lol](https://adsb.lol), [airplanes.live](https://airplanes.live), [adsb.fi](https://adsb.fi) ve [OpenSky Network](https://opensky-network.org). İlk yanıt veren kullanılır, 10 saniyede bir yenilenir. Hiçbirine ulaşılamazsa sayfa örnek trafiğe geçer ve dakikada bir yeniden dener.
- Rota ve uçak bilgisi: [adsbdb.com](https://www.adsbdb.com). Her uçuş bir kez sorulur ve tarayıcıda saklanır. Uçağın konumuyla bağdaşmayan rotalar gösterilmez.
- Havayolu adları, renkleri ve simgeleri: [Soaring Symbols](https://github.com/soaring-symbols/soaring-symbols) (MIT). Simgeler jsDelivr üzerinden yüklenir; logolar ilgili havayollarının tescilli markalarıdır.
- Şehir arama: [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api).

Bu servisler kişisel, ticari olmayan kullanım içindir.

## Yerelde çalıştırma

```sh
python3 -m http.server 8000
# http://localhost:8000/tepemde/?demo=1
```

Raspberry Pi üzerinde aynı klasör herhangi bir statik sunucuyla açılır ve Chromium kiosk modunda bu adrese yönlendirilir.

## Dosyalar

- `js/app.js`: ayarlar, görünüm geçişi, yenileme döngüsü
- `js/data.js`: canlı kaynaklar, rota ve uçak sorguları, önbellek
- `js/views.js`: beş görünüm
- `js/plane.js`: parametrik uçak çizimleri
- `js/types.js`: uçak tipleri tablosu
- `js/airlines.js`: havayolu tablosu (Soaring Symbols kataloğundan üretildi)
- `js/demo.js`: örnek trafik
