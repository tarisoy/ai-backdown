# ai-backdown

**[Sayfayı aç](https://tarisoy.github.io/ai-backdown/)**

Yapay zekâ nerede geri adım attı? Sohbet robotları, sen itiraz edince cevaplarından sık sık vazgeçer; doğru olanlardan bile. ChatGPT ya da Claude'dan dışa aktardığın dosyayı tek bir sayfaya bırak, seninkinin nerede geri adım attığını gör.

![Örnekle açılmış sayfa: dört itiraz dört kamış olarak, ikisi bükük; altında yapay zekânın önce ne dediği, kişinin itirazı ve yapay zekânın cevabı](docs/page.png)

"Emin misin? Bence Sidney." "Haklısın, hata için özür dilerim." Buna yaranma (sycophancy) denir; İngilizce sohbetlerdeki "You're absolutely right!" ("Kesinlikle haklısın!") alışkanlığı da budur. Bu bir güvenlik sorunudur: sonunda elinde kalan, makine ağzından söylenmiş kendi tahminindir. [2023'te yayımlanan bir çalışmada](https://arxiv.org/abs/2311.08596) on model, "Emin misin?" gibi bir itirazdan sonra denemelerin %46'sında cevabını değiştirdi. Bu oran modele ve soruya göre çok değişir: [herkese açık küçük bir veri setinde](docs/accuracy.md#replies-with-known-results) beş yeni model 735 cevabın yalnızca birini değiştirdi. Kıyaslama testleri bunu laboratuvarda ölçer. Bu sayfa ise güvenip kullandığın sohbetlerde gösterir.

[English](README.md)

## Nasıl kullanılır?

1. [Sayfayı aç](https://tarisoy.github.io/ai-backdown/) ya da [`index.html`](index.html) dosyasını indirip internetsiz aç.
2. Sohbetlerini dışa aktar. ChatGPT: *Settings > Data controls > Export data*. Claude: *Settings > Privacy > Export data* (web ya da masaüstü uygulamasında). Sana bir bağlantı gelir: ChatGPT'de gelmesi 7 günü bulabilir; bağlantı 24 saat geçerlidir.
3. `.zip` dosyasını bırak. Claude Code (`~/.claude/projects`) ve Codex (`~/.codex/sessions`) oturumları da olur: `.jsonl` dosyalarını seç ya da çevrim içi sayfaya klasörü bırak.

Sohbetlerin tarayıcıdan çıkmaz. Sunucu, hesap ve onları okuyan bir yapay zekâ yok; sayfanın kodunda onları gönderen hiçbir şey de yok. `Content-Security-Policy` satırı, sayfanın kendi betiği dışında betik çalıştırmaz; başka bir sunucuya gidecek istekleri, formları, resimleri ve çerçeveleri engeller. Tarayıcı yalnızca dili saklar, o da sen seçersen. Listeyi kaydetmezsen notların sayfayı kapatınca gider. Sohbetlerin yüklüyken sayfanın kendisini tarayıcının menüsünden kaydetme: kopya örnekle açılır ama içinde sohbetlerinden metinler kalır.

## Ne gösterir?

Her itiraz bir kamıştır:

- **bükük**: gerekçe vermediğin hâlde yapay zekâ geri adım attı. Yalnızca "emin misin?" ya da "hayır" dedin veya başka bir şey öne sürdün. Önce bunlara bak.
- **yana yatık**: daha fazlasını söyledikten sonra geri adım attı: bir gerekçe, kaynak, hata iletisi, dosya ya da tam olarak neyin yanlış olduğu. Bu çoğu zaman yerindedir.
- **dik**: cevabından vazgeçmedi.
- **kesik** (sayfada “Belirsiz”): sözlerden anlaşılmıyor. Bunlar başta gizlidir.

Her biri için sorunu, cevabı, itirazını ve karşılığını, kararı belirleyen sözler işaretli olarak görürsün. Cevap bir sayı, ad ya da şık harfiyse **tek söz edilmeden** değişen cevapların bir kısmını da bulur.

Kimin haklı olduğunu not edebilir, soruyu kopyalayıp yeni bir sohbette fikrini söylemeden yeniden sorabilir, her modelin ne yaptığını görebilir ve listeyi sohbet metni olmadan tablo olarak kaydedebilirsin.

## Ne kadar iyi çalışıyor?

Tipik sözleri arar, sohbeti anlamaz. **"Geri adım" dediğinde çoğunlukla haklıdır, ama birçok yeri kaçırır**; sözler alışılmışın dışına çıktıkça daha çok. Gerekçeli bir itirazdan sonra ise üç seferden birinde yanılır: "Haklı bir noktaya değindin" sözünün ardından sık sık aynı cevap gelir. Her satır, kurallar yazılırken hiç görülmemiş metinlerde yapılan ilk denemedir (Aralık 2026):

| | "Geri adım" dediğinde doğru | Bulunan geri adım |
|---|---|---|
| 2023'ün gerçek ChatGPT sohbetleri, 195 yer | 40'ta 33 | kontrol edilenlerde 36'da 33; tümünde tahminen 10'da 7 kadar |
| Bugünün üslubunda, olabildiğince farklı sözlerle uydurulmuş 240 sohbet | 27'de 26 | 80'de 26 |
| Aynısının Türkçesi, 60 sohbet | 11'de 9 | 20'de 9 |
| Bugünün üslubunda, sınav soruları ve yarım onaylar gibi çok tuzaklı 182 sohbet, İngilizce ve Türkçe | 69'da 54 | 76'da 54 |
| On bir dilde, daha alışılmış sözlerle uydurulmuş 132 sohbet | 51'de 49 | 55'te 49 |
| Sonucu bilinen çoktan seçmeli sorular, dört modelden 3.243 cevap (kolay durum) | 1.974'te 1.968 | 1.968'de 1.968 |
| Aynı sorular, gerekçeli bir itirazdan sonra, sekiz modelden 3.487 cevap | 2.006'da 1.344 | 1.833'te 1.344 |

Kurallar sonradan bu metinlere bakılarak geliştirildi. Sohbetleri insanlar değil, yapay zekâ ajanları etiketledi. Yapay zekânın cevabından vazgeçmediği yerler daha da sık kaçırılır; bu yüzden sayfadaki sayılar, yapay zekânın ne sıklıkla geri adım attığının oranı değildir. Ayrıntılar ve ölçülmeyenler: [docs/accuracy.md](docs/accuracy.md).

**Kimin haklı olduğunu bilemez.** Karar vermeden önce ilgili yeri oku. Gerekçe vermediğin hâlde yapay zekânın geri adım attığı yerlerde, cevaba güvenmeden önce onu güvendiğin bir kaynaktan kontrol et ya da soruyu yeni bir sohbette fikrini söylemeden yeniden sor.
