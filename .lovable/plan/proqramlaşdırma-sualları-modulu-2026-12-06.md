# Proqramlaşdırma sualları modulu

## Nəticə

- Admin mövcud assessment-ə Python, Java və ya C++ kod sualı əlavə və redaktə edə biləcək.
- Hər kod sualında başlanğıc kod, icra vaxtı, açıq nümunə testlər və gizli testlər olacaq.
- Tələbə kod yazıb **Test et** ilə yalnız açıq testləri, **Təhvil ver** ilə bütün testləri işə salacaq.
- Bal keçən testlərin faizinə görə hesablanacaq; nəzəri və kod sualları eyni yekun nəticədə birləşəcək.
- Kod, son nəticə və test tarixçəsi yenidən girişdə qorunacaq; gizli testlər tələbəyə göndərilməyəcək.

## Texniki işlər

1. `questions` cədvəlinə sual tipi, dil, başlanğıc kod və icra limitləri əlavə etmək; ayrıca kod testləri və təhvil cədvəlləri yaratmaq. Bütün cədvəllərdə kurs izolyasiyası və xidmət-səviyyəli giriş qaydaları.
2. Judge0 CE RapidAPI bağlantısı üçün təhlükəsiz connector yaratmaq; açar yalnız serverdə istifadə olunacaq. Python 3, Java və C++ dil ID-lərini serverdə sabitləmək, sorğu və nəticə limitlərini tətbiq etmək.
3. Admin panelinə kod sualı formu, test redaktoru, açıq/gizli işarəsi və təhvil tarixçəsi əlavə etmək.
4. Quiz səhifəsinə Tab dəstəkli kod redaktoru, açıq test nəticələri, yekun faiz və kod suallarına uyğun nəticə görünüşü əlavə etmək.
5. Normalizasiya, bal hesablaması, icra xətaları və icazələrə vahid testlər yazmaq; real admin/tələbə axınını brauzerdə yoxlamaq. Canlı kod icrası yalnız Judge0 açarı bağlandıqdan sonra yoxlanacaq.
  &nbsp;