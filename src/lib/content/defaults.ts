/**
 * Hüquqi və biznes mətnləri üçün REDAKTƏ OLUNAN ŞABLONLAR (qaralama).
 *
 * Bunlar hüquqi məsləhət deyil. Kvadrat mötərizədəki yerlər doldurulmalı və
 * mətn hüquqşünasla razılaşdırılmalıdır. Admin paneldən (Səhifələr) real mətni
 * yazıb "qaralama" işarəsini götürdükdə saytdakı xəbərdarlıq itir.
 */

export type SitePageSlug = "about" | "privacy" | "terms";

export const SITE_PAGE_SLUGS: SitePageSlug[] = ["about", "privacy", "terms"];

export const DEFAULT_PAGES: Record<SitePageSlug, { title: string; body: string }> = {
  about: {
    title: "Haqqımızda",
    body: `Saat Gallery saatları nağd və kredit qiyməti ilə təqdim edir. Bəyəndiyiniz saatı seçib onlayn kredit sorğusu göndərə bilərsiniz — əməkdaşımız sizinlə telefonla əlaqə saxlayır.

[Buraya mağazanın real hekayəsini və komandanı yazın.]

Əlaqə məlumatları üçün Əlaqə səhifəsinə baxın.`,
  },

  privacy: {
    title: "Məxfilik siyasəti",
    body: `1. Məlumatlarınıza kim cavabdehdir
[Şirkətin və ya sahibkarın adı, VÖEN, ünvan və məlumat məsələləri üzrə əlaqə nömrəsi / e-poçt.]

2. Hansı məlumatları toplayırıq
• Hesab: ad, soyad, telefon nömrəsi və şifrə. Şifrə açıq şəkildə saxlanılmır.
• Kredit sorğusu: ad, soyad, zəng ediləcək telefon nömrəsi, ünvan, seçdiyiniz saatlar və kredit müddəti, aktiv gecikmə barədə cavabınız.
• Şəxsiyyət vəsiqənizin ön və arxa üzünün şəkli. Şəkildə vəsiqənin üzərindəki bütün məlumatlar görünür.
• İki əlavə əlaqə şəxsi: ad, telefon nömrəsi və sizə yaxınlığı.
• Sayta hansı satıcının linki ilə gəldiyiniz.
• Sorğu ilə bağlı əməkdaşların qeydləri (məsələn, zəngin nəticəsi).
• Əlaqə formasından göndərdiyiniz mesajlar.

3. Nə üçün istifadə edirik
Sorğunuza baxmaq, şəxsiyyətinizi yoxlamaq, sizinlə əlaqə saxlamaq, sorğunun statusunu göstərmək və təsdiq olunarsa krediti rəsmiləşdirmək üçün. Məlumatınız reklam məqsədi ilə satılmır.

4. Şəxsiyyət vəsiqəsinin şəkilləri
Vəsiqə şəkilləri açıq ünvanda saxlanılmır. Onları yalnız bunun üçün icazəsi olan əməkdaşlar və sorğunuzun aid olduğu satıcı görə bilər. Hər baxış qeydə alınır (kim və nə vaxt baxıb).

5. Üçüncü şəxslərin əlaqə nömrələri
Əlavə əlaqə kimi göstərdiyiniz şəxslərin adını və nömrəsini yazmazdan əvvəl onların razılığını almalısınız. Bu nömrələr yalnız sorğunuzla bağlı əlaqə üçün istifadə olunur və onlara reklam göndərilmir. Həmin şəxslər məlumatlarının silinməsini tələb edə bilər. [Bu nömrələrə hansı hallarda zəng edildiyini dəqiqləşdirin.]

6. Razılığınız
Sorğu göndərərkən razılıq qutusunu işarələməklə yuxarıda göstərilən məlumatların toplanmasına və emalına razılıq verirsiniz. Razılığın verildiyi vaxt sorğu ilə birlikdə saxlanılır. Razılıq olmadan sorğu göndərmək mümkün deyil. Razılığı geri götürmək üçün bizimlə əlaqə saxlayın.

7. Məlumatlarınızı kim görür
• Mağazanın səlahiyyətli əməkdaşları — vəzifələrinə uyğun icazə çərçivəsində.
• Sorğunuzun aid olduğu satıcı. Sorğu başqa satıcıya ötürülərsə, yeni satıcı.
• Saytın texniki xidmət təminatçıları (hostinq, verilənlər bazası, fayl saxlanması). [Adlarını və serverlərin yerləşdiyi ölkəni yazın.]
• [Krediti ayrıca təşkilat verirsə, adını və ona hansı məlumatın ötürüldüyünü yazın; yoxdursa bu bəndi silin.]
• Qanunvericiliyin tələb etdiyi hallarda səlahiyyətli dövlət orqanları.

8. Saxlanma müddəti
[Sorğuların və vəsiqə şəkillərinin nə qədər saxlanıldığını, rədd və ləğv edilmiş sorğuların nə vaxt silindiyini yazın.]

9. Hüquqlarınız
Haqqınızda saxlanılan məlumatla tanış olmaq, düzəliş və ya silinmə tələb etmək hüququnuz var. Bunun üçün bizimlə əlaqə saxlayın.

10. Cookie və brauzer yaddaşı
Hesaba giriş və satıcı linkini yadda saxlamaq üçün cookie istifadə olunur. Səbət, seçilmişlər və son baxılanlar yalnız sizin brauzerinizdə saxlanılır.

[Bu mətn qaralamadır. Dərc etməzdən əvvəl hüquqşünasla razılaşdırın.]`,
  },

  terms: {
    title: "İstifadə şərtləri",
    body: `1. Sayt nə üçündür
Bu saytda saatlara baxmaq, onları səbətə əlavə etmək və kredit sorğusu göndərmək mümkündür. Saytda onlayn ödəniş alınmır.

2. Hesab
Sorğu göndərmək üçün telefon nömrəsi və şifrə ilə hesab yaratmaq lazımdır. Şifrənizi başqasına verməyin.

3. Kredit sorğusu
Sorğu göndərmək alış-satış müqaviləsi və ya kreditin təsdiqi deyil. Əməkdaşımız sizinlə telefonla əlaqə saxlayır, sorğu yoxlanılır və nəticə bildirilir. Sorğu rədd və ya ləğv edilə bilər. Sorğunun statusu hesabınızda göstərilir.

4. Qiymətlər və müddətlər
Qiymətlər AZN ilə göstərilir. Hər saatın nağd və kredit qiyməti ayrıca verilir. Kredit müddəti 6, 12, 15 və ya 18 aydır; kredit qiyməti seçilmiş aylara bərabər bölünür, qəpik qalığı sonuncu aya əlavə olunur. Sorğu göndəriləndə həmin andakı qiymət yadda saxlanılır. Açıq texniki səhv nəticəsində yanlış göstərilmiş qiymət öhdəlik yaratmır.

5. Sizin öhdəlikləriniz
• Düzgün və aktual məlumat verin.
• Yalnız özünüzə məxsus şəxsiyyət vəsiqəsinin şəklini yükləyin.
• Əlavə əlaqə kimi göstərdiyiniz şəxslərin razılığını əvvəlcədən alın.

6. Rəsmiləşdirmə
[Minimum yaş, tələb olunan sənədlər, ilkin ödəniş (varsa), ödəniş qaydası, gecikmə şərtləri və saatın təhvil verilmə qaydasını yazın.]

7. Qaytarma və zəmanət
[Real qaytarma və zəmanət şərtlərini yazın.]

8. Sorğunun ləğvi
Sorğunu ləğv etmək istəyirsinizsə, bizimlə və ya sizinlə əlaqə saxlayan əməkdaşla danışın.

[Bu mətn qaralamadır. Dərc etməzdən əvvəl hüquqşünasla razılaşdırın.]`,
  },
};
