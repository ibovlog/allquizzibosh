# Excel/CSV sual idxalı və qorunan taymer

## 1. Excel / CSV şablonu ilə sual yükləmə
- Admin panelinin “Suallar” bölməsinə ayrıca Excel/CSV yükləmə kartı əlavə olunacaq.
- “Nümunə şablonu endir” düyməsi `.xlsx` faylı yaradacaq. Sütunlar: `Sual nömrəsi`, `Sual mətni`, `Variant A`, `Variant B`, `Variant C`, `Variant D`, `Variant E`, `Düzgün cavab`.
- `.xlsx` və `.csv` faylları brauzerdə oxunacaq; AI istifadə olunmayacaq.
- Yükləmədən əvvəl sətirlərin önbaxışı və dəqiq xəta mesajları göstəriləcək: boş sual, az variant, yanlış düzgün cavab, təkrarlanan sual nömrəsi.
- Admin “Köhnə sualları əvəz et” və ya “Mövcud sualların ardına əlavə et” rejimini seçəcək. Bütün suallar yalnız seçilmiş kursun assessment-ə server tərəfindən yazılacaq.

## 2. Taymerin dondurulması / qorunması
- İştirakçı və giriş açarı üçün ilk başlama vaxtı bazada saxlanılacaq.
- Taymer hər girişdə serverdəki ilk başlama vaxtından davam edəcək; çıxıb yenidən daxil olmaq və ya səhifəni yeniləmək vaxtı sıfırlamayacaq.
- Yeni cəhd başlayanda taymer yenidən başlayacaq; admin cihazı/nömrəni sıfırlayanda taymer də təmizlənəcək.
- Server qalan vaxtı qaytaracaq, ekrandakı geri sayım serverlə sinxronlaşacaq və vaxt bitəndə cavablar avtomatik göndəriləcək.
- Nəticədəki başlama vaxtı clientdən yox, bazadakı qorunan vaxtdan götürüləcək.

## Yoxlama
- Şablon oxuma qaydaları və taymer hesablaması üçün kiçik testlər əlavə olunacaq.
- Typecheck, mövcud testlər və admin/tələbə axınlarının brauzer yoxlaması aparılacaq.
