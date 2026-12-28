/**
 * Kurallı planlayıcının açıklama metinleri: kullanıcının hedefi, deneyimi, ortamı ve
 * seçtiği bölüme göre şablondan kurulur. Sayı (set, kalori, gram) yazılmaz; kullanıcı
 * onları ekranda görür.
 */

import { SOFT_CONDITIONS, softStyle, type SoftCondition, type SoftStyle } from "../training/soft-exercises";

export type ExplainProfile = {
  goal: string;
  experience: string;
  trainingEnv: string;
  daysPerWeek: number;
  split: string;
  limitations: readonly string[];
  /** Haftada gelen günlerin türleri, sırasıyla (ör. push, pull, legs, push) */
  dayKeys: readonly string[];
  dietPrefs?: readonly string[];
  mealsPerDay?: number;
};

const SPLIT_NAME: Record<string, string> = {
  FULL_BODY: "Full Body",
  UPPER_LOWER: "Upper / Lower",
  PPL: "Push / Pull / Legs",
  BRO_SPLIT: "bölgesel (Bro Split)",
};

const SPLIT_WHY: Record<string, string> = {
  FULL_BODY: "Her antrenmanda tüm vücudu çalıştırdığın için her kas haftada birkaç kez uyarılır. Az gün ayırabilen ya da yeni başlayan biri için en verimli düzen budur.",
  UPPER_LOWER: "Üst ve alt vücudu ayrı günlerde çalıştırdığın için her bölgeye haftada iki kez, yeterli dinlenmeyle yüklenebilirsin.",
  PPL: "İtiş, çekiş ve bacak günlerine ayrılan bu düzende her gün birbiriyle uyumlu kaslar birlikte çalışır, böylece seans başına daha çok hacim yapabilirsin.",
  BRO_SPLIT: "Her gün bir bölgeye odaklandığın için o bölgeye seans içinde bol çeşitle yüklenebilirsin.",
};

const DAY_DESCRIPTION: Record<string, string> = {
  upper: "üst vücut (göğüs, sırt, omuz ve kollar)",
  lower: "alt vücut (ön ve arka bacak, kalça, baldır)",
  push: "itiş (göğüs, omuz ve arka kol)",
  pull: "çekiş (sırt ve pazu)",
  legs: "bacak (ön ve arka bacak, kalça, baldır)",
  full_body_a: "tüm vücut, squat ve göğüs pres ağırlıklı",
  full_body_b: "tüm vücut, kalça menteşesi ve kürek ağırlıklı",
  chest: "göğüs ve arka kol",
  back: "sırt",
  shoulders: "omuz",
  arms: "kollar (pazu ve arka kol)",
  core: "karın ve bel",
};

/** Kısıt nedeniyle günün öne çıkan hareketi programdan çıktıysa tanım ona göre değişir */
const LIMITED_DAY_DESCRIPTION: Record<string, Record<string, string>> = {
  KNEE: { full_body_a: "tüm vücut, göğüs ve sırt ağırlıklı" },
  BACK: { full_body_b: "tüm vücut, arka bacak ve kürek ağırlıklı" },
};

/** Ekipmansız ortamda dizi zorlamadan ön bacağı çalıştıran, tekrarla yapılan hareket yok */
const noQuadExercise = (p: Pick<ExplainProfile, "trainingEnv" | "limitations">) =>
  p.trainingEnv === "BODYWEIGHT" && p.limitations.includes("KNEE");

const ENV_PHRASE: Record<string, string> = {
  GYM: "spor salonundaki makine, barbell ve dambıllarla",
  HOME: "evdeki dambıl ve direnç bandı gibi temel ekipmanla",
  BODYWEIGHT: "yalnızca vücut ağırlığınla",
};

const EXPERIENCE_PHRASE: Record<string, string> = {
  BEGINNER: "Yeni başladığın için hareketler öğrenmesi kolay, dengeli ve kontrollü olanlardan seçildi.",
  INTERMEDIATE: "Orta seviyede olduğun için temel bileşik hareketlerin yanında farklı açılardan çalıştıran varyasyonlar da var.",
  ADVANCED: "İleri seviyede olduğun için programda daha fazla hareket ve daha zorlayıcı varyasyonlar bulunuyor.",
};

const GOAL_TRAINING: Record<string, string> = {
  LOSE: "Hedefin kilo vermek olduğu için antrenmanlar kasını korumaya odaklanıyor. Yağ kaybını asıl sağlayan, beslenmedeki kalori açığı.",
  MAINTAIN: "Hedefin kilonu korumak olduğu için program gücünü ve formunu geliştirmeye odaklanıyor.",
  MUSCLE: "Hedefin kas kazanmak olduğu için program, kası büyütmeye uygun tekrar aralıkları ve yeterli hacimle kuruldu.",
  GAIN: "Hedefin kilo almak olduğu için program, büyük bileşik hareketlere ve zamanla ağırlığı artırmaya odaklanıyor.",
};

const GOAL_NUTRITION: Record<string, string> = {
  LOSE: "Günlük kalorin, harcadığından biraz az olacak şekilde ayarlandı. Bu küçük açık zamanla yağ kaybını sağlar. Proteini yüksek tutmak, kilo verirken kasını korumana yardım eder.",
  MAINTAIN: "Günlük kalorin, harcadığın kadar olacak şekilde ayarlandı. Böylece kilon sabit kalırken antrenmanlarından verim alırsın.",
  MUSCLE: "Günlük kalorin kas yapımını destekleyecek kadar, ama yağlanmayı artırmayacak ölçüde ayarlandı. Yeterli protein, antrenmanda zorlanan kasların onarılıp büyümesi için şart.",
  GAIN: "Günlük kalorin, harcadığından biraz fazla olacak şekilde ayarlandı. Bu fazla, kilo almanın temelidir. Sağlıklı ve kalorisi yoğun besinler, çok fazla yemek zorunda kalmadan hedefe ulaşmanı kolaylaştırır.",
};

const LIMITATION_PHRASE: Record<string, string> = {
  GENTLE: "Hafif tempo seçtiğin için seanslar daha kısa, hareketler daha sade ve dinlenmeler daha uzun.",
  BACK: "Bel hassasiyetin nedeniyle beli zorlayan hareketler çıkarıldı, destekli ve dengeli varyasyonlar tercih edildi.",
  KNEE: "Diz hassasiyetin nedeniyle dizi zorlayan hareketler çıkarıldı, kontrollü varyasyonlar tercih edildi.",
  SHOULDER: "Omuz hassasiyetin nedeniyle omzu zorlayan hareketler çıkarıldı, destekli varyasyonlar tercih edildi.",
};

const baseKey = (key: string) => key.replace(/_[ab]$/, "");

export function workoutExplanation(p: ExplainProfile): string {
  const splitName = SPLIT_NAME[p.split] ?? p.split;
  const para1 = [
    `Haftada ${p.daysPerWeek} gün antrenman yapabildiğin için programın ${splitName} düzeninde kuruldu.`,
    SPLIT_WHY[p.split] ?? "",
    GOAL_TRAINING[p.goal] ?? "",
  ].filter(Boolean).join(" ");

  const week = p.dayKeys.slice(0, p.daysPerWeek).map((k) => p.limitations.map((l) => LIMITED_DAY_DESCRIPTION[l]?.[k]).find(Boolean) ?? DAY_DESCRIPTION[k] ?? DAY_DESCRIPTION[baseKey(k)] ?? k);
  const dayList = week.map((d, i) => `${i + 1}. gün ${d}`).join(", ");
  const rotates = p.dayKeys.length > p.daysPerWeek;
  const para2 = [
    `Haftanın düzeni şöyle: ${dayList}.`,
    rotates ? "Bölüm haftaya tam oturmadığı için fazladan gelen gün haftadan haftaya sırayla değişir. Aynı türdeki ikinci gün farklı hareketlerle kurulur." : "",
    `Hareketler ${ENV_PHRASE[p.trainingEnv] ?? "mevcut ekipmanınla"} yapılabilecek şekilde seçildi. Her günde önce büyük bileşik hareketler, sonra izole hareketler gelir.`,
    EXPERIENCE_PHRASE[p.experience] ?? "",
    ...p.limitations.map((l) => LIMITATION_PHRASE[l] ?? ""),
    noQuadExercise(p) ? "Ekipman kullanmadan ön bacağı dizini zorlamadan çalıştıran uygun bir hareket olmadığı için bacak çalışması arka bacak, kalça ve baldıra odaklanıyor." : "",
  ].filter(Boolean).join(" ");

  const para3 = [
    "Antrenman günlerinin arasında dinlenmek ve iyi uyumak, kasların toparlanması için antrenman kadar önemli.",
    "Bir hareketin tüm setlerini tekrar aralığının üstüne çıkarak rahatça tamamladığında, bir sonraki seansta ağırlığı biraz artır.",
    "Bir hareket sana uymazsa yanındaki değiştir düğmesiyle benzeriyle değiştirebilirsin. Ağrı hissedersen o hareketi bırak.",
  ].join(" ");

  return [para1, para2, para3].join("\n\n");
}

const SOFT_INTRO: Record<SoftStyle, string> = {
  SOFT_HOME: "Spor salonu hareketi istemediğin için programın evde, günlük işlerinin arasında yapabileceğin hafif hareketlerden kuruldu.",
  SOFT_SENIOR: "Programın ileri yaşa uygun kuruldu: hareketler sandalyeye ya da tezgâha tutunarak yapılır, yere yatman gerekmez. Amaç bacak gücünü ve dengeni koruyup günlük hareketlerini kolaylaştırmak.",
  SOFT_CARE: "Programın belirttiğin durumlara göre kuruldu. O bölgeyi zorlayabilecek hareketler listeye hiç girmedi.",
};

const SOFT_CONDITION_PHRASE: Record<SoftCondition, string> = {
  LUMBAR_DISC: "Belin için öne eğilme ve bükülme isteyen hareketler çıkarıldı.",
  NECK_DISC: "Boynun için baş üstü hareketler ve boyun esnetmeleri çıkarıldı.",
  KNEE: "Dizlerin için çömelme, sandalyeden kalkma ve diz üstünde durma çıkarıldı.",
  HIP: "Kalçan için derin bükülme ve yana açma isteyen yer hareketleri çıkarıldı.",
  SHOULDER: "Omzun için kola yük bindiren hareketler çıkarıldı.",
  BALANCE: "Dengen için tek ayak üstünde durulan ve yürünen hareketler çıkarıldı, çoğu hareket oturarak yapılıyor.",
  OSTEOPOROSIS: "Kemik erimesi nedeniyle omurgayı öne büken hareketler ve düşme riski olanlar çıkarıldı.",
  NO_FLOOR: "Yere yatılan hareket yok.",
};

/** Hafif ev programının açıklaması */
export function softWorkoutExplanation(p: Pick<ExplainProfile, "limitations" | "daysPerWeek">): string {
  const style = softStyle(p.limitations) ?? "SOFT_HOME";
  const para1 = [
    SOFT_INTRO[style],
    `Haftada ${p.daysPerWeek} gün, ağırlık ya da alet kullanmadan. Sandalye, duvar ve tezgâh yeterli.`,
    ...SOFT_CONDITIONS.filter((c) => p.limitations.includes(c)).map((c) => SOFT_CONDITION_PHRASE[c]),
  ].join(" ");
  const para2 = "İki tür gün sırayla gelir: güç ve denge günü ile duruş ve karın günü. Her gün oturarak ya da ayakta kısa bir ısınmayla başlar, esneme ya da nefesle biter. Tutman gereken süreler hareketin adımlarında yazar. Nefesini hiçbir harekette tutma.";
  const para3 = "Hareketler kolay geldiğinde önce tekrarı artır. Ağrı, uyuşma, baş dönmesi, göğüs ağrısı ya da nefes darlığı olursa hemen bırak ve doktoruna başvur. Bu program tedavi ya da fizik tedavi yerine geçmez. Fıtık gibi bir tanın varsa ya da yakın zamanda ameliyat olduysan başlamadan önce doktoruna ya da fizyoterapistine göster.";
  return [para1, para2, para3].join("\n\n");
}

const PREF_PHRASE: Record<string, string> = {
  VEGETARIAN: "vejetaryen",
  VEGAN: "vegan",
  PESCATARIAN: "pesketaryen",
  LACTOSE_FREE: "laktozsuz",
  GLUTEN_FREE: "glutensiz",
  LOW_FODMAP: "düşük FODMAP",
  LOW_CARB: "düşük karbonhidratlı",
};

/** Menülerin ortalama proteini hedefin bu oranının altındaysa kullanıcıya söylenir */
const PROTEIN_NOTE_SHARE = 0.9;

/** Protein hedefi tutmuyorsa bunu ve farkın nasıl kapanacağını söyleyen paragraf; tutuyorsa null */
export function proteinNote(menuProteins: readonly number[], targetG: number, dietPrefs: readonly string[]): string | null {
  const average = menuProteins.reduce((a, b) => a + b, 0) / menuProteins.length;
  if (menuProteins.length === 0 || average >= targetG * PROTEIN_NOTE_SHARE) return null;
  const vegan = dietPrefs.includes("VEGAN");
  const lowCarb = dietPrefs.includes("LOW_CARB");
  const sources = vegan ? `tofu, ${lowCarb ? "" : "soya kıyması, "}edamame${lowCarb ? " ve soya yoğurdu" : " ve baklagil"}` : `${dietPrefs.includes("VEGETARIAN") ? "yumurta, lor peyniri" : "et, balık, yumurta"}${lowCarb ? " ve yoğurt" : ", yoğurt ve baklagil"}`;
  return [
    `Protein hakkında bir not: örnek menüler günde ortalama ${Math.round(average)} g protein veriyor, hedefin ise ${Math.round(targetG)} g.`,
    vegan ? "Yalnızca bitkisel besinlerle hem kaloriyi hem proteini tam tutturmak zor, bu yüzden menülere soya ürünleri ve baklagil ağırlıklı eklendi." : "",
    `Aradaki farkı ${sources} porsiyonlarını ${lowCarb ? "artırıp kuruyemişi" : "artırıp ekmek ya da pilavı"} azaltarak küçültebilirsin.`,
  ].filter(Boolean).join(" ");
}

/** Menülerin ortalama kalorisi hedefin bu oranının altındaysa kullanıcıya söylenir */
const KCAL_NOTE_SHARE = 0.95;

/** Çok daralan tercihlerde menüler kalori hedefine yetişmiyorsa bunu gerçek rakamlarla söyleyen paragraf; yetişiyorsa null */
export function kcalNote(menuKcals: readonly number[], targetKcal: number): string | null {
  const average = menuKcals.reduce((a, b) => a + b, 0) / menuKcals.length;
  if (menuKcals.length === 0 || average >= targetKcal * KCAL_NOTE_SHARE) return null;
  return `Kalori hakkında bir not: seçtiğin tercihlere uyan besinler sınırlı olduğu için örnek menüler günde ortalama ${Math.round(average)} kcal veriyor, hedefin ise ${Math.round(targetKcal)} kcal. Aradaki farkı porsiyonları büyüterek ya da ara öğüne sana uygun bir besin ekleyerek kapatabilirsin.`;
}

export function dietExplanation(p: Pick<ExplainProfile, "goal" | "dietPrefs" | "mealsPerDay">): string {
  const prefs = (p.dietPrefs ?? []).map((d) => PREF_PHRASE[d]).filter(Boolean);
  const meals = p.mealsPerDay ?? 4;
  const lowCarb = p.dietPrefs?.includes("LOW_CARB") ?? false;
  const para1 = [
    GOAL_NUTRITION[p.goal] ?? "",
    prefs.length > 0 ? `Menülerde yalnızca ${prefs.join(", ")} beslenmene uygun besinler kullanıldı.` : "",
    `Gününü ${meals} öğüne böldük: üç ana öğün ve ${meals - 3 === 1 ? "bir" : meals - 3 === 2 ? "iki" : "üç"} ara öğün. Protein kaynakları öğünlere yayıldı. Böylece gün boyunca tok kalırsın ve kasların düzenli beslenir.`,
  ].filter(Boolean).join(" ");

  const para2 = [
    `Ara öğünler, ana öğünler arasında acıkıp aşırı yemeni önler. ${lowCarb ? "Kuruyemiş" : "Meyve, kuruyemiş"} ve yoğurt gibi pratik seçeneklerden oluşur.`,
    `Menüleri günlere göre karıştırabilir, ${lowCarb ? "ana yemek, salata" : "çorba, ana yemek, meyve"} gibi her başlığın altındaki listeden beğendiğini seçebilirsin.`,
    "Gün içinde bol su içmeyi ve yoğun günler için yemeklerini önceden hazırlamayı unutma.",
  ].join(" ");

  return [para1, para2].join("\n\n");
}
