# FATCA / CRS 2.0 & CARF öz beyan kontrolü (v6.0)

![FATCA / CRS — Offline Pre-Check Ledger (Swiss Modernist)](docs/swiss-hero.png)

Bir müşterinin öz beyanını girersiniz. Araç üç şeyden birini söyler: **Makul**, **Makul değil** veya **Manuel inceleme**. Makul değilse hangi belgeyi isteyeceğinizi listeler.

Bu bir ön kontroldür. Hukuki görüş değildir. Veri tarayıcıdan dışarı gitmez.

Canlı sürüm: <https://deswear.github.io/fatca-crs-kontrol/>

Kuralların kaynak paragrafı `docs/kapsam.md` dosyasındadır.

## Açmak

Ek program gerekmez. `FATCA-CRS-Kontrol.html` dosyasını çift tıklayın. `lib` klasörü dosyanın yanında durmalıdır.

Yerleşik ülke listesini dosyadan okutmak isterseniz, bu klasörde sırayla şunu çalıştırın:

```text
python -m http.server 4123
```

`python` bulunamazsa şu komutu deneyin:

```text
py -m http.server 4123
```

Sonra tarayıcıda şu adresi açın:

```text
http://127.0.0.1:4123/
```

## Ekran

Üstte üç sekme vardır:

- **Tekil Ön Kontrol:** tek müşterinin formu ve sonucu.
- **Toplu CSV & XML Stüdyosu:** toplu kontrol ve XML taslakları.
- **Kural Kataloğu:** motordaki kurallar, istenecek belgeler ve mevzuat dayanakları; aranabilir.

Sağ üstteki **English** düğmesi ekranı İngilizce yapar. Adrese `?lang=en` eklemek de aynı işi görür. **Tema** düğmesi açık ve koyu görünüm arasında geçer.

## Tek müşteri

1. Ad, doğum tarihi, beyan tarihi ve imzayı girin.
2. Vergi mukimliğini yazın; en fazla üç ülke. TIN varsa TIN'i, yoksa A, B veya C nedenini seçin. B ise nedenini yazın.
3. İkamet adresinin ülkesini ve telefonu girin.
4. ABD bağlantısı varsa ilgili kutuyu işaretleyin.
5. İsterseniz yıl sonu bakiyesini, açılış tarihini ve dosyadaki önceki öz beyanı girin. Bu üçü boş kalabilir.
6. Hesap e-para, CBDC veya kripto varlıksa, ya da müşteri Pasif NFE veya finansal kurumsa 5. bölümü doldurun: kategori, GIIN, kontrol eden kişiler, ortak hesap.
7. **Kontrol et** düğmesine basın.

**Hızlı Kalibrasyon** düğmeleri (Temiz TR, ABD + 90g Cure, CARF / Pasif NFE, FFI GIIN + Ortak) ve **Örnek doldur** sentetik kayıt koyar. Üzerlerinde gerçek müşteri yoktur.

Sonuç ekranı bulguları önem sırasıyla listeler. Ayrıca şunları gösterir:

- **Yönlendirme matrisi:** hesabın FATCA, CRS ve CARF bakımından raporlanıp raporlanmayacağı ve sıradaki adım.
- **90 gün cure sayacı:** ABD göstergesi varsa belge için kalan süre.

## Vaka devri ve ikinci göz

- **Baz Al (Diff):** o anki formu baz kabul eder. Sonraki değişikliklerde neyin farklı olduğunu gösterir; TIN maskelenir.
- **Vaka JSON İndir (SHA-256):** vakayı mühürlü bir dosya olarak indirir. **Vaka JSON Yükle (İkinci Göz)** dosyayı açar ve mührü doğrular.
- **Deftere Kaydet:** sonucu oturum denetim defterine ekler. Defter yalnızca bellektedir; sekme kapanınca silinir, TIN saklanmaz. **Defteri CSV İndir** ile dışarı alınır.
- **PDF Denetim Tutanağı:** sonucu yazdırılabilir tutanak olarak açar.

## Referans paketleri

5. bölümden kendi dosyalarınızı yükleyebilirsiniz. Dosyalar yalnızca tarayıcı belleğinde okunur.

- **IRS aylık FFI listesi** (`.csv` / `.txt`): GIIN bu listede aranır. Yüklü değilse GIIN yalnızca biçim olarak kontrol edilir.
- **Güncel GİB / OECD ortak ülke listesi** (`.txt` / `.csv` / `.json`): yerleşik 03.12.2026 OECD listesinin yerine geçer.
- **Yıl sonu spot kurlar** (EUR, TRY, GBP → USD): dolar dışındaki bakiyeler eşik kontrolü için çevrilir. Kur girilmezse çeviri size kalır.

## Toplu kontrol ve XML

**Toplu CSV & XML Stüdyosu** sekmesinde CSV dosyasını kutuya sürükleyin ya da seçin. Ayraç noktalı virgül veya virgül olabilir. **Sonuç CSV indir** dosyası Türk Excel içindir: UTF-8 (BOM) ve noktalı virgül.

Örnek dosya `examples/ornek-musteriler.csv` içindedir. Satırların adında **ÖRNEK VERİ** yazar. Gerçek müşteri dosyası koymayın.

Aynı sekme üç XML taslağı üretir ve indirmeden önce ön doğrulama yapar:

- OECD CRS XML v3.0
- OECD CARF XML v2.0
- IRS FATCA XML v2.0

Bunlar taslaktır. Resmi şemaya karşı doğrulama ve gönderim kurumun işidir.

Node.js kuruluysa toplu kontrolü komutla da çalıştırabilirsiniz:

```text
node scripts/toplu-kontrol.js examples/ornek-musteriler.csv examples/ornek-sonuc.csv
```

## Test

Geliştirme makinesinde:

```text
node test/run.js
```

## Sınır

Araç belgeyi görmez, TIN'in o kişiye ait olduğunu soruşturmaz. Tüzel müşteri için ayrı öz beyan gerekir. Yerleşik CRS ortak ülke listesi 03.12.2026 tarihli OECD aktif değişim ilişkilerine (113 aktif ortak: 90 karşılıklı gönderim + 23 tek yönlü katılımcı) dayanır; kurumunuzun güncel GİB bildirim listesini Bölüm 5'ten çevrimdışı yükleyebilirsiniz. XML çıktıları taslaktır. Ayrıntı `docs/kapsam.md` sonundadır.

## Lisans

MIT. Metin `LICENSE` dosyasındadır.
