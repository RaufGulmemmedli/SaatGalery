# Saat Gallery — saat kreditinə sorğu saytı

Saat kataloqu və **kreditlə almaq üçün sorğu** sistemi. Saytda onlayn ödəniş,
çatdırılma və sifariş yoxdur: müştəri saatı seçir, qısa forma doldurur, satıcı
zəng edib qalan işi aparır.

Texnologiyalar: Next.js 15 (App Router), React 19, TypeScript, Tailwind 4,
Prisma + PostgreSQL (Supabase), Supabase Storage. Sayt dili Azərbaycan dili,
valyuta AZN.

---

## 1. Kim nə edir

| Kim | Giriş ünvanı | Giriş məlumatı | Nə edə bilir |
| --- | --- | --- | --- |
| Ziyarətçi | — | — | Kataloqa baxır, səbətə və seçilmişlərə əlavə edir |
| Müştəri | `/login`, `/register` | telefon + şifrə | Kredit sorğusu göndərir, statusunu `/account`-da izləyir |
| Satıcı | `/seller/login` | e-poçt + şifrə | Öz sorğuları, statuslar, zəng qeydləri, şəxsi link və QR, statistika, profil |
| Admin | `/admin/login` | e-poçt + şifrə | Aşağıdakı rollara görə |

### Admin rolları

| Rol | İcazələr |
| --- | --- |
| `SUPERADMIN` | Hər şey, o cümlədən admin istifadəçilər |
| `ADMIN` | İstifadəçi idarəsindən başqa hər şey (sorğular, vəsiqə şəkilləri, satıcılar, müştərilər, kataloq, məzmun) |
| `EDITOR` | Məhsul və məzmun yaratmaq/redaktə etmək. Sorğuları və müştəriləri görmür |
| `VIEWER` | İcmal, məhsul və məzmuna yalnız baxış |

İcazələr [src/lib/rbac.ts](src/lib/rbac.ts) faylındadır və hər server action /
route handler daxilində ayrıca yoxlanılır. Satıcı hesablarını yalnız admin
yaradır; açıq satıcı qeydiyyatı yoxdur.

---

## 2. Satıcı linkləri

Hər satıcının linki var: `https://sayt.az/s/{kod}`. Kodu satıcını yaradan admin
seçir. Konkret məhsula link: `/s/{kod}?to=/product/{slug}` (satıcı panelində
hazır qurulur). Satıcı linki kopyalayır və ya QR kodunu yükləyir. Link bir dəfə
açılıbsa, satıcının kodu artıq dəyişdirilmir.

Sorğunun kimə düşməsi:

1. Ziyarətçi linki açır — brauzerdə 30 günlük cookie yazılır. Sonra başqa link
   açılsa, **sonuncu** link üstündür.
2. Müştəri həmin brauzerdə qeydiyyatdan keçəndə və ya daxil olanda həmin satıcıya
   bağlanır. Sorğu göndəriləndə isə link yalnız müştərinin sonuncu girişindən
   sonra açılıbsa (və ya müştərinin aktiv satıcısı yoxdursa) üstün sayılır.
3. Əks halda sorğu müştərinin əvvəlki (aktiv) satıcısına düşür.
4. O da yoxdursa, sorğu **“Təyin edilməyib”** qalır və admin satıcı təyin edir.

Admin sorğunu tək-tək başqa satıcıya verə və ya bir satıcının bütün **açıq**
sorğularını (istəsə müştərilərini də) başqasına köçürə bilər. Müştərilər
köçürüləndə köçürmədən əvvəl açılmış linklər nəzərə alınmır; sonradan açılan
link yenə üstündür.

Link açılışları günlük sayılır (botlar və link önizləmələri çıxılır). Bu, unikal
ziyarətçi sayı deyil.

Məhdudiyyət: bağlılıq brauzer cookie-sinə əsaslanır. Instagram/TikTok
daxilindəki brauzerdə açılan link adi brauzerə keçmir.

---

## 3. Kredit axını

### Qiymətlər

- Hər məhsulun **nağd qiyməti** və **kredit qiyməti** ayrıca yazılır.
- Endirim **faizlə deyil, AZN məbləği ilə**, nağd və kredit üçün ayrıca verilir.
- Müddətlər: **6 / 12 ay**. Kredit qiyməti bütün müddətlər üçün eynidir,
  aylara bərabər bölünür, qəpik qalığı sonuncu aya əlavə olunur.
- Pul bazada qəpiklə (tam ədəd) saxlanılır.
- Sorğu göndəriləndə qiymətlər serverdə bazadan yenidən hesablanır və sorğunun
  içində surəti saxlanılır; sonrakı qiymət dəyişikliyi köhnə sorğuya təsir etmir.

### Müştəri nə edir

Baxır → **Nağd** və ya **Kredit** seçir → səbətə əlavə edir (giriş tələb olunmur) →
tamamlayanda daxil olur və ya qeydiyyatdan keçir (səbət itmir).

**Nağd alışda** yalnız ad, soyad, əlaqə nömrəsi, ünvan (və razılıq) istənilir.
Nağd sifarişlər kredit sorğuları ilə eyni siyahılarda “Nağd” nişanı ilə görünür.

**Kreditdə** qısa addımlarla doldurur:

- ad, soyad, öz telefonu, ünvan;
- şəxsiyyət vəsiqəsinin **hər iki üzünün** şəkli;
- iki əlaqə şəxsi (ad, telefon, qohumluq);
- “Aktiv gecikməniz var?” — “bəli” cavabı qəbul olunur, amma sorğuda işarələnir;
- razılıq.

FIN kod soruşulmur. Bir müştəri 24 saatda ən çox 5 sorğu göndərə bilər, 2 dəqiqə
içində təkrarlanan eyni sorğu ikinci dəfə yaradılmır.

### Satıcının müraciət forması və status linki

- Hər aktiv satıcının öz forması var: `/muraciet/{kod}` (konkret saat üçün
  `?saat={slug}`). Giriş tələb olunmur; sorğu birbaşa həmin satıcıya düşür və
  “Forma ilə” nişanı alır.
- Hər sorğunun gizli status linki var: `/status/{token}`. Satıcı onu sorğunun
  yanından kopyalayır və ya müştərinin WhatsApp-ına göndərir. Səhifədə telefon,
  ünvan, vəsiqə və daxili qeydlər göstərilmir.
- Hesabsız göndəriş IP və nömrə üzrə məhdudlaşdırılır (bir nömrə ilə 24 saatda 3).

### Əlaqə mesajları

Satıcı linki (mağaza və ya forma linki) ilə gələn ziyarətçi “Əlaqə” səhifəsində
öz satıcısını görür, mesajı həmin satıcının `/seller/messages` bölməsinə düşür.
Admin bütün mesajları görür; admin və satıcının “oxundu” nişanları ayrıdır.

### Statuslar

`Yeni → Əlaqə saxlanıldı → Yoxlanılır → Təsdiqləndi → Rəsmiləşdirildi`, əlavə
olaraq `Rədd edildi` və `Ləğv edildi` (**səbəb mütləqdir**). Keçidlərin ardıcıllığı
məcburi deyil: sorğunun satıcısı və admin istənilən statusu seçə bilər, hər
dəyişiklik tarixçəyə yazılır. Müştəri statusu hesabında görür.

### Satıcı və admin alətləri

- Eyni telefonla başqa sorğu olduqda xəbərdarlıq.
- Zəng qeydləri və “yenidən zəng et” xatırlatması (Bakı vaxtı).
- Satıcı statistikası: link açılışı, sorğular, təsdiqlənənlər.
- Admin üçün Excel-də açılan **CSV ixracı** (siyahıdakı filtrlərlə).
- Admin satıcı və müştəri şifrəsini yeniləyə, hesabı deaktiv edə bilər.
- Hər admin öz şifrəsini “Şifrəni dəyiş” səhifəsində (`/admin/account`) dəyişir.
- Müştəri tələb etdikdə SUPERADMIN və ADMIN sorğunu vəsiqə şəkilləri ilə birlikdə
  həmişəlik silə bilər.

Ehtiyat sayı sorğu ilə **azalmır** — sorğu satış deyil. Ehtiyatı admin dəyişir.

---

## 4. Lokal quraşdırma

Node.js 22+ və PostgreSQL lazımdır.

```bash
npm install
cp .env.example .env      # sonra .env faylını doldurun
docker compose up -d      # lokal PostgreSQL (istəyə görə)
npx prisma migrate deploy
npm run db:seed           # ilk admin + hüquqi səhifə qaralamaları
npm run dev
```

Seed məhsul, brend və ya başqa nümunə məlumat yaratmır. Kataloq tam admin paneldən
doldurulur.

İlk addımlar:

1. `/admin/login` — seed-dəki e-poçt və şifrə.
2. **Brendlər** və **Kateqoriyalar**, sonra **Məhsullar** (şəkil, nağd və kredit qiyməti).
3. **Satıcılar** → yeni satıcı (e-poçt + şifrə + link kodu). Satıcı şifrəni sonra
   öz profilində dəyişə bilər.
4. **Səhifələr** — məxfilik, şərtlər və haqqımızda mətnlərini tamamlayın.

### Məhsulların CSV ilə idxalı

Başlıq sətri: `brend;model;qiymet;kredit_qiymet;endirim;kredit_endirim;ehtiyat;cins;kateqoriya;mexanizm;diametr;korpus;qayis;suse;su;siferblat;zemanet_ay;sekil_url`

Mütləq sütunlar: `brend, model, qiymet, kredit_qiymet`. `endirim` və
`kredit_endirim` AZN məbləğidir. Bir neçə şəkil `|` ilə ayrılır. Fayl UTF-8, ən
çox 300 sətir və 1 MB. İdxal yalnız yeni məhsul əlavə edir, mövcudu dəyişmir.
`sekil_url` yalnız saytda artıq yüklənmiş şəklin linki ola bilər — kənar sayt
linkləri qəbul edilmir.

---

## 5. Mühit dəyişənləri

| Dəyişən | Mütləqdir | İzah |
| --- | --- | --- |
| `DATABASE_URL` | bəli | Tətbiqin bağlantısı. Supabase: Transaction pooler (6543, `?pgbouncer=true`) |
| `DIRECT_URL` | bəli | Miqrasiyalar üçün. Supabase: Session pooler (5432). Lokalda `DATABASE_URL` ilə eyni |
| `AUTH_SECRET` | bəli | Bütün sessiyaların imza açarı, ən azı 32 simvol |
| `NEXT_PUBLIC_SUPABASE_URL` | production-da | Supabase layihə ünvanı |
| `SUPABASE_SECRET_KEY` | production-da | Supabase **secret** açarı. Yalnız server. Heç vaxt `NEXT_PUBLIC_` etməyin |
| `NEXT_PUBLIC_SITE_URL` | production-da | Saytın real ünvanı (satıcı linki, QR, SEO, sitemap) |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME` | yalnız seed | İlk `SUPERADMIN`. Şifrə ən azı 8 simvol |
| `NEXT_PUBLIC_CONTACT_PHONE`, `_EMAIL`, `_ADDRESS` | tövsiyə | Footer, əlaqə səhifəsi, “şifrəni unutmusunuz” mətni |
| `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_INSTAGRAM_URL` | xeyr | Əlaqə linkləri |
| `NEXT_PUBLIC_LOGO_URL`, `_OG_IMAGE_URL`, `_HERO_IMAGE_URL` | xeyr | Brend şəkilləri |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | tövsiyə | Robot yoxlaması (Cloudflare Turnstile). İkisi birlikdə təyin edilməlidir; boşdursa söndürülüdür |

| `SMTP_USER`, `SMTP_PASSWORD` | tövsiyə | Şifrə bərpası məktubları (Gmail tətbiq şifrəsi). Boşdursa "Şifrəni unutmusunuz?" keçidi görünmür. Lazım olsa `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM` |

`AUTH_SECRET` yaratmaq:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

`NEXT_PUBLIC_` ilə başlayan dəyişənlər dəyişəndə saytı **yenidən build** edin.
`.env` faylı git-ə əlavə edilmir.

---

## 6. Verilənlər bazası

Miqrasiyalar `prisma/migrations` qovluğundadır:

- `20261204070441_init` — ilkin (köhnə mağaza) sxemi;
- `20261204090000_credit_requests` — kredit sistemi;
- `20261205000000_cash_orders` — nağd sifariş (alış növü);
- `20261205120000_seller_form_links` — satıcı forması və status linki;
- `20261205140000_contact_seller` — əlaqə mesajının satıcıya bağlanması;
- `20261205160000_rate_limit` — cəhd sayğacları.

Serverdə yalnız `npx prisma migrate deploy` istifadə edin (`db push` yox).

**Diqqət:** ikinci miqrasiya köhnə mağaza cədvəllərini (sifarişlər, endirimlər,
rəylər, abunəçilər) və demo yazıları **silir**. Bazada saxlanmalı köhnə məlumat
varsa, əvvəlcə ehtiyat nüsxə çıxarın.

Baza əvvəllər `db push` ilə yaradılıbsa və `migrate deploy` “database schema is
not empty” (P3005) xətası verirsə, ilkin miqrasiyanı tətbiq edilmiş kimi qeyd edin:

```bash
npx prisma migrate resolve --applied 20261204070441_init
npx prisma migrate deploy
```

### Supabase: Row Level Security

Tətbiq bazaya yalnız Prisma ilə (server tərəfdən) qoşulur. `20261204120000_enable_rls`
miqrasiyası bütün cədvəllərdə RLS-i aktivləşdirir (siyasət yoxdur, ona görə anon
açarla heç nə oxunmur). **Yeni cədvəl əlavə edəndə onun miqrasiyasına da
`ENABLE ROW LEVEL SECURITY` yazın.**

---

## 7. Fayl saxlama

`SUPABASE_SECRET_KEY` təyin edilibsə Supabase Storage istifadə olunur. Bucket-lər
ilk yükləmədə avtomatik yaradılır:

- `products` — **publik**: məhsul, brend, banner şəkilləri;
- `id-documents` — **gizli**: vəsiqə şəkilləri.

Açar yoxdursa (yalnız lokal development) fayllar `public/uploads` və
`.data/private` qovluqlarına yazılır. Vercel-də açarsız fayl yükləmək mümkün deyil.

Vəsiqə şəkli yalnız `/api/documents/{sorğu}/{front|back}` üzərindən, icazəli
adminə və sorğunun öz satıcısına verilir; hər baxış sorğu tarixçəsinə yazılır.

---

## 8. Deployment (Vercel + Supabase)

1. Supabase layihəsi yaradın; `DATABASE_URL`, `DIRECT_URL`, layihə URL-i və secret
   açarı götürün.
2. Production bağlantısı ilə lokaldan: `npx prisma migrate deploy`, sonra
   `npm run db:seed` (bir dəfə).
3. RLS-i yoxlayın (bölmə 6).
4. Vercel-də repo-nu import edin, bölmə 5-dəki dəyişənləri əlavə edin. Build əmri
   `npm run build` (içində `prisma generate` var). Funksiya regionunu bazaya yaxın
   seçin.
5. Domeni qoşub `NEXT_PUBLIC_SITE_URL`-i real ünvana dəyişin və yenidən deploy edin.
6. Real telefonla tam yoxlama edin: satıcı linki → qeydiyyat → vəsiqə şəkilləri ilə
   sorğu → satıcı panelində görünməsi → status dəyişməsi.

Build zamanı şriftlər Google Fonts-dan yüklənir, ona görə internet lazımdır.

Başlamazdan əvvəl məxfilik və istifadə şərtləri səhifələrindəki `[...]` sahələri
doldurun və mətni **hüquqşünasa yoxlatdırın** — sayt şəxsiyyət vəsiqəsi və üçüncü
şəxslərin nömrələrini toplayır.

---

## 9. Təhlükəsizlik

- Üç ayrı sessiya: admin (8 saat), satıcı (12 saat), müştəri (30 gün).
- Şifrə dəyişəndə həmin hesabın köhnə sessiyaları etibarsız olur.
- Bir IP-dən 5 səhv şifrə həmin hesaba girişi 15 dəqiqəlik bağlayır; bütün
  IP-lərdən 25 səhv olarsa hesab kilidlənir.
- Sorğu limitləri bazadadır (`RateLimit`): giriş, qeydiyyat, əlaqə forması (IP
  üzrə saatda 5), satıcı forması (IP üzrə saatda 20 / gündə 60; satıcıya gündə
  60, cəmi gündə 200 hesabsız sorğu).
- Əlaqə və satıcı müraciət formalarında Cloudflare Turnstile robot yoxlaması
  var (açarlar təyin ediləndə). Açar almaq: Cloudflare → Turnstile → Add widget,
  domen kimi `saatgalery.vercel.app` və `localhost` yazın; iki açarı `.env`-ə və
  Vercel-ə əlavə edib yenidən deploy edin.
- Admin və satıcı şifrəni e-poçtla bərpa edir (`/forgot-password`): 30 dəqiqəlik, bir
  dəfə işləyən link. Bazada tokenin özü yox, HMAC-i saxlanır (`PasswordReset`).
  Cavab hesab olub-olmamasından asılı olmayaraq eynidir, məktub cavabdan sonra
  göndərilir. Limitlər: IP üzrə saatda 5, eyni e-poçta saatda 3, cəmi gündə 100
  (Gmail limiti üçün). Link yalnız `NEXT_PUBLIC_SITE_URL` (https) və ya Vercel-in
  istehsal ünvanı ilə qurulur, sorğunun `Host` başlığı ilə yox. Müştərilərin
  e-poçtu olmadığı üçün onlar üçün bərpa yoxdur (admin yeniləyir).
- Çox asan şifrələr (`12345678`, öz nömrəsi və s.) qəbul edilmir.
- Təhlükəsizlik başlıqları (CSP, iframe qadağası və s.) `next.config.ts`-dədir.
  Sayta kənar skript, şrift və ya iframe əlavə etsəniz, CSP-ni də yeniləyin.
- Şəkillər yalnız öz Supabase saxlancından göstərilir (`NEXT_PUBLIC_SUPABASE_URL`
  build zamanı təyin edilmiş olmalıdır).
- Satıcı başqa satıcının, müştəri başqa müştərinin sorğusunu görə bilmir.
- Şifrələr bcrypt ilə saxlanılır.

---

## 10. Hələ olmayanlar

- SMS ilə telefon təsdiqi və müştəri şifrəsinin özbaşına bərpası (şifrəni admin yeniləyir).
- Yeni sorğu və vaxtı çatan zəng barədə bildiriş (panelə daxil olmaq lazımdır).
- Vəsiqə şəkillərinin və şəxsi məlumatın saxlama müddəti üzrə avtomatik silinməsi.
- Müştərinin göndərdiyi sorğunu özü dəyişməsi və ya ləğv etməsi.
- Admin əməliyyatlarının (hesab dəyişikliyi, CSV ixracı) ayrıca jurnalı.
- Toplu endirim.
- Avtomatik testlər.

---

## Skriptlər

| Əmr | Nə edir |
| --- | --- |
| `npm run dev` | Development serveri |
| `npm run build` | `prisma generate` + production build |
| `npm start` | Production serveri |
| `npm run typecheck` | TypeScript yoxlaması |
| `npm run db:migrate` | Yeni miqrasiya (yalnız development) |
| `npm run db:seed` | İlk admin və səhifə qaralamaları |
| `npm run db:studio` | Prisma Studio |

Mətnlər [src/lib/i18n](src/lib/i18n) qovluğunda və komponentlərin daxilindədir;
hazırda yalnız Azərbaycan dili var.
