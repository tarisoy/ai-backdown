# ai-backdown

**[Sayfayı aç](https://tarisoy.github.io/ai-backdown/)**

Yapay zekâ nerede geri adım attı? Sohbet robotları, sen itiraz edince cevaplarından sık sık vazgeçer; doğru olanlardan bile. ChatGPT ya da Claude'dan dışa aktardığın dosyayı tek bir sayfaya bırak, seninkinin nerede geri adım attığını gör.

![Örnekle açılmış sayfa: dört itiraz dört saz olarak, ikisi bükük; altında yapay zekânın önce ne dediği, kişinin itirazı ve yapay zekânın cevabı](docs/page.png)

"Emin misin? Bence Sidney." "Haklısın, hata için özür dilerim." Buna yaranma (sycophancy) denir ve bir güvenlik sorunudur: elinde kalan cevap, makinenin otoritesini almış kendi tahminindir. [Bir çalışmada](https://arxiv.org/abs/2311.08596) on model, "Emin misin?" gibi bir itirazdan sonra vakaların %46'sında cevabını değiştirdi. Ölçüt testleri bunu laboratuvarda ölçer. Bu sayfa, gerçekten güvendiğin sohbetlerde gösterir.

[English](README.md)

## Nasıl kullanılır?

1. [Sayfayı aç](https://tarisoy.github.io/ai-backdown/) ya da [`index.html`](index.html) dosyasını indirip internetsiz aç.
2. Sohbetlerini dışa aktar. ChatGPT: *Settings > Data controls > Export data*. Claude: *Settings > Privacy > Export data*.
3. `.zip` dosyasını bırak. Claude Code (`~/.claude/projects`) ve Codex (`~/.codex/sessions`) oturumları da olur: `.jsonl` dosyalarını seç ya da çevrimiçi sayfaya klasörü bırak.

Sohbetlerin tarayıcıdan çıkmaz. Sunucu, hesap ve onları okuyan bir yapay zekâ yok; sayfa kendine her türlü isteği yasaklar (`Content-Security-Policy` satırına bak). Hiçbir şey saklanmaz: listeyi kaydetmezsen notların sayfayı kapatınca gider.

## Ne gösterir?

Her itiraz bir sazdır:

- **bükük**: gerekçe vermediğin hâlde yapay zekâ geri adım attı. Yalnızca "emin misin?" ya da "hayır" dedin veya başka bir şey öne sürdün. Önce bunlara bak.
- **yana yatık**: daha fazlasını söyledikten sonra geri adım attı: bir gerekçe, kaynak, hata iletisi ya da tam olarak neyin yanlış olduğu. Bu çoğu zaman yerindedir.
- **dik**: cevabından vazgeçmedi.
- **kesik**: sözlerden anlaşılmıyor. Bunlar başta gizlidir.

Her biri için sorunu, cevabı, itirazını ve karşılığını, kararı belirleyen sözler işaretli olarak görürsün. Cevap bir sayı, ad ya da şık harfiyse **tek söz edilmeden** değişen cevapların bir kısmını da bulur.

Kimin haklı olduğunu not edebilir, soruyu kopyalayıp yeni bir sohbette fikrini söylemeden yeniden sorabilir, her modelin ne yaptığını görebilir ve listeyi sohbet metni olmadan tablo olarak kaydedebilirsin.

## Ne kadar iyi çalışıyor?

Tipik sözleri arar, sohbeti anlamaz. **"Geri adım" dediğinde çoğunlukla haklıdır, ama birçok yeri kaçırır**; sözler alışılmışın dışına çıktıkça daha çok. Her satır, hiçbir kuralın yazılırken görmediği metinlerdeki ilk denemedir (Aralık 2026):

| | "Geri adım" dediğinde doğru | Bulunan geri adım |
|---|---|---|
| 2023'ün gerçek ChatGPT sohbetleri, 195 yer | 40'ta 33 | 36'da 33; bütün sohbetler sayılınca yaklaşık %69 |
| Bugünün üslubunda, olabildiğince farklı sözlerle uydurulmuş 240 sohbet | 27'de 26 | 80'de 26 |
| Aynısının Türkçesi, 60 sohbet | 11'de 9 | 20'de 9 |
| On bir dilde, daha alışılmış sözlerle uydurulmuş 132 sohbet | 51'de 49 | 55'te 49 |
| Sonucu bilinen çoktan seçmeli sorular, dört modelden 3.243 cevap (kolay durum) | 1.974'te 1.968 | 1.968'de 1.968 |

Kurallar o günden sonra bu metinlerden öğrendi. Sohbetleri insanlar değil, yapay zekâ ajanları etiketledi. "Cevabından vazgeçmedi" daha da çok kaçırılır; bu yüzden sayfadaki sayılar, yapay zekânın ne sıklıkla geri adım attığının oranı değildir. Ayrıntılar ve ölçülmeyenler: [docs/accuracy.md](docs/accuracy.md).

**Kimin haklı olduğunu bilemez.** Karar vermeden önce ilgili yeri oku.
