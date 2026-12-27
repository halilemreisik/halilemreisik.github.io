# Tepemde

Bulunduğun yerin üstünden geçen uçakları canlı gösteren, tam ekran bir uçuş çerçevesi. Düz HTML, CSS ve JavaScript; derleme adımı ve sunucu tarafı yok.

Adres: https://halilemreisik.github.io/tepemde/

Şimdilik örnek trafikle açılır: 22 uçaklık bir demo, internetten veri beklemez. Canlı veri altyapısı kodda hazır durur; ayarlardan "Demo trafik göster" işaretini kaldırmak ya da adrese `demo=0` eklemek canlı kaynakları açar.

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
| `demo` | `1`: örnek trafik (varsayılan). `0`: canlı veri | `demo=0` |
| `pin` | Yer adını konum iğnesiyle, adres gibi gösterir | `pin=1` |
| `cerceve` | Başka bir sayfanın içinde ekran olarak çalışır: kendi düğmelerini gizler, görünümü dış sayfadan alır | `cerceve=1` |

## Veri

- Konumlar: [adsb.lol](https://adsb.lol), [airplanes.live](https://airplanes.live) ve [adsb.fi](https://adsb.fi). Sayfa bunlara önce veri köprüsü üzerinden ulaşır (aşağıda), köprü yanıt vermezse doğrudan dener; son yedek [OpenSky Network](https://opensky-network.org). Veri 10 saniyede bir yenilenir, sekme arka plandayken durur. Hiçbir kaynağa ulaşılamazsa sayfa örnek trafiğe geçer ve dakikada bir yeniden dener.
- Rota ve uçak bilgisi: [adsbdb.com](https://www.adsbdb.com). Her uçuş bir kez sorulur ve tarayıcıda saklanır. Uçağın konumuyla bağdaşmayan rotalar gösterilmez.
- Havayolu adları, renkleri ve simgeleri: [Soaring Symbols](https://github.com/soaring-symbols/soaring-symbols) (MIT). Simgeler jsDelivr üzerinden yüklenir; logolar ilgili havayollarının tescilli markalarıdır.
- Şehir arama: [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api).

Bu servisler kişisel, ticari olmayan kullanım içindir.

## Veri köprüsü

Uçuş servisleri tarayıcıdan gelen doğrudan istekleri kabul etmediği için araya küçük bir sunucu konur: `proxy/` klasöründeki Netlify edge fonksiyonu. Aynı servisleri sunucu tarafında çağırır ve yanıtı sayfaya aktarır.

- Adres: `https://tepemde-kopru.netlify.app/api`
- `GET /api/point?lat=..&lon=..&nm=..`: bir noktanın çevresindeki uçaklar. Yanıt 8 saniye önbellekte tutulur; `x-tepemde-source` başlığı hangi servisin yanıt verdiğini söyler.
- `GET /api/callsign/THY1913`: rota. `GET /api/aircraft/4bb146`: uçak kaydı. İkisi de uzun süre önbellekte tutulur.
- Yalnızca bu sitenin ve yerel adreslerin sayfalarına tarayıcı erişimi verir.

Köprü yalnızca web sürümü için gerekir. Raspberry Pi üzerinde çalışan sürüm servislere kendi bağlanır.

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
- `proxy/`: veri köprüsü (Netlify projesi)
