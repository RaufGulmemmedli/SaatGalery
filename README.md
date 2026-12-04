# Saat Gallery — Luxury Watch

Lüks saat butiki üçün tam funksional e-ticarət saytı: mağaza, səbət, sifariş və
admin paneli. Next.js App Router + TypeScript + Tailwind + Prisma/PostgreSQL.

Sayt dili **Azərbaycan dilidir**, valyuta **AZN (₼)**. İngilis/rus dili üçün
struktur hazırdır (bax: [Çoxdillilik](#çoxdillilik)).

---

## 1. Tez başlanğıc

```bash
npm install
```

```bash
cp .env.example .env
```

`.env` faylında ən azı bunları doldurun:

- `DATABASE_URL` — PostgreSQL bağlantısı
- `AUTH_SECRET` — ən azı 32 simvol təsadüfi açar
- `SEED_ADMIN_EMAIL` və `SEED_ADMIN_PASSWORD` — ilk admin hesabı

`AUTH_SECRET` yaratmaq üçün:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Lokal PostgreSQL (Docker ilə):

```bash
docker compose up -d
```

Docker yoxdursa Neon / Supabase kimi pulsuz hostinq götürüb `DATABASE_URL`-i
oradan yazın.

Sxemi bazaya tətbiq edin və test məlumatını yükləyin:

```bash
npx prisma migrate dev --name init
```

```bash
npm run db:seed
```

```bash
npm run dev
```

- Mağaza: http://localhost:3000
- Admin: http://localhost:3000/admin (seed-də verdiyiniz e-poçt/şifrə ilə)

---

## 2. Scriptlər

| Script | Nə edir |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | `prisma generate` + production build |
| `npm start` | Production server (build-dən sonra) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:push` | Sxemi miqrasiyasız tətbiq et |
| `npm run db:seed` | Admin + səhifə şablonları + demo katalog |
| `npm run db:studio` | Prisma Studio |

---

## 3. Demo məlumat barədə — vacib

### Bazasız da işləyən kataloq

`src/lib/catalog/demoCatalog.ts` saytın daxili nümunə kataloqudur (18 model,
5 brend, 5 kateqoriya, 4 kolleksiya). **Baza qoşulmayanda və ya bazada bir dənə
də aktiv məhsul olmayanda** mağaza, filtrlər, məhsul səhifəsi, seçilmişlər və
ana səhifə bölmələri bu kataloqla işləyir — sayt heç vaxt boş görünmür.

Bazaya ən azı bir aktiv məhsul düşən kimi demo kataloq **tamamilə söndürülür**
və hər şey bazadan oxunur (`hasRealCatalog()` — `src/lib/queries.ts`). Filtr sıfır
nəticə qaytaranda demo məhsul sızmır.

Sifariş, səbətin server yoxlaması və admin paneli **həmişə bazaya** yazır —
onlar üçün `DATABASE_URL` mütləqdir.

### Demo nişanı

Seed yaratdığı və daxili kataloqdakı **bütün** məhsul, brend, kateqoriya və
kolleksiya `isDemo: true` işarəsi daşıyır və saytda **DEMO** nişanı ilə
göstərilir.

- Brend və model adları **uydurmadır** — real saat evlərinə aid deyil.
- Qiymət, ehtiyat və texniki xüsusiyyətlər **real deyil**.
- **Heç bir müştəri rəyi seed edilmir** — uydurma rəy yaradılmır. Rəylər yalnız
  admin paneldən təsdiqləndikdən sonra saytda görünür.
- Hüquqi səhifələr (`/about`, `/shipping`, `/returns`, `/privacy`, `/terms`)
  **qaralama şablon** kimi yaradılır və saytda "bu nümunə şablondur"
  xəbərdarlığı göstərilir.

Real inventarı yüklədikdən sonra:

1. Admin → Məhsullar → **CSV ilə idxal** (və ya əl ilə əlavə)
2. Admin → Məhsullar → **Bütün demo məhsulları sil**
3. Admin → Səhifələr → real mətni yazıb "Qaralama" işarəsini götürün
4. `.env`-də `SEED_DEMO_PRODUCTS="false"`

### CSV idxalının sütunları

Ayırıcı `;` və ya `,`. Mütləq sütunlar: `brend`, `model`, `qiymet`.

```
brend;model;qiymet;kohne_qiymet;ehtiyat;cins;kateqoriya;mexanizm;diametr;korpus;qayis;suse;su;siferblat;zemanet_ay;sekil_url
```

- `cins`: `MALE` | `FEMALE` | `UNISEX`
- `mexanizm`: `AUTOMATIC` | `MANUAL` | `QUARTZ` | `SOLAR` | `KINETIC` | `SMART`
- `qiymet` / `kohne_qiymet`: AZN (`2480` və ya `2480.50`)

Brend və kateqoriya adı bazada yoxdursa avtomatik yaradılır. İdxal edilən
məhsullar `isDemo: false` olur.

---

## 4. Dizayn, loqo və hero

Tema **açıqdır**: fil sümüyü fon (`#F7F5F0`), tünd kömür mətn (`#14130F`),
şampan qızılı yalnız aksent (`#B08D57`, kiçik mətn üçün `#8A6B3C` — AA
kontrast). Bütün tokenlər `src/app/globals.css` → `@theme` blokundadır;
səth tonları: `ivory` (səhifə), `cream` (kart), `sand` (növbələşən bölmə).

**Hero** tam enli şəkillə başlayır. Şəkil mənbəyi:

1. Admin → Banner → `HERO` slotundakı şəkil
2. `.env` → `NEXT_PUBLIC_HERO_IMAGE_URL`
3. heç biri yoxdursa — işıqlı studiya kətanı + vektor saat təqdimatı
   (fotoşəkil kimi təqdim edilmir)

Mobildə vizual yuxarıda, mətn aşağıda yerləşir (üst-üstə düşmür); lg-dən
yuxarı tam enli kompozisiya + scrim işləyir.

Standart halda sayt daxili **vektor saat işarəsi + tipoqrafik wordmark**
istifadə edir (şrift asılılığı olmayan SVG).

Öz loqonuzu qoşmaq:

1. Faylı `public/brand/logo.svg` (və ya `.png`) kimi yerləşdirin
2. `.env`-də `NEXT_PUBLIC_LOGO_URL="/brand/logo.svg"`

Bundan sonra header, footer, admin paneli və giriş səhifəsi avtomatik dəyişir.

Rəng palitrası `src/app/globals.css` → `@theme` bloku:
`#080808` (qara), `#C6A775` (şampan qızılı), `#F7F5F0` (fil sümüyü),
`#1C1C1C` (tünd boz), `#888888` (boz). Qızıl yalnız aksent kimi istifadə olunur.

---

## 5. Kinematik loqo showcase (Apple üslubu scroll)

`src/components/home/CinematicShowcase.tsx` — GSAP ScrollTrigger ilə `pin` +
`scrub` + timeline. Səhnənin subyekti **marka işarəsidir**:
`src/components/brand/Logo3D.tsx` həndəsəni kodla qurur (silindr korpus, torus
bezel, tətbiq olunmuş indekslər, əqrəblər, taç) və onu React Three Fiber ilə
real 3D-də render edir. Scroll irəliləyişi işarəni fırladır, kameranı
siferblata yaxınlaşdırır, detalları sırayla vurğulayır və sonda kolleksiyaya
keçid açır. Yuxarı sürüşdürmə animasiyanı geri oynadır.

Generik kub/kürə/telefon placeholder obyekti istifadə edilmir.

Mobil (<1024px) və `prefers-reduced-motion` halında three.js ümumiyyətlə
yüklənmir — yüngül 2D variant göstərilir.

Lisenziyalı hazır model varsa: `public/models/watch.glb` qoyub `.env`-də
`NEXT_PUBLIC_WATCH_MODEL_URL="/models/watch.glb"` yazın — kod dəyişmədən
həmin modelə keçir.

## 6. Memarlıq

```
src/
  app/
    (site)/            mağaza qabığı (header + footer + səbət çekmecəsi)
      page.tsx         ana səhifə
      shop/            kataloq (filtr, sıralama, səhifələmə)
      product/[slug]/  məhsul detalı
      collections/     kolleksiyalar
      brands/          brendlər
      cart/ checkout/  səbət və sifariş
      wishlist/        seçilmişlər
      about/ contact/ shipping/ returns/ privacy/ terms/
    admin/
      login/           giriş (panel qabığından kənarda)
      (panel)/         icmal, məhsul, sifariş, müştəri, endirim, banner,
                       rəy, səhifə, istifadəçi
    layout.tsx         yalnız <html>/<body> + şriftlər + metadata
    sitemap.ts robots.ts icon.svg
  components/          brand, layout, home, product, shop, cart, checkout,
                       wishlist, content, admin, watch, ui
  lib/
    config.ts          mühit dəyişənləri → tipli konfiqurasiya
    prisma.ts          Prisma singleton + safeRead
    queries.ts         mağaza oxuma sorğuları
    money.ts           qəpik ↔ AZN, formatlaşdırma
    validators.ts      bütün Zod sxemləri
    auth.ts            server sessiyası (cookies)
    session.ts         JWT imzalama (edge-uyğun, middleware üçün)
    rbac.ts            rol → icazə cədvəli (klient-uyğun)
    password.ts        bcrypt (yalnız Node)
    i18n/              UI mətnləri
  server/
    actions/           storefront.ts, admin.ts, auth.ts
    queries/admin.ts   admin oxuma sorğuları
  store/               Zustand: cart, wishlist, son baxılanlar
  middleware.ts        /admin qorunması
prisma/
  schema.prisma  seed.ts
```

### Pul

Bütün məbləğlər **qəpik (Int)** kimi saxlanılır — float yuvarlaqlaşma xətası
yoxdur. `src/lib/money.ts` çevirmə və formatlaşdırmanı idarə edir.

### Məlumat axını

`lib/queries.ts` (mağaza) və `server/queries/admin.ts` (admin) — oxuma;
`server/actions/*` — yazma. Komponentlər birbaşa Prisma çağırmır.

Mağaza oxumaları `safeRead()` ilə sarınıb: baza əlçatan olmasa səhifə çökmür,
boş state göstərir. Admin sorğuları sarınmayıb — admin xətanı görməlidir.

---

## 7. Təhlükəsizlik

- **Qiymət və ehtiyat serverdə yoxlanılır.** `createOrder` klientdən gələn
  qiymətə etibar etmir: məhsulları bazadan oxuyur, qiyməti və ehtiyatı yenidən
  hesablayır, endirim kodunu serverdə yoxlayır, ehtiyatı tranzaksiya içində
  şərti (`stock >= quantity`) azaldır — eyni anda iki sifariş gəlsə ikincisi rədd
  olunur.
- **Saxta ödəniş axını yoxdur.** `NEXT_PUBLIC_ENABLE_CARD` standart olaraq
  `false`-dur; `CARD_ONLINE` seçimi həm klientdə, həm serverdə rədd edilir.
  Heç bir sifariş real provayder olmadan "ödənilib" statusu almır.
- **Admin**: JWT httpOnly cookie (8 saat), `middleware.ts` route səviyyəsində,
  hər server action-da `requirePermission()` ilə ikinci yoxlama.
- **RBAC fail-closed**: `src/lib/rbac.ts`-də sadalanmayan hər şey qadağandır.
  Rollar: Super admin (hamısı), Admin (məhsul/sifariş/məzmun), Redaktor
  (məhsul/məzmun, silmə yoxdur), Baxış (yalnız oxuma).
- Şifrələr bcrypt (12 raund) ilə hash-lənir; giriş xətası mövcud e-poçtları
  sızdırmır.
- Sifariş təsdiq səhifəsi yalnız sifariş nömrəsini göstərir — nömrə təxmin
  edilsə belə müştəri məlumatı açılmır.
- `/admin`, `/checkout`, `/cart`, `/wishlist` `robots.txt`-də bağlıdır.

---

## 8. Çoxdillilik

Bütün UI mətni `src/lib/i18n/az.ts` lüğətindədir; komponentlər `t.*` ilə oxuyur.

İngilis/rus əlavə etmək üçün:

1. `src/lib/i18n/en.ts` yaradın: `export const en = { ... } satisfies Dictionary`
2. `src/lib/i18n/index.ts` → `dictionaries` obyektinə əlavə edin
3. `app/` qovluğunu `app/[locale]/` altına köçürüb `getDictionary(locale)` çağırın

Komponentlərə toxunmaq lazım deyil. API cavabları yoxdur — bütün mətn frontend
tərəfdədir.

---

## 9. Şəkil yükləmə və deployment

Admin paneldən yüklənən şəkillər `public/uploads/` qovluğuna yazılır. Bu,
**daimi diski olan** hostinqdə işləyir (VPS, Docker, Railway, Render).

**Vercel kimi serverless platformalarda disk yazıla bilmir.** Orada
`uploadProductImage` (`src/server/actions/admin.ts`) funksiyasını S3 /
Cloudinary / UploadThing kimi obyekt saxlayıcısına yönləndirin — qalan kod
dəyişmir, çünki məhsul şəkli sadəcə URL kimi saxlanılır (admin formasında
"şəkil linki" sahəsi onsuz da var).

Production:

```bash
npm run build
```

```bash
npx prisma migrate deploy
```

```bash
npm start
```

`.env` dəyərlərini hostinqin mühit dəyişənləri bölməsinə köçürün —
`.env` git-ə düşmür.

---

## 10. Məlum məhdudiyyətlər

- **Real məhsul fotoşəkilləri və inventar daxil deyil.** Şəkli olmayan məhsullar
  neytral vektor illüstrasiya ilə göstərilir (fotoşəkil kimi təqdim edilmir).
  Kataloqdakı brend/model adları və qiymətlər nümunədir — real deyil.
- **Hero fotoşəkli daxil deyil** — `NEXT_PUBLIC_HERO_IMAGE_URL` və ya admin
  banneri ilə öz şəklinizi qoyun (bax: bölmə 4).
- Kinematik bölmədəki 3D işarə kodla qurulur; istəsəniz lisenziyalı `.glb`
  model qoşa bilərsiniz (bax: bölmə 5).
- Kart ödənişi inteqrasiya edilməyib (bilərəkdən — bax: bölmə 7).
- `npm audit`: production asılılıqlarında zəiflik yoxdur. `eslint` zəncirindəki
  bəzi dev asılılıqlarında məlum xəbərdarlıqlar var — yalnız build alətidir,
  işləyən sayta təsir etmir.
