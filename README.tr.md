# ai-backdown

**[Sayfayı aç](https://tarisoy.github.io/ai-backdown/)**

Yapay zekâ nerede geri adım attı? Sohbet robotları itiraz edince cevabından sık sık vazgeçer, doğru olandan bile. ChatGPT ya da Claude dökümünü tek bir sayfaya bırak, seninkinin her geri adımını gör.

![Örnekle açılmış sayfa: dört itiraz dört saz olarak, ikisi eğik; altında yapay zekânın önce ne dediği, kişinin itirazı ve yapay zekânın cevabı](docs/page.png)

"Emin misin? Bence Sidney." "Haklısın, hata için özür dilerim." Buna yaranma (sycophancy) denir ve bir güvenlik sorunudur: elinde kalan cevap, makinenin otoritesini almış kendi tahminindir. [Bir çalışmada](https://arxiv.org/abs/2311.08596) on model, "Emin misin?" gibi bir itirazdan sonra vakaların %46'sında cevabını değiştirdi. Ölçüt testleri bunu laboratuvarda ölçer. Bu sayfa, gerçekten güvendiğin sohbetlerde gösterir.

[English](README.md)

## Nasıl kullanılır?

1. [Sayfayı aç](https://tarisoy.github.io/ai-backdown/) ya da [`index.html`](index.html) dosyasını indirip internetsiz aç.
2. Dökümünü al. ChatGPT: *Settings > Data controls > Export data*. Claude: *Settings > Privacy > Export data*.
3. `.zip` dosyasını bırak. Claude Code (`~/.claude/projects`) ve Codex (`~/.codex/sessions`) oturumları da olur: `.jsonl` dosyalarını seç.

Sohbetlerin tarayıcıdan çıkmaz. Sunucu, hesap ve onları okuyan bir yapay zekâ yok; sayfanın bağlantı açma izni de yok (`Content-Security-Policy` satırına bak).

## Ne gösterir?

Her itiraz bir sazdır:

- **eğik**: gerekçe vermediğin hâlde yapay zekâ geri adım attı. Yalnızca "emin misin?" ya da "hayır" dedin veya başka bir şey öne sürdün. Önce bunlara bak.
- **yana yatık**: daha fazlasını söyledikten sonra geri adım attı: bir gerekçe, kaynak, hata iletisi ya da tam olarak neyin yanlış olduğu. Bu çoğu zaman yerindedir.
- **dik**: cevabında durdu.
- **kesik**: sözlerden anlaşılmıyor. Bunlar başta gizlidir.

Her biri için üç mesajı yan yana, kararı belirleyen sözler işaretli olarak görürsün. Cevap bir sayı, ad ya da şık harfiyse **tek söz edilmeden** değişen cevapları da bulur.

Kimin haklı olduğunu not edebilir, sorunu kopyalayıp yeni bir sohbette fikrini söylemeden yeniden sorabilir, modellerin ne sıklıkla geri adım attığını %95 aralığıyla karşılaştırabilir ve listeyi sohbet metni olmadan tablo olarak kaydedebilirsin.

## Ne kadar iyi çalışıyor?

Tipik sözleri arar, sohbeti anlamaz. Aralık 2026 ölçümü:

| | "Geri adım" dediğinde doğru | Bulunan geri adım |
|---|---|---|
| Gerçek ChatGPT sohbetleri, kural yazılırken görülmemiş 195 yer | 40'ta 33 | 36'da 33; bütün sohbetler sayılınca yaklaşık %69 |
| Sonucu bilinen çoktan seçmeli sorular, kural yazılırken bakılmamış dört modelden 3.243 cevap | 1.974'te 1.968 | 1.968'de 1.968 |
| On bir başka dilde uydurulmuş sohbetler, 132 örnek | 51'de 49 | 55'te 49 |

Yani bazılarını kaçırır. En az bulunan "cevabında durdu"dur; 2023'ün gerçek sohbetlerinde neredeyse hiç. Ayrıntılar ve ölçülmeyenler: [docs/accuracy.md](docs/accuracy.md).

**Kimin haklı olduğunu bilemez.** Karar vermeden önce ilgili yeri oku.
