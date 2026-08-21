/**
 * DARI+ — catalogue seed.
 *
 * The single source of truth for demo content. The local file datasource reads
 * this directly; supabase/seed.sql is generated from the same shape so both
 * backends serve identical data.
 *
 * Products are declared as compact specs at the bottom and expanded into
 * products / images / variants, which keeps the deliberate gaps in the variant
 * matrix (`excluded`, `outOfStock`) legible instead of buried in 200 rows.
 *
 * Prices are integers in millimes (1 TND = 1000 millimes).
 */

import type {
  Category,
  Color,
  Material,
  Product,
  ProductImage,
  ProductVariant,
  Size,
} from "@/lib/types";

const TND = (dinars: number) => dinars * 1000;
const NOW = "2025-01-15T09:00:00.000Z";

/* ==========================================================================
   Categories
   ========================================================================== */

export const categories: Category[] = [
  {
    id: "cat-tables",
    slug: "tables",
    name: { fr: "Tables", ar: "طاولات" },
    tagline: {
      fr: "Des surfaces qui structurent l'espace.",
      ar: "أسطح تمنح المكان بنيته.",
    },
    description: {
      fr: "Plateaux massifs, piètements francs, proportions calculées pour tenir la pièce sans l'encombrer.",
      ar: "أسطح من الخشب الصلب وقواعد واضحة الخطوط، بنِسَبٍ محسوبة تملأ الفراغ دون أن تثقله.",
    },
    image: "/images/editorial/collection-tables.svg",
    group: "mobilier",
    sortOrder: 1,
    active: true,
  },
  {
    id: "cat-tables-basses",
    slug: "tables-basses",
    name: { fr: "Tables basses", ar: "طاولات منخفضة" },
    tagline: {
      fr: "Le point bas d'une pièce, travaillé.",
      ar: "المستوى المنخفض في الغرفة، مصاغًا بعناية.",
    },
    description: {
      fr: "Volumes bas et pleins, pensés pour être vus du dessus autant que de profil.",
      ar: "كتل منخفضة ومصمتة، مصمّمة لتُرى من الأعلى كما تُرى من الجانب.",
    },
    image: "/images/products/eclipse-scene.svg",
    group: "mobilier",
    sortOrder: 2,
    active: true,
  },
  {
    id: "cat-plateaux",
    slug: "plateaux",
    name: { fr: "Plateaux", ar: "أسطح" },
    tagline: {
      fr: "La matière, à l'état de surface.",
      ar: "المادة في أصفى حالاتها.",
    },
    description: {
      fr: "Des plans seuls, à poser ou à monter. Chêne, marbre, béton ciré, découpés à la dimension.",
      ar: "ألواح مفردة تُوضع أو تُركّب. بلوط ورخام وإسمنت مصقول، تُقصّ حسب المقاس.",
    },
    image: "/images/products/atelier-detail.svg",
    group: "mobilier",
    sortOrder: 3,
    active: true,
  },
  {
    id: "cat-rangements",
    slug: "rangements",
    name: { fr: "Rangements", ar: "وحدات تخزين" },
    tagline: {
      fr: "Ranger sans alourdir.",
      ar: "تخزينٌ لا يُثقل المكان.",
    },
    description: {
      fr: "Buffets, étagères et modules bas. Le rangement traité comme une ligne d'architecture.",
      ar: "خزائن ورفوف ووحدات منخفضة. التخزين معالَجًا كخطٍّ معماري.",
    },
    image: "/images/editorial/collection-rangements.svg",
    group: "mobilier",
    sortOrder: 4,
    active: true,
  },
  {
    id: "cat-tiroirs",
    slug: "tiroirs",
    name: { fr: "Tiroirs", ar: "خزائن بأدراج" },
    tagline: {
      fr: "Le détail se juge à l'ouverture.",
      ar: "التفصيل يُحكم عليه عند الفتح.",
    },
    description: {
      fr: "Commodes et caissons. Coulisses à fermeture douce, façades sans poignée apparente.",
      ar: "خزائن وأدراج بمجارٍ ناعمة الإغلاق وواجهات بلا مقابض ظاهرة.",
    },
    image: "/images/products/commode-noyer.svg",
    group: "mobilier",
    sortOrder: 5,
    active: true,
  },
  {
    id: "cat-canapes",
    slug: "canapes",
    name: { fr: "Canapés", ar: "أرائك" },
    tagline: {
      fr: "L'assise longue, tenue par sa structure.",
      ar: "جلوسٌ ممتد، تحمله بنيته.",
    },
    description: {
      fr: "Modules bas, dossiers profonds, tissus tissés en Tunisie et en Italie.",
      ar: "وحدات منخفضة بمساند عميقة، وأقمشة منسوجة في تونس وإيطاليا.",
    },
    image: "/images/editorial/collection-canapes.svg",
    group: "mobilier",
    sortOrder: 6,
    active: true,
  },
  {
    id: "cat-assises",
    slug: "assises",
    name: { fr: "Assises", ar: "مقاعد" },
    tagline: {
      fr: "S'asseoir, simplement.",
      ar: "الجلوس، ببساطة.",
    },
    description: {
      fr: "Poufs, bancs et chaises. Des pièces d'appoint qui circulent dans la maison.",
      ar: "مقاعد ومساند ودكك تتنقّل بين أرجاء البيت.",
    },
    image: "/images/products/galet-scene.svg",
    group: "mobilier",
    sortOrder: 7,
    active: true,
  },
  {
    id: "cat-decoration",
    slug: "decoration",
    name: { fr: "Décoration", ar: "قطع زخرفية" },
    tagline: {
      fr: "Ce qui reste quand tout est en place.",
      ar: "ما يبقى حين يستقرّ كلُّ شيء في مكانه.",
    },
    description: {
      fr: "Objets tournés, vases et volumes sculptés. Peu de pièces, choisies.",
      ar: "قطع مخروطة ومزهريات وكتل منحوتة. قطعٌ قليلة، منتقاة.",
    },
    image: "/images/editorial/collection-decoration.svg",
    group: "decoration",
    sortOrder: 8,
    active: true,
  },
  {
    id: "cat-accessoires",
    slug: "accessoires",
    name: { fr: "Accessoires", ar: "إكسسوارات" },
    tagline: {
      fr: "La quincaillerie, considérée.",
      ar: "التفاصيل المعدنية، بعناية.",
    },
    description: {
      fr: "Patères, tablettes et pièces de laiton massif, tournées à l'atelier.",
      ar: "معالق ورفوف وقطع من النحاس الصلب، تُخرط في الورشة.",
    },
    image: "/images/products/fil-laiton.svg",
    group: "decoration",
    sortOrder: 9,
    active: true,
  },
];

/* ==========================================================================
   Materials
   ========================================================================== */

export const materials: Material[] = [
  {
    id: "mat-chene",
    slug: "chene",
    name: { fr: "Chêne massif", ar: "خشب البلوط الصلب" },
    description: {
      fr: "Chêne européen issu de forêts gérées, séché lentement puis huilé. Le grain reste ouvert au toucher.",
      ar: "بلوط أوروبي من غابات مُدارة، يُجفَّف ببطء ثم يُزيَّت. تبقى مسامّ الخشب محسوسة تحت اليد.",
    },
    image: "/images/materials/chene.svg",
    active: true,
  },
  {
    id: "mat-noyer",
    slug: "noyer",
    name: { fr: "Noyer", ar: "خشب الجوز" },
    description: {
      fr: "Un bois dense et sombre, dont le veinage se fonce avec les années. Finition huile mate.",
      ar: "خشب كثيف داكن، يزداد عرقه عمقًا مع السنين. تشطيب بالزيت المطفأ.",
    },
    image: "/images/materials/noyer.svg",
    active: true,
  },
  {
    id: "mat-marbre",
    slug: "marbre",
    name: { fr: "Marbre", ar: "رخام" },
    description: {
      fr: "Blocs sélectionnés à la carrière. Chaque veine est unique : deux plateaux ne sont jamais identiques.",
      ar: "كتل تُنتقى من المقلع. كل عِرق فريد؛ لا يتطابق سطحان أبدًا.",
    },
    image: "/images/materials/marbre.svg",
    active: true,
  },
  {
    id: "mat-beton",
    slug: "beton",
    name: { fr: "Béton ciré", ar: "إسمنت مصقول" },
    description: {
      fr: "Coulé et poncé à la main. Les micro-nuances de teinte sont la signature du matériau.",
      ar: "يُصبّ ويُصقل يدويًا. تدرّجاته الدقيقة هي توقيع المادة نفسها.",
    },
    image: "/images/materials/beton.svg",
    active: true,
  },
  {
    id: "mat-travertin",
    slug: "travertin",
    name: { fr: "Travertin", ar: "حجر ترافرتين" },
    description: {
      fr: "Pierre calcaire à porosité apparente, adoucie plutôt que polie, pour garder sa profondeur.",
      ar: "حجر جيري ظاهر المسام، يُنعَّم دون تلميع حفاظًا على عمقه.",
    },
    image: "/images/materials/travertin.svg",
    active: true,
  },
  {
    id: "mat-lin",
    slug: "lin",
    name: { fr: "Lin lavé", ar: "كتان مغسول" },
    description: {
      fr: "Tissé serré puis lavé pour assouplir la main. Déhoussable sur l'ensemble des assises.",
      ar: "منسوج بإحكام ثم مغسول ليلين ملمسه. أغطية قابلة للنزع في كل المقاعد.",
    },
    image: "/images/materials/lin.svg",
    active: true,
  },
  {
    id: "mat-laiton",
    slug: "laiton",
    name: { fr: "Laiton massif", ar: "نحاس أصفر صلب" },
    description: {
      fr: "Tourné puis brossé à l'atelier. Laissé brut, il prend une patine propre à chaque intérieur.",
      ar: "يُخرط ثم يُفرش في الورشة. يُترك خامًا فيكتسب مع الوقت باتينا خاصة بكل بيت.",
    },
    image: "/images/materials/laiton.svg",
    active: true,
  },
  {
    id: "mat-argile",
    slug: "argile",
    name: { fr: "Terre cuite émaillée", ar: "فخار مطلي" },
    description: {
      fr: "Tournée à Nabeul, émaillée à basse température. La couleur varie légèrement d'une cuisson à l'autre.",
      ar: "يُخرط في نابل ويُطلى على حرارة منخفضة. يتباين اللون قليلًا بين حرقة وأخرى.",
    },
    image: "/images/materials/argile.svg",
    active: true,
  },
];

/* ==========================================================================
   Colours / finishes
   ========================================================================== */

export const colors: Color[] = [
  { key: "ivoire", fr: "Ivoire", ar: "عاجي", hex: "#EFE9DF", mat: null },
  { key: "sable", fr: "Sable", ar: "رملي", hex: "#D8C7A9", mat: null },
  { key: "noir", fr: "Noir mat", ar: "أسود مطفأ", hex: "#221F1C", mat: null },
  { key: "noyer", fr: "Noyer", ar: "جوزي", hex: "#6B4A32", mat: "mat-noyer" },
  { key: "chene", fr: "Chêne naturel", ar: "بلوط طبيعي", hex: "#C3A277", mat: "mat-chene" },
  { key: "marbre", fr: "Marbre blanc", ar: "رخام أبيض", hex: "#EDEAE4", mat: "mat-marbre" },
  { key: "beton", fr: "Béton", ar: "إسمنتي", hex: "#A9A49D", mat: "mat-beton" },
  { key: "travertin", fr: "Travertin", ar: "ترافرتين", hex: "#D9CDB8", mat: "mat-travertin" },
  { key: "laiton", fr: "Laiton brossé", ar: "نحاس مفروش", hex: "#9C7C4A", mat: "mat-laiton" },
  { key: "lin", fr: "Lin naturel", ar: "كتان طبيعي", hex: "#CFC6B6", mat: "mat-lin" },
  { key: "argile", fr: "Argile", ar: "طيني", hex: "#A86A4D", mat: "mat-argile" },
  { key: "sauge", fr: "Sauge", ar: "أخضر مريمي", hex: "#7B8271", mat: "mat-lin" },
].map((c, i) => ({
  id: `col-${c.key}`,
  slug: c.key,
  name: { fr: c.fr, ar: c.ar },
  hex: c.hex,
  image: `/images/materials/${c.key}.svg`,
  materialId: c.mat,
  sortOrder: i + 1,
  active: true,
}));

/** Colours whose material commands a supplement, in millimes. */
const COLOR_SURCHARGE: Record<string, number> = {
  marbre: TND(220),
  travertin: TND(160),
  laiton: TND(90),
  noyer: TND(70),
  beton: TND(40),
};

/* ==========================================================================
   Sizes
   ========================================================================== */

const sizeSpecs: [string, number, number, number | null, number][] = [
  // key, width, height(depth of footprint), thickness/height, price adjustment
  ["30x30", 30, 30, null, 0],
  ["50x50", 50, 50, null, TND(140)],
  ["70x70", 70, 70, null, TND(310)],
  ["90x90", 90, 90, null, TND(520)],
  ["120x60", 120, 60, null, TND(430)],
  ["160x90", 160, 90, 75, TND(1250)],
  ["200x100", 200, 100, 75, TND(2100)],
  ["240x100", 240, 100, 75, TND(2950)],
  ["180x45", 180, 45, 70, TND(880)],
  ["220x45", 220, 45, 70, TND(1340)],
  ["100x35", 100, 35, 22, 0],
  ["140x35", 140, 35, 22, TND(160)],
  ["210x95", 210, 95, 68, TND(1900)],
  ["260x95", 260, 95, 68, TND(2800)],
  ["60x60", 60, 60, 42, TND(90)],
  ["80x80", 80, 80, 42, TND(240)],
  ["45x45", 45, 45, 38, 0],
  ["24x24", 24, 24, 30, 0],
  ["18x18", 18, 18, 42, 0],
  ["90x45", 90, 45, 90, TND(410)],
  ["120x45", 120, 45, 90, TND(690)],
  ["12x12", 12, 12, 26, 0],
];

export const sizes: Size[] = sizeSpecs.map(([key, w, h, d, adj], i) => ({
  id: `size-${key}`,
  widthCm: w,
  heightCm: h,
  depthCm: d,
  label: {
    fr: d ? `${w} × ${h} × ${d} cm` : `${w} × ${h} cm`,
    ar: d ? `${w} × ${h} × ${d} سم` : `${w} × ${h} سم`,
  },
  priceAdjustment: adj,
  sortOrder: i + 1,
  active: true,
}));

/* ==========================================================================
   Product specs
   ========================================================================== */

interface ProductSpec {
  slug: string;
  category: string;
  name: { fr: string; ar: string };
  short: { fr: string; ar: string };
  description: { fr: string; ar: string };
  craft: { fr: string; ar: string };
  basePrice: number;
  sizes: string[];
  colors: string[];
  materials: string[];
  featured?: boolean;
  madeToOrder?: boolean;
  /** [sizeKey, colorKey] pairs that are not offered at all. */
  excluded?: [string, string][];
  /** [sizeKey, colorKey] pairs offered but currently out of stock. */
  outOfStock?: [string, string][];
  createdAt: string;
}

const specs: ProductSpec[] = [
  {
    slug: "eclipse",
    category: "cat-tables-basses",
    name: { fr: "Éclipse", ar: "إكليبس" },
    short: {
      fr: "Table basse ronde, plateau plein sur socle décalé.",
      ar: "طاولة منخفضة مستديرة بسطح مصمت على قاعدة مُزاحة.",
    },
    description: {
      fr: "Un disque posé légèrement hors axe de son socle. Le décalage crée une ombre portée qui change avec la lumière du jour, et allège une pièce par ailleurs massive. Le chant est adouci sur douze millimètres pour que la main y trouve une transition, pas une arête.",
      ar: "قرصٌ يستقرّ بانحرافٍ طفيف عن محور قاعدته. يخلق هذا الانزياح ظلًّا يتبدّل مع ضوء النهار، ويخفّف من كتلةٍ هي في الأصل ثقيلة. حُنيَت الحافة على عمق اثني عشر مليمترًا لتجد اليد انتقالًا لا حدًّا حادًّا.",
    },
    craft: {
      fr: "Le plateau est massif, jamais plaqué. Le socle est monté à l'atelier de Sousse par assemblage traversant, sans vis apparente.",
      ar: "السطح مصمت لا مُغشّى. تُركَّب القاعدة في ورشة سوسة بتجميعٍ نافذ، دون براغٍ ظاهرة.",
    },
    basePrice: TND(480),
    sizes: ["30x30", "50x50", "70x70", "90x90"],
    colors: ["ivoire", "sable", "noir", "noyer"],
    materials: ["mat-chene", "mat-noyer"],
    featured: true,
    excluded: [["30x30", "noyer"]],
    outOfStock: [["70x70", "noir"]],
    createdAt: "2025-03-02T09:00:00.000Z",
  },
  {
    slug: "atelier",
    category: "cat-plateaux",
    name: { fr: "Atelier", ar: "أتوليه" },
    short: {
      fr: "Plateau seul, découpé à la dimension.",
      ar: "سطح مفرد، يُقصّ حسب المقاس.",
    },
    description: {
      fr: "Un plan à poser sur des tréteaux, un caisson ou un piètement existant. Nous le livrons chanfreiné sur les quatre chants et prêt à recevoir sa finition. C'est la pièce la plus simple du catalogue, et celle que l'on nous demande le plus souvent en dimensions libres.",
      ar: "لوحٌ يوضع على حوامل أو خزانة أو قاعدة موجودة. يُسلَّم مشطوف الحواف الأربع وجاهزًا لتشطيبه. هو أبسط قطعة في المجموعة، وأكثر ما يُطلب بمقاسات حرّة.",
    },
    craft: {
      fr: "Chêne lamellé-collé sur trois plis ou marbre de 20 mm. Découpe numérique, ponçage manuel jusqu'au grain 240.",
      ar: "بلوط ملصَّق ثلاثي الطبقات أو رخام بسماكة 20 مم. قصٌّ رقمي وصنفرة يدوية حتى درجة 240.",
    },
    basePrice: TND(260),
    sizes: ["50x50", "70x70", "90x90", "120x60", "160x90"],
    colors: ["chene", "marbre", "beton", "noir"],
    materials: ["mat-chene", "mat-marbre", "mat-beton"],
    featured: true,
    excluded: [
      ["160x90", "marbre"],
      ["120x60", "marbre"],
    ],
    outOfStock: [["90x90", "beton"]],
    createdAt: "2025-02-18T09:00:00.000Z",
  },
  {
    slug: "ligne",
    category: "cat-rangements",
    name: { fr: "Ligne", ar: "لين" },
    short: {
      fr: "Buffet bas trois portes, socle en retrait.",
      ar: "خزانة منخفضة بثلاثة أبواب على قاعدة غائرة.",
    },
    description: {
      fr: "Le socle est volontairement plus étroit que le caisson : posé au sol, le meuble paraît flotter de quelques centimètres. Trois portes sans poignée, ouverture par pression. À l'intérieur, une tablette réglable par travée.",
      ar: "القاعدة أضيق من الجسم عمدًا، فيبدو الأثاث حين يستقرّ على الأرض طافيًا ببضعة سنتيمترات. ثلاثة أبواب بلا مقابض تُفتح بالضغط، وداخل كلِّ فتحة رفٌّ قابل للتعديل.",
    },
    craft: {
      fr: "Caisson en panneau de particules haute densité plaqué, chants massifs collés. Charnières à fermeture amortie.",
      ar: "الجسم من ألواح عالية الكثافة مُغشّاة بحواف خشب صلب ملصقة، ومفصلات ذات إغلاق مُخمَّد.",
    },
    basePrice: TND(1890),
    sizes: ["180x45", "220x45"],
    colors: ["noyer", "ivoire", "noir"],
    materials: ["mat-noyer", "mat-chene"],
    featured: true,
    outOfStock: [["220x45", "noyer"]],
    createdAt: "2025-01-28T09:00:00.000Z",
  },
  {
    slug: "horizon",
    category: "cat-canapes",
    name: { fr: "Horizon", ar: "أوريزون" },
    short: {
      fr: "Canapé bas modulaire, assise profonde.",
      ar: "أريكة منخفضة معيارية بجلسة عميقة.",
    },
    description: {
      fr: "Une assise de 62 cm de profondeur, plus basse que la moyenne, conçue pour les pièces à vivre où l'on reste. Les coussins de dossier sont indépendants et se déplacent le long du module. Housses entièrement déhoussables.",
      ar: "جلسة بعمق 62 سم، أخفض من المعتاد، صُمّمت لغرف المعيشة التي يُمكث فيها طويلًا. وسائد الظهر مستقلة تتحرّك على امتداد الوحدة، والأغطية قابلة للنزع بالكامل.",
    },
    craft: {
      fr: "Structure en hêtre massif, sangles élastiques croisées, mousse haute résilience 35 kg/m³ enveloppée de ouate.",
      ar: "هيكل من خشب الزان الصلب وأحزمة مطاطية متقاطعة، وإسفنج عالي المرونة 35 كغ/م³ مغلَّف بطبقة قطنية.",
    },
    basePrice: TND(4200),
    sizes: ["210x95", "260x95"],
    colors: ["lin", "sable", "argile", "sauge"],
    materials: ["mat-lin"],
    featured: true,
    madeToOrder: true,
    excluded: [["260x95", "argile"]],
    createdAt: "2025-04-11T09:00:00.000Z",
  },
  {
    slug: "forma",
    category: "cat-decoration",
    name: { fr: "Forma", ar: "فورما" },
    short: {
      fr: "Volume sculpté, sphère sur colonne tronquée.",
      ar: "كتلة منحوتة: كرة فوق عمود مبتور.",
    },
    description: {
      fr: "Un exercice de proportion : la sphère pèse exactement ce que la colonne peut porter visuellement. Posé sur un buffet ou une cheminée, l'objet occupe l'espace sans le remplir.",
      ar: "تمرينٌ في التناسب: تزن الكرة تمامًا ما يستطيع العمود حمله بصريًا. حين يوضع على خزانة أو رفّ مدفأة، يشغل المكان دون أن يملأه.",
    },
    craft: {
      fr: "Tourné dans la masse puis poncé à l'eau. En laiton, la pièce est laissée brute et se patine.",
      ar: "يُخرط من كتلة واحدة ثم يُصنفر بالماء. في النحاس تُترك القطعة خامًا لتكتسب باتيناها.",
    },
    basePrice: TND(340),
    sizes: ["24x24", "18x18"],
    colors: ["laiton", "marbre", "noir", "travertin"],
    materials: ["mat-laiton", "mat-marbre", "mat-travertin"],
    featured: true,
    outOfStock: [["24x24", "marbre"]],
    createdAt: "2025-05-06T09:00:00.000Z",
  },
  {
    slug: "meridien",
    category: "cat-tables",
    name: { fr: "Méridien", ar: "ميريديان" },
    short: {
      fr: "Table de repas, plateau massif sur piètements lames.",
      ar: "طاولة طعام بسطح مصمت على قوائم شفرية.",
    },
    description: {
      fr: "Les deux piètements sont des lames pleines de 40 mm, placées en retrait de 25 cm pour libérer les places en bout. Le plateau est d'une seule venue jusqu'à 240 cm.",
      ar: "القائمتان شفرتان مصمتتان بسماكة 40 مم، مُزاحتان 25 سم إلى الداخل لتحرير مقاعد الطرفين. السطح قطعة واحدة حتى 240 سم.",
    },
    craft: {
      fr: "Plateau en chêne massif abouté, assemblé à plat joint et huilé en trois passes.",
      ar: "سطح من بلوط صلب موصول، مُجمَّع بوصلٍ مستوٍ ومُزيَّت على ثلاث مراحل.",
    },
    basePrice: TND(3400),
    sizes: ["160x90", "200x100", "240x100"],
    colors: ["chene", "noyer", "marbre"],
    materials: ["mat-chene", "mat-noyer", "mat-marbre"],
    featured: true,
    excluded: [["240x100", "marbre"]],
    outOfStock: [["200x100", "noyer"]],
    createdAt: "2025-02-02T09:00:00.000Z",
  },
  {
    slug: "cadre",
    category: "cat-rangements",
    name: { fr: "Cadre", ar: "كادر" },
    short: {
      fr: "Étagère murale, trois plans en porte-à-faux.",
      ar: "رفوف جدارية: ثلاثة ألواح ناتئة.",
    },
    description: {
      fr: "Trois tablettes fixées par équerres traversantes invisibles. L'épaisseur est ramenée à 22 mm sur le chant avant pour que la ligne reste fine vue de face.",
      ar: "ثلاثة ألواح مثبتة بزوايا نافذة غير مرئية. خُفّضت السماكة إلى 22 مم عند الحافة الأمامية ليبقى الخط رفيعًا في المنظر الأمامي.",
    },
    craft: {
      fr: "Chêne massif ou laqué mat. Fixations acier fournies, adaptées aux murs pleins.",
      ar: "بلوط صلب أو دهان مطفأ. تُرفَق تثبيتات فولاذية مناسبة للجدران المصمتة.",
    },
    basePrice: TND(390),
    sizes: ["100x35", "140x35"],
    colors: ["chene", "noir", "ivoire"],
    materials: ["mat-chene"],
    createdAt: "2025-03-19T09:00:00.000Z",
  },
  {
    slug: "galet",
    category: "cat-assises",
    name: { fr: "Galet", ar: "غاليه" },
    short: {
      fr: "Pouf bas, assise pleine en lin lavé.",
      ar: "مقعد منخفض مصمت بغطاء من الكتان المغسول.",
    },
    description: {
      fr: "Une assise d'appoint qui se déplace d'une pièce à l'autre. La couture haute est apparente et fait tout le dessin de l'objet.",
      ar: "مقعد إضافي ينتقل من غرفة إلى أخرى. الدرزة العلوية ظاهرة، وهي وحدها ما يرسم القطعة.",
    },
    craft: {
      fr: "Garnissage en mousse et fibre, housse déhoussable fermée par une glissière dissimulée.",
      ar: "حشوة من الإسفنج والألياف، وغطاء قابل للنزع يُغلق بسحّاب مخفي.",
    },
    basePrice: TND(420),
    sizes: ["60x60", "80x80", "45x45"],
    colors: ["lin", "argile", "sauge", "sable"],
    materials: ["mat-lin"],
    outOfStock: [["80x80", "sauge"]],
    createdAt: "2025-04-24T09:00:00.000Z",
  },
  {
    slug: "onde",
    category: "cat-tables",
    name: { fr: "Onde", ar: "أوند" },
    short: {
      fr: "Console fine, tablette basse en traverse.",
      ar: "كونسول رفيع برفٍّ سفلي عارض.",
    },
    description: {
      fr: "Profondeur réduite à 35 cm pour les entrées et les couloirs. La traverse basse rigidifie l'ensemble et sert de dépose.",
      ar: "عمقٌ مخفَّض إلى 35 سم يناسب المداخل والممرات. العارضة السفلية تشدّ البنية وتصلح للوضع عليها.",
    },
    craft: {
      fr: "Piètement en acier laqué 20 × 20 mm, plateau pierre ou bois selon la finition.",
      ar: "قاعدة من الفولاذ المطلي 20 × 20 مم، وسطح من الحجر أو الخشب حسب التشطيب.",
    },
    basePrice: TND(1150),
    sizes: ["100x35", "140x35"],
    colors: ["travertin", "chene", "noir"],
    materials: ["mat-travertin", "mat-chene"],
    excluded: [["140x35", "travertin"]],
    createdAt: "2025-03-08T09:00:00.000Z",
  },
  {
    slug: "sablier",
    category: "cat-decoration",
    name: { fr: "Sablier", ar: "سابلييه" },
    short: {
      fr: "Vase tourné, col resserré.",
      ar: "مزهرية مخروطة بعنق ضيّق.",
    },
    description: {
      fr: "Une silhouette pleine qui se referme brusquement au col. Se tient aussi bien vide que garni : la forme suffit.",
      ar: "قوامٌ ممتلئ ينغلق فجأة عند العنق. يقف فارغًا كما يقف ممتلئًا؛ الشكل وحده يكفي.",
    },
    craft: {
      fr: "Tourné en terre puis émaillé, ou taillé dans le travertin selon la finition retenue.",
      ar: "يُخرط من الطين ثم يُطلى، أو يُنحت من الترافرتين حسب التشطيب المختار.",
    },
    basePrice: TND(210),
    sizes: ["18x18", "12x12"],
    colors: ["travertin", "laiton", "marbre"],
    materials: ["mat-travertin", "mat-laiton", "mat-argile"],
    createdAt: "2025-05-20T09:00:00.000Z",
  },
  {
    slug: "commode",
    category: "cat-tiroirs",
    name: { fr: "Volume", ar: "فولوم" },
    short: {
      fr: "Commode quatre tiroirs, façades pleines.",
      ar: "خزانة بأربعة أدراج وواجهات مصمتة.",
    },
    description: {
      fr: "Quatre tiroirs de hauteur égale, sans poignée, ouverts par une gorge usinée sous chaque façade. Les coulisses sortent en totalité.",
      ar: "أربعة أدراج متساوية الارتفاع، بلا مقابض، تُفتح عبر مجرى محفور أسفل كل واجهة. المجاري تخرج بكامل طولها.",
    },
    craft: {
      fr: "Tiroirs montés à queues d'aronde, fond en contreplaqué de bouleau, coulisses à sortie totale et fermeture douce.",
      ar: "أدراج مركّبة بوصلات ذيل الحمامة، وقاع من خشب البتولا المعاكس، ومجارٍ كاملة الخروج ناعمة الإغلاق.",
    },
    basePrice: TND(2250),
    sizes: ["90x45", "120x45"],
    colors: ["noyer", "ivoire", "chene"],
    materials: ["mat-noyer", "mat-chene"],
    outOfStock: [["120x45", "ivoire"]],
    createdAt: "2025-01-22T09:00:00.000Z",
  },
  {
    slug: "fil",
    category: "cat-accessoires",
    name: { fr: "Fil", ar: "فيل" },
    short: {
      fr: "Patère murale en laiton massif.",
      ar: "معلاق جداري من النحاس الصلب.",
    },
    description: {
      fr: "Une tige unique, cintrée à froid, fixée par une platine de 35 mm. Vendue à l'unité pour composer une ligne à la longueur voulue.",
      ar: "قضيب واحد يُثنى على البارد ويُثبَّت بصفيحة قطرها 35 مم. يُباع بالقطعة لتأليف خطٍّ بالطول المرغوب.",
    },
    craft: {
      fr: "Laiton plein de 8 mm, brossé puis dégraissé. Vis et chevilles laiton fournies.",
      ar: "نحاس مصمت بقطر 8 مم، مفروش ومنزوع الدهون. تُرفق براغٍ وخوابير من النحاس.",
    },
    basePrice: TND(95),
    sizes: ["12x12"],
    colors: ["laiton", "noir"],
    materials: ["mat-laiton"],
    createdAt: "2025-06-02T09:00:00.000Z",
  },
];

/* ==========================================================================
   Expansion — specs → products / images / variants
   ========================================================================== */

const products: Product[] = [];
const productImages: ProductImage[] = [];
const productVariants: ProductVariant[] = [];

const sizeById = new Map(sizes.map((s) => [s.id, s]));

for (const spec of specs) {
  const productId = `prod-${spec.slug}`;

  products.push({
    id: productId,
    slug: spec.slug,
    categoryId: spec.category,
    name: spec.name,
    shortDescription: spec.short,
    description: spec.description,
    craft: spec.craft,
    basePrice: spec.basePrice,
    materialIds: spec.materials,
    featured: spec.featured ?? false,
    active: true,
    madeToOrder: spec.madeToOrder ?? false,
    createdAt: spec.createdAt,
    updatedAt: NOW,
  });

  /* --- Images: one per colourway, then the detail and room shots --------- */
  spec.colors.forEach((colorKey, i) => {
    productImages.push({
      id: `img-${spec.slug}-${colorKey}`,
      productId,
      url: `/images/products/${spec.slug}-${colorKey}.svg`,
      alt: {
        fr: `${spec.name.fr} — finition ${
          colors.find((c) => c.slug === colorKey)?.name.fr ?? colorKey
        }`,
        ar: `${spec.name.ar} — تشطيب ${
          colors.find((c) => c.slug === colorKey)?.name.ar ?? colorKey
        }`,
      },
      colorId: `col-${colorKey}`,
      sortOrder: i + 1,
    });
  });

  productImages.push(
    {
      id: `img-${spec.slug}-scene`,
      productId,
      url: `/images/products/${spec.slug}-scene.svg`,
      alt: {
        fr: `${spec.name.fr} en situation`,
        ar: `${spec.name.ar} في مكانها`,
      },
      colorId: null,
      sortOrder: 50,
    },
    {
      id: `img-${spec.slug}-detail`,
      productId,
      url: `/images/products/${spec.slug}-detail.svg`,
      alt: {
        fr: `${spec.name.fr} — détail de matière`,
        ar: `${spec.name.ar} — تفصيل المادة`,
      },
      colorId: null,
      sortOrder: 51,
    },
  );

  /* --- Variants: the size × colour matrix, minus the declared gaps ------- */
  const excluded = new Set((spec.excluded ?? []).map(([s, c]) => `${s}|${c}`));
  const oos = new Set((spec.outOfStock ?? []).map(([s, c]) => `${s}|${c}`));

  for (const sizeKey of spec.sizes) {
    const size = sizeById.get(`size-${sizeKey}`);
    if (!size) throw new Error(`seed: unknown size ${sizeKey} on ${spec.slug}`);

    for (const colorKey of spec.colors) {
      const pair = `${sizeKey}|${colorKey}`;
      if (excluded.has(pair)) continue; // combination is not offered

      const outOfStock = oos.has(pair);
      productVariants.push({
        id: `var-${spec.slug}-${sizeKey}-${colorKey}`,
        productId,
        sizeId: size.id,
        colorId: `col-${colorKey}`,
        sku: `DP-${spec.slug.slice(0, 3).toUpperCase()}-${sizeKey.replace("x", "")}-${colorKey
          .slice(0, 3)
          .toUpperCase()}`,
        price:
          spec.basePrice + size.priceAdjustment + (COLOR_SURCHARGE[colorKey] ?? 0),
        stock: outOfStock ? 0 : 3 + ((sizeKey.length + colorKey.length) % 9),
        available: !outOfStock,
        image: `/images/products/${spec.slug}-${colorKey}.svg`,
      });
    }
  }
}

export { products, productImages, productVariants };

/* ==========================================================================
   Demo customer — lets the account flow be exercised without registering.
   Password: "demo1234" (scrypt digest generated by src/server/auth/password.ts)
   ========================================================================== */

export const demoCustomer = {
  id: "cus-demo",
  email: "client@dariplus.tn",
  firstName: "Leïla",
  lastName: "Ben Amor",
  phone: "+216 71 000 000",
  createdAt: NOW,
  updatedAt: NOW,
};
