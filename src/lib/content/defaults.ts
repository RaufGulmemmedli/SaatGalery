/**
 * Hüquqi və biznes mətnləri üçün REDAKTƏ OLUNAN ŞABLONLAR.
 *
 * Bunlar hüquqi məsləhət deyil və real mağaza şərtləri deyil — yer tutucudur.
 * Admin paneldən (Məzmun → Səhifələr) real mətni yazıb "qaralama" işarəsini
 * götürdükdə saytdakı xəbərdarlıq itir və mətn rəsmi şərt kimi göstərilir.
 */

export type SitePageSlug = "about" | "shipping" | "returns" | "privacy" | "terms";

export const SITE_PAGE_SLUGS: SitePageSlug[] = [
  "about",
  "shipping",
  "returns",
  "privacy",
  "terms",
];

export const DEFAULT_PAGES: Record<SitePageSlug, { title: string; body: string }> = {
  about: {
    title: "Haqqımızda",
    body: `Saat Gallery seçilmiş lüks saat kolleksiyaları təqdim edən butikdir.

Kolleksiyamız saatçılıq ənənəsinə, materialların keyfiyyətinə və mexanizmin dəqiqliyinə görə seçilir. Hər model mağazaya daxil olmazdan əvvəl yoxlanılır və rəsmi zəmanət sənədi ilə təhvil verilir.

[Buraya mağazanın real hekayəsini, qurulma tarixini və komandanı yazın.]

Ünvan, iş saatları və əlaqə məlumatları üçün Əlaqə səhifəsinə baxın.`,
  },

  shipping: {
    title: "Çatdırılma",
    body: `Çatdırılma müddəti
• Bakı daxili: 1–2 iş günü
• Regionlar: 2–4 iş günü

Çatdırılma haqqı
Çatdırılma haqqı səbətdə avtomatik hesablanır. Müəyyən məbləğdən yuxarı sifarişlərdə çatdırılma pulsuz ola bilər — cari şərt səbət səhifəsində göstərilir.

Qablaşdırma
Hər saat möhürlü qutuda, zəmanət sənədi ilə birlikdə göndərilir.

Qəbul zamanı
Bağlamanı kuryerin yanında açıb məhsulu yoxlamaq hüququnuz var.

[Real çatdırılma tərəfdaşınızı, tariflərinizi və istisna hallarını buraya yazın.]`,
  },

  returns: {
    title: "Qaytarma və zəmanət",
    body: `Qaytarma
İstifadə olunmamış, qablaşdırması və sənədləri qorunmuş məhsul təhvil aldıqdan sonra [N] gün ərzində qaytarıla bilər.

Qaytarıla bilməyən hallar
• Qoruyucu təbəqəsi götürülmüş və ya istifadə izi olan saatlar
• Fərdi sifarişlə hazırlanmış və ya həkk olunmuş məhsullar

Zəmanət
Zəmanət müddəti modeldən asılıdır və məhsul səhifəsində göstərilir. Zəmanət istehsal qüsurlarını əhatə edir.

Zəmanət aşağıdakı hallarda qüvvədən düşür:
• mexaniki zədə
• suya davamlılıq həddindən artıq su təsiri
• icazəsiz servis müdaxiləsi

[Real müddətləri, servis mərkəzini və prosedurları buraya yazın.]`,
  },

  privacy: {
    title: "Məxfilik siyasəti",
    body: `Hansı məlumatları toplayırıq
Sifariş zamanı ad, telefon, ünvan, şəhər və (istəyə bağlı) e-poçt ünvanı toplanır. Bu məlumat yalnız sifarişin icrası üçün istifadə olunur.

Səbət və seçilmişlər
Səbət və seçilmişlər siyahısı yalnız sizin brauzerinizdə (localStorage) saxlanılır.

Üçüncü tərəflər
Məlumatınız çatdırılma üçün kuryer xidmətinə ötürülür. Reklam məqsədi ilə satılmır.

Hüquqlarınız
Məlumatınızın silinməsini və ya düzəlişini tələb edə bilərsiniz — əlaqə kanalları ilə müraciət edin.

[Bu mətn şablondur. Real siyasəti hüquqşünasla razılaşdırın.]`,
  },

  terms: {
    title: "İstifadə şərtləri",
    body: `Ümumi
Bu sayta daxil olmaqla aşağıdakı şərtləri qəbul edirsiniz.

Qiymətlər
Qiymətlər AZN ilə göstərilir. Sifariş təsdiqlənərkən yekun qiymət serverdə yenidən hesablanır. Texniki səhv nəticəsində yanlış göstərilən qiymət sifarişi icra öhdəliyi yaratmır.

Məhsul məlumatı
Şəkillər və texniki xüsusiyyətlər istehsalçı məlumatına əsaslanır. Rəng və ölçü qavrayışı ekrandan asılı ola bilər.

Sifariş
Sifariş verildikdən sonra operatorumuz təsdiq üçün əlaqə saxlayır. Ehtiyatda olmayan məhsul üzrə sifariş ləğv edilə bilər.

[Bu mətn şablondur. Real şərtləri hüquqşünasla razılaşdırın.]`,
  },
};
