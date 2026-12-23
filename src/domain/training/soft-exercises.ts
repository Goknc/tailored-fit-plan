/**
 * Hafif ev programının hareket havuzu: spor salonu hareketi istemeyen ya da yapamayan kişiler için
 * sandalye, duvar, mutfak tezgâhı ve yerde yapılan, ekipmansız hareketler. Klasik programla ortak
 * hareket yoktur; veritabanında "soft" kategorisinde durur, klasik seçim bu kategoriye bakmaz.
 *
 * `avoid` listesi temkinlidir: şüpheli olan hareket o durumda hiç önerilmez.
 */

/** Veritabanındaki kategori; adları ve adımları Türkçedir */
export const SOFT_CATEGORY = "soft";

/** Program tarzı; hiçbiri seçili değilse klasik antrenman */
export const SOFT_STYLES = ["SOFT_HOME", "SOFT_SENIOR", "SOFT_CARE"] as const;
export type SoftStyle = (typeof SOFT_STYLES)[number];

/** Hafif programda sorulan durumlar */
export const SOFT_CONDITIONS = [
  "LUMBAR_DISC",
  "NECK_DISC",
  "KNEE",
  "HIP",
  "SHOULDER",
  "BALANCE",
  "OSTEOPOROSIS",
  "NO_FLOOR",
] as const;
export type SoftCondition = (typeof SOFT_CONDITIONS)[number];

export type SoftSlot = "warm" | "legs" | "hip" | "push" | "posture" | "core" | "balance" | "stretch";

export type SoftExercise = {
  /** Veritabanındaki externalId */
  id: string;
  nameEn: string;
  nameTr: string;
  slot: SoftSlot;
  /** Yere yatmak ya da diz çökmek gerekiyor mu? */
  floor?: true;
  avoid?: readonly SoftCondition[];
  /** Bu durumda özellikle öne çıkarılır */
  goodFor?: readonly SoftCondition[];
  /** Tekrar aralığı; süreli hareketlerde kaç kez tutulacağı (süre adımlarda yazar) */
  reps: readonly [number, number];
  /** Her tekrarda kaç saniye tutulacağı */
  hold?: string;
  /** Tekrar sayısı her bacak / kol / taraf için ayrı ayrıysa */
  each?: "leg" | "arm" | "side";
  /** Tekrarlar adım olarak sayılır (yürüyüş) */
  countsSteps?: true;
  primary: readonly string[];
  secondary?: readonly string[];
  steps: readonly string[];
  videoId: string;
};

export const SOFT_EXERCISES: readonly SoftExercise[] = [
  // ---------- Isınma ----------
  {
    id: "Soft_Seated_March", nameEn: "Seated March", nameTr: "Oturarak Yürüyüş", slot: "warm", reps: [16, 20], countsSteps: true,
    primary: ["quadriceps"], secondary: ["abdominals"], videoId: "xxf93bq9-vA",
    steps: ["Sağlam bir sandalyenin ön yarısına dik otur, ayakların yerde olsun.", "Bir dizini rahat ettiğin kadar kaldır, yavaşça indir.", "Diğer dizinle tekrarla; yürür gibi sırayla devam et.", "Her adım bir tekrar sayılır. Geriye yaslanma, nefesini tutma."],
  },
  {
    id: "Soft_Supported_March", nameEn: "Supported Standing March", nameTr: "Sandalyeye Tutunarak Yerinde Yürüyüş", slot: "warm", reps: [20, 30], countsSteps: true,
    avoid: ["BALANCE"], primary: ["quadriceps"], secondary: ["calves", "glutes"], videoId: "9Y-YJExTf1o",
    steps: ["Sandalyenin arkasına ya da tezgâha bir elinle tutun.", "Dik dur ve dizlerini sırayla alçak alçak kaldırarak yerinde yürü.", "Her adım bir tekrar sayılır.", "Konuşabilecek kadar rahat bir tempoda kal."],
  },
  {
    id: "Soft_Shoulder_Rolls", nameEn: "Shoulder Rolls", nameTr: "Omuz Çevirme", slot: "warm", reps: [8, 10],
    primary: ["traps"], secondary: ["shoulders"], videoId: "X7NtgY9kCCM",
    steps: ["Dik otur ya da ayakta dur, kollarını iki yana sal.", "Omuzlarını yavaşça yukarı, geriye ve aşağı doğru çevir.", "Hareketi küçük ve ağrısız tut, boynunu sıkma."],
  },
  {
    id: "Soft_Ankle_Pumps", nameEn: "Seated Ankle Pumps", nameTr: "Oturarak Ayak Bileği Hareketi", slot: "warm", reps: [10, 15],
    primary: ["calves"], videoId: "y-bnymGEb3Q",
    steps: ["Sandalyede dik otur.", "Önce parmak uçlarını kendine doğru çek, sonra topuklarını kaldırıp parmaklarına bas.", "Yavaş ve düzenli bir ritimle tekrarla."],
  },
  {
    id: "Soft_Arm_Circles", nameEn: "Small Arm Circles", nameTr: "Küçük Kol Çevirme", slot: "warm", reps: [8, 10],
    avoid: ["SHOULDER", "NECK_DISC"], primary: ["shoulders"], secondary: ["traps"], videoId: "KT5LiuKRaFk",
    steps: ["Dik otur ya da ayakta dur, kollarını yana, omuz hizasının biraz altına aç.", "Kollarınla küçük daireler çiz.", "Tekrarların yarısını öne, yarısını geriye yap.", "Omuzların kulaklarına doğru kalkmasın."],
  },
  {
    id: "Soft_Seated_Side_Tap", nameEn: "Seated Side Tap", nameTr: "Oturarak Yana Adım Dokundurma", slot: "warm", reps: [12, 16],
    goodFor: ["BALANCE"], primary: ["abductors"], secondary: ["quadriceps"], videoId: "2L-9o-bMZBo",
    steps: ["Sandalyede dik otur, ayakların yerde olsun.", "Bir ayağını yana uzatıp parmak ucunla yere dokun.", "Ayağını ortaya getir ve diğer ayakla tekrarla.", "Her dokunuş bir tekrar sayılır."],
  },

  // ---------- Bacak ----------
  {
    id: "Soft_Sit_To_Stand", nameEn: "Sit to Stand", nameTr: "Sandalyeden Kalkıp Oturma", slot: "legs", reps: [5, 10],
    avoid: ["KNEE"], primary: ["quadriceps"], secondary: ["glutes"], videoId: "ITv-_BkcrD0",
    steps: ["Duvara dayalı sağlam bir sandalyenin ön kısmına otur, ayaklarını kalça genişliğinde aç.", "Hafifçe öne eğil ve topuklarına basarak kalk; gerekirse ellerinle sandalyeden destek al.", "Dik durup bir nefes al.", "Yavaşça ve kontrollü biçimde geri otur, kendini bırakma."],
  },
  {
    id: "Soft_Mini_Squat", nameEn: "Supported Mini Squat", nameTr: "Tutunarak Yarım Çömelme", slot: "legs", reps: [8, 10],
    avoid: ["KNEE", "BALANCE", "HIP"], primary: ["quadriceps"], secondary: ["glutes"], videoId: "J45z5rVPK7A",
    steps: ["Tezgâha ya da sandalyenin arkasına iki elinle tutun.", "Sırtını dik tutarak dizlerini yalnızca biraz bük, sandalyeye oturacakmış gibi kalçanı geri ver.", "Topuklarına basarak yavaşça doğrul.", "Derine inme; dizlerin ağrımadan inebildiğin yer yeterli."],
  },
  {
    id: "Soft_Seated_Knee_Extension", nameEn: "Seated Knee Extension", nameTr: "Oturarak Bacak Uzatma", slot: "legs", reps: [8, 12], hold: "2–3", each: "leg",
    avoid: ["LUMBAR_DISC"], goodFor: ["KNEE"], primary: ["quadriceps"], videoId: "Y_E8djGjlww",
    steps: ["Sandalyeye sırtını yaslayarak dik otur.", "Bir bacağını yavaşça öne uzat, dizini kilitlemeden 2–3 saniye tut.", "Yavaşça indir.", "Tekrarları tamamla, sonra diğer bacağa geç."],
  },
  {
    id: "Soft_Seated_Quad_Set", nameEn: "Seated Quad Set", nameTr: "Oturarak Uyluk Sıkma", slot: "legs", reps: [8, 10], hold: "5", each: "leg",
    goodFor: ["KNEE", "LUMBAR_DISC"], primary: ["quadriceps"], videoId: "mzTKLYET6QA",
    steps: ["Sandalyede dik otur, bir bacağını topuğun yerde kalacak şekilde biraz öne al.", "Uyluğunun ön kasını sık, dizini rahat ettiği kadar düzelt.", "5 saniye tut, nefes almaya devam et, sonra gevşet.", "Tekrarları tamamla, sonra diğer bacağa geç."],
  },
  {
    id: "Soft_Straight_Leg_Raise", nameEn: "Straight Leg Raise", nameTr: "Yatarak Düz Bacak Kaldırma", slot: "legs", floor: true, reps: [8, 10], hold: "2", each: "leg",
    avoid: ["LUMBAR_DISC", "HIP"], goodFor: ["KNEE"], primary: ["quadriceps"], secondary: ["abdominals"], videoId: "U4L_6JEv9Jg",
    steps: ["Sırtüstü uzan, bir dizini bük ve ayağını yere bas.", "Diğer bacağını düz tut, uyluğunu sık ve yaklaşık 30 cm kaldır.", "2 saniye tut, yavaşça indir; belin yerden kalkmasın.", "Tekrarları tamamla, sonra diğer bacağa geç."],
  },
  {
    id: "Soft_Wall_Slide", nameEn: "Shallow Wall Slide", nameTr: "Duvarda Yarım Çömelme", slot: "legs", reps: [6, 10],
    avoid: ["KNEE", "BALANCE", "HIP"], primary: ["quadriceps"], secondary: ["glutes"], videoId: "KRHexHq1PsQ",
    steps: ["Sırtını duvara yasla, ayaklarını duvardan bir adım öne al.", "Sırtın duvardan ayrılmadan yalnızca biraz aşağı kay.", "Bir nefes bekle.", "Topuklarına basarak yavaşça yüksel."],
  },
  {
    id: "Soft_Low_Step_Up", nameEn: "Supported Low Step-Up", nameTr: "Alçak Basamağa Çıkma", slot: "legs", reps: [6, 8], each: "leg",
    avoid: ["KNEE", "BALANCE", "HIP"], primary: ["quadriceps"], secondary: ["glutes"], videoId: "wfhXnLILqdk",
    steps: ["Merdivenin ilk basamağının önünde dur ve tırabzana tutun.", "Bir ayağını basamağa tam bas ve yüksel.", "Aynı ayakla destek alarak yavaşça in.", "Tekrarları tamamla, sonra diğer bacağa geç."],
  },
  {
    id: "Soft_Short_Arc_Quad", nameEn: "Short Arc Quad", nameTr: "Havlu Üstünde Diz Uzatma", slot: "legs", floor: true, reps: [8, 12], hold: "2–3", each: "leg",
    avoid: ["HIP"], goodFor: ["KNEE", "LUMBAR_DISC"], primary: ["quadriceps"], videoId: "Wqky4QQQ23c",
    steps: ["Sırtüstü uzan, bir dizinin altına kalın bir havlu rulosu koy, diğer dizini bük.", "Uyluğun ruloda kalırken topuğunu yerden kaldırıp dizini yavaşça düzelt.", "2–3 saniye tut ve yavaşça indir.", "Tekrarları tamamla, sonra diğer bacağa geç."],
  },
  {
    id: "Soft_Heel_Dig", nameEn: "Seated Isometric Heel Dig", nameTr: "Oturarak Topuk Bastırma", slot: "legs", reps: [6, 10], hold: "5", each: "leg",
    goodFor: ["KNEE"], primary: ["hamstrings"], secondary: ["glutes"], videoId: "PGPbuL-EUI0",
    steps: ["Sandalyede dik otur, bir topuğunu biraz öne koy.", "Topuğunu yere bastırıp kendine doğru çekiyormuş gibi sık; ayağın yerinden oynamasın.", "5 saniye tut, nefes almaya devam et, sonra gevşet.", "Tekrarları tamamla, sonra diğer bacağa geç."],
  },

  // ---------- Kalça ----------
  {
    id: "Soft_Glute_Bridge", nameEn: "Gentle Glute Bridge", nameTr: "Yatarak Kalça Kaldırma (Köprü)", slot: "hip", floor: true, reps: [8, 12], hold: "2",
    avoid: ["NECK_DISC"], goodFor: ["LUMBAR_DISC"], primary: ["glutes"], secondary: ["hamstrings"], videoId: "PhTDzR0TpZs",
    steps: ["Sırtüstü uzan, dizlerini bük, ayaklarını kalça genişliğinde yere bas.", "Karnını hafifçe sık ve kalçanı yavaşça kaldır; belini kavislendirme.", "2 saniye tut, yavaşça indir.", "Ağrı olmadan kalkabildiğin yükseklik yeterli."],
  },
  {
    id: "Soft_Clamshell", nameEn: "Gentle Clamshell", nameTr: "Yan Yatarak Diz Açma", slot: "hip", floor: true, reps: [8, 12], hold: "1–2", each: "side",
    avoid: ["HIP"], goodFor: ["KNEE"], primary: ["abductors"], secondary: ["glutes"], videoId: "DAAjOdwZdks",
    steps: ["Yan uzan, dizlerini bük, başını koluna ya da bir yastığa koy.", "Ayakların birleşik kalırken üstteki dizini yavaşça aç.", "Gövden geriye dönmesin; 1–2 saniye tut ve indir.", "Tekrarları tamamla, sonra diğer yana dön."],
  },
  {
    id: "Soft_Standing_Hip_Abduction", nameEn: "Supported Hip Abduction", nameTr: "Tutunarak Yana Bacak Açma", slot: "hip", reps: [8, 10], hold: "1–2", each: "leg",
    avoid: ["BALANCE"], primary: ["abductors"], secondary: ["glutes"], videoId: "xUxWsvWj3Go",
    steps: ["Sandalyenin arkasına ya da tezgâha iki elinle tutun.", "Bir bacağını düz tutarak yavaşça biraz yana aç.", "Gövdeni yana eğmeden 1–2 saniye tut ve indir.", "Tekrarları tamamla, sonra diğer bacağa geç."],
  },
  {
    id: "Soft_Standing_Hip_Extension", nameEn: "Supported Hip Extension", nameTr: "Tutunarak Geriye Bacak Uzatma", slot: "hip", reps: [8, 10], each: "leg",
    avoid: ["BALANCE", "LUMBAR_DISC"], primary: ["glutes"], secondary: ["hamstrings"], videoId: "EDIv2b3sFS4",
    steps: ["Tezgâha ya da sandalyenin arkasına iki elinle tutun, dik dur.", "Bir bacağını düz tutarak biraz geriye uzat ve kalçanı sık.", "Öne eğilme, belini kavislendirme; hareket küçük olsun.", "Yavaşça geri getir. Tekrarları tamamla, sonra diğer bacağa geç."],
  },
  {
    id: "Soft_Standing_Leg_Curl", nameEn: "Supported Standing Leg Curl", nameTr: "Tutunarak Topuk Kaldırıp Diz Bükme", slot: "hip", reps: [8, 10], each: "leg",
    avoid: ["BALANCE"], primary: ["hamstrings"], videoId: "7dQTbp2j-E4",
    steps: ["Sandalyenin arkasına iki elinle tutun.", "Bir dizini bükerek topuğunu kalçana doğru rahat ettiğin kadar kaldır.", "Dizlerin yan yana kalsın; yavaşça indir.", "Tekrarları tamamla, sonra diğer bacağa geç."],
  },
  {
    id: "Soft_Pillow_Squeeze", nameEn: "Seated Pillow Squeeze", nameTr: "Dizler Arasında Yastık Sıkma", slot: "hip", reps: [8, 10], hold: "3–5",
    primary: ["adductors"], videoId: "WgkPHTQ6uT0",
    steps: ["Sandalyede dik otur, dizlerinin arasına küçük bir yastık koy.", "Yastığı dizlerinle yavaşça sık.", "3–5 saniye tut, nefesini tutma, sonra gevşet."],
  },
  {
    id: "Soft_Seated_Glute_Squeeze", nameEn: "Seated Glute Squeeze", nameTr: "Oturarak Kalça Sıkma", slot: "hip", reps: [8, 10], hold: "5",
    primary: ["glutes"], videoId: "T0MxJlfE9HQ",
    steps: ["Sandalyede dik otur, ayakların yere tam bassın.", "Kalça kaslarını yavaşça sık; hafifçe yükseldiğini hissedersin.", "5 saniye tut, nefes almaya devam et, sonra gevşet."],
  },
  {
    id: "Soft_Seated_Hip_Abduction", nameEn: "Seated Isometric Hip Abduction", nameTr: "Oturarak Dizleri Dışa İtme", slot: "hip", reps: [6, 10], hold: "5",
    goodFor: ["KNEE"], primary: ["abductors"], secondary: ["glutes"], videoId: "wnztJDrY83g",
    steps: ["Sandalyede dik otur, ellerini dizlerinin dış yanlarına koy.", "Dizlerini dışa doğru it, ellerinle karşı koy; dizlerin neredeyse oynamasın.", "5 saniye tut, nefesini tutma.", "Yavaşça gevşet."],
  },
  {
    id: "Soft_Side_Leg_Raise", nameEn: "Side-Lying Leg Raise", nameTr: "Yan Yatarak Bacak Kaldırma", slot: "hip", floor: true, reps: [8, 10], hold: "1–2", each: "side",
    avoid: ["HIP"], primary: ["abductors"], secondary: ["glutes"], videoId: "pNismoYr1Fg",
    steps: ["Yan uzan, alttaki dizini bük, başını koluna ya da bir yastığa koy.", "Üstteki bacağını düz tut ve yavaşça biraz kaldır.", "Gövden geriye dönmesin; 1–2 saniye tut ve indir.", "Tekrarları tamamla, sonra diğer yana dön."],
  },
  {
    id: "Soft_Prone_Glute_Squeeze", nameEn: "Prone Glute Squeeze", nameTr: "Yüzüstü Kalça Sıkma", slot: "hip", floor: true, reps: [8, 10], hold: "5",
    avoid: ["NECK_DISC", "LUMBAR_DISC", "SHOULDER", "OSTEOPOROSIS"], primary: ["glutes"], videoId: "0prjku-hNK4",
    steps: ["Yüzüstü uzan, alnını ellerinin üstüne koy; istersen karnının altına ince bir yastık yerleştir.", "Kalça kaslarını yavaşça sık.", "5 saniye tut, nefes almaya devam et.", "Yavaşça gevşet; bacaklarını kaldırman gerekmez."],
  },
  {
    id: "Soft_Standing_Knee_Raise", nameEn: "Supported Knee Raise", nameTr: "Tutunarak Dizi Öne Kaldırma", slot: "hip", reps: [8, 10], each: "leg",
    avoid: ["BALANCE", "HIP"], primary: ["quadriceps"], secondary: ["abdominals"], videoId: "O_8EUJ7i-PI",
    steps: ["Tezgâha ya da sandalyenin arkasına tutun, dik dur.", "Bir dizini rahat ettiğin yüksekliğe kadar yavaşça kaldır.", "Gövden geriye yatmasın; yavaşça indir.", "Tekrarları tamamla, sonra diğer bacağa geç."],
  },

  // ---------- İtiş ----------
  {
    id: "Soft_Wall_Push_Up", nameEn: "Wall Push-Up", nameTr: "Duvarda Şınav", slot: "push", reps: [6, 10],
    avoid: ["SHOULDER"], primary: ["chest"], secondary: ["triceps", "shoulders"], videoId: "wIPJvBQs7RA",
    steps: ["Duvardan bir kol boyu uzakta dur, avuçlarını göğüs hizasında duvara koy.", "Vücudun düz kalırken dirseklerini bükerek duvara yaklaş.", "Yavaşça iterek geri dön.", "Zor gelirse duvara biraz daha yakın dur."],
  },
  {
    id: "Soft_Counter_Push_Up", nameEn: "Countertop Push-Up", nameTr: "Tezgâhta Şınav", slot: "push", reps: [5, 8],
    avoid: ["SHOULDER", "BALANCE", "NECK_DISC", "LUMBAR_DISC", "OSTEOPOROSIS"], primary: ["chest"], secondary: ["triceps", "shoulders"], videoId: "w2hr5OjmETA",
    steps: ["Sabit ve kuru bir mutfak tezgâhının kenarına ellerini omuz genişliğinde koy.", "Ayaklarını geri al, vücudun baştan topuğa düz olsun.", "Dirseklerini bükerek göğsünü tezgâha yaklaştır, sonra iterek geri dön.", "Zor gelirse duvarda şınava dön."],
  },
  {
    id: "Soft_Palm_Press", nameEn: "Seated Palm Press", nameTr: "Göğüs Önünde Avuç Bastırma", slot: "push", reps: [6, 8], hold: "5",
    primary: ["chest"], secondary: ["shoulders"], videoId: "Szo3SU3t-14",
    steps: ["Dik otur, avuçlarını göğsünün önünde birleştir, omuzların aşağıda kalsın.", "Avuçlarını birbirine doğru orta kuvvette bastır.", "5 saniye tut; nefesini tutma, sonra gevşet."],
  },
  {
    id: "Soft_Wall_Lean_Hold", nameEn: "Wall Plank", nameTr: "Duvarda Plank", slot: "core", reps: [3, 4], hold: "10–15",
    avoid: ["SHOULDER"], primary: ["abdominals"], secondary: ["shoulders", "chest"], videoId: "T-bfBQXfL-I",
    steps: ["Ön kollarını omuz hizasında duvara daya.", "Ayaklarını biraz geri al, vücudun düz bir çizgi olsun.", "Karnını hafifçe sık ve 10–15 saniye bekle.", "Her bekleyiş bir tekrar sayılır; belin çukurlaşırsa duvara yaklaş."],
  },
  {
    id: "Soft_Wall_Shoulder_Blade", nameEn: "Scapular Wall Push-Up", nameTr: "Duvarda Kürek Kemiği İtişi", slot: "push", reps: [8, 10],
    avoid: ["SHOULDER", "NECK_DISC"], primary: ["chest"], secondary: ["middle back"], videoId: "JilBkjwhFHc",
    steps: ["Avuçlarını göğüs hizasında duvara koy, kolların düz kalsın.", "Dirseklerini bükmeden göğsünü duvara biraz yaklaştır; kürek kemiklerin birbirine yaklaşır.", "Duvarı iterek kürek kemiklerini birbirinden uzaklaştır.", "Hareket küçüktür; omuzlarını kulaklarından uzak tut."],
  },
  {
    id: "Soft_Bottle_Curl", nameEn: "Light Bottle Curl", nameTr: "Su Şişesiyle Kol Bükme", slot: "push", reps: [8, 12],
    goodFor: ["OSTEOPOROSIS"], primary: ["biceps"], secondary: ["forearms"], videoId: "e2Ly4Re30Rc",
    steps: ["Dik otur ya da ayakta dur, iki eline yarım litrelik birer su şişesi al.", "Dirseklerin gövdenin yanında kalırken şişeleri omuzlarına doğru kaldır.", "Bir saniye bekle ve yavaşça indir.", "Şişe ağır gelirse yarısını boşalt."],
  },

  // ---------- Duruş ve sırt ----------
  {
    id: "Soft_Scapular_Squeeze", nameEn: "Shoulder Blade Squeeze", nameTr: "Kürek Kemiklerini Sıkma", slot: "posture", reps: [8, 12], hold: "3–5",
    goodFor: ["NECK_DISC", "SHOULDER", "OSTEOPOROSIS"], primary: ["middle back"], secondary: ["traps"], videoId: "QN1oZVMMRjE",
    steps: ["Dik otur ya da ayakta dur, kollarını yanında gevşet.", "Kürek kemiklerini arkada birbirine yaklaştır; omuzların kulaklarına doğru kalkmasın.", "3–5 saniye tut, yavaşça bırak."],
  },
  {
    id: "Soft_Chin_Tuck", nameEn: "Seated Chin Tuck", nameTr: "Çeneyi Geri Çekme", slot: "posture", reps: [5, 8], hold: "3–5",
    goodFor: ["NECK_DISC"], primary: ["neck"], videoId: "7rnlAVhAK-8",
    steps: ["Dik otur ve karşıya bak.", "Başını eğmeden çeneni düz bir çizgide yavaşça geriye çek.", "3–5 saniye tut, sonra bırak.", "Hareket çok küçüktür. Kola yayılan ağrı ya da uyuşma olursa hemen bırak."],
  },
  {
    id: "Soft_Towel_Pull_Apart", nameEn: "Isometric Towel Pull-Apart", nameTr: "Havluyu İki Yana Germe", slot: "posture", reps: [6, 8], hold: "5",
    primary: ["middle back"], secondary: ["shoulders"], videoId: "lKhZRjqOMG0",
    steps: ["Bir havluyu iki ucundan tut, dirseklerini hafif bükük tut ve ellerini göbek hizasında öne al.", "Havluyu koparacakmış gibi iki yana ger, kürek kemiklerini birbirine yaklaştır.", "5 saniye tut, nefes almaya devam et, sonra gevşet."],
  },
  {
    id: "Soft_Wall_Angel", nameEn: "Gentle Wall Angel", nameTr: "Duvarda Kol Kaydırma", slot: "posture", reps: [6, 8],
    avoid: ["SHOULDER", "NECK_DISC", "LUMBAR_DISC"], primary: ["middle back"], secondary: ["shoulders"], videoId: "BdEXk-wHyfE",
    steps: ["Sırtını duvara yasla, ayaklarını biraz öne al.", "Dirseklerini bükerek kollarını duvara yaklaştır.", "Kollarını rahat ettiğin kadar yukarı kaydır, sonra indir.", "Kollarının duvara tam değmesi gerekmez; zorlama."],
  },
  {
    id: "Soft_Elbow_Press_Out", nameEn: "Isometric Shoulder External Rotation", nameTr: "Elleri Dışa İtme", slot: "posture", reps: [6, 8], hold: "5",
    primary: ["shoulders"], secondary: ["middle back"], videoId: "kWtMKNnjyd0",
    steps: ["Dik otur, dirseklerini gövdene yasla ve 90 derece bük; bir havluyu avuçların yukarı bakacak şekilde kısa tut.", "Dirseklerin yerinden oynamadan ellerini dışa doğru açmaya çalış, havlu karşı koysun.", "5 saniye hafifçe zorla, nefes almaya devam et.", "Gevşet. Omuzda ağrı olursa bırak."],
  },
  {
    id: "Soft_Seated_W", nameEn: "Seated W Squeeze", nameTr: "Oturarak W Çekişi", slot: "posture", reps: [6, 10], hold: "2–3",
    avoid: ["SHOULDER", "NECK_DISC"], primary: ["middle back"], secondary: ["shoulders", "traps"], videoId: "crvqDfkIihI",
    steps: ["Dik otur, dirseklerini bük ve ellerini omuz hizasında yana aç; kolların W harfine benzesin.", "Dirseklerini biraz aşağı ve geriye çek, kürek kemiklerini sık.", "2–3 saniye tut.", "Yavaşça gevşet; belini çukurlaştırma."],
  },
  {
    id: "Soft_Seated_Row_Air", nameEn: "Seated Rowing Motion", nameTr: "Oturarak Kürek Çekme", slot: "posture", reps: [8, 12], hold: "2",
    goodFor: ["OSTEOPOROSIS", "NECK_DISC"], primary: ["middle back"], secondary: ["lats", "biceps"], videoId: "aSv45T0FZ3I",
    steps: ["Dik otur, kollarını göbek hizasında öne uzat, yumruklarını hafifçe sık.", "Dirseklerini gövdenin yanından geriye çek.", "Kürek kemiklerini 2 saniye sık.", "Kollarını yavaşça öne uzat."],
  },

  // ---------- Karın ve bel ----------
  {
    id: "Soft_Abdominal_Brace", nameEn: "Seated Abdominal Brace", nameTr: "Oturarak Karın Sıkma", slot: "core", reps: [6, 10], hold: "5",
    goodFor: ["LUMBAR_DISC"], primary: ["abdominals"], videoId: "jDu3wEFGJTE",
    steps: ["Dik otur, bir elini karnına koy.", "Göbeğini hafifçe içeri çekerek karnını sık; belin oynamasın.", "5 saniye tut, bu sırada normal nefes al, sonra gevşet."],
  },
  {
    id: "Soft_Heel_Slide", nameEn: "Supine Heel Slide", nameTr: "Yatarak Topuk Kaydırma", slot: "core", floor: true, reps: [8, 10],
    goodFor: ["LUMBAR_DISC", "KNEE"], primary: ["abdominals"], secondary: ["hamstrings"], videoId: "udIDL-His3A",
    steps: ["Sırtüstü uzan, dizlerini bük, ayaklarını yere bas.", "Karnını hafifçe sık ve bir topuğunu yerde kaydırarak bacağını uzat.", "Belin oynamadan topuğunu geri çek.", "Bacaklarını sırayla değiştir."],
  },
  {
    id: "Soft_Pelvic_Tilt", nameEn: "Gentle Pelvic Tilt", nameTr: "Yatarak Beli Yere Bastırma", slot: "core", floor: true, reps: [8, 10], hold: "3–5",
    avoid: ["OSTEOPOROSIS", "LUMBAR_DISC"], primary: ["abdominals"], secondary: ["lower back"], videoId: "JyEPzCm8WNw",
    steps: ["Sırtüstü uzan, dizlerini bük.", "Karnını sıkarak belini yavaşça yere yaklaştır.", "3–5 saniye tut, sonra bırak; kalçan yerden kalkmasın."],
  },
  {
    id: "Soft_Bird_Dog", nameEn: "Gentle Bird Dog", nameTr: "Dört Ayak Üstünde Kol Bacak Uzatma", slot: "core", floor: true, reps: [5, 8], hold: "3",
    avoid: ["KNEE", "SHOULDER", "BALANCE", "NECK_DISC"], primary: ["lower back"], secondary: ["glutes", "abdominals"], videoId: "ww-6lRXvI9Y",
    steps: ["Ellerin omuzlarının, dizlerin kalçanın altında olacak şekilde dört ayak üstünde dur.", "Sırtını düz tut; önce yalnızca bir bacağını geriye uzat.", "Rahat geliyorsa karşı kolunu da öne uzat, 3 saniye tut.", "Yavaşça geri dön ve taraf değiştir. Belin dönmesin ya da çukurlaşmasın."],
  },
  {
    id: "Soft_Supine_March", nameEn: "Supine March", nameTr: "Yatarak Sırayla Diz Kaldırma", slot: "core", floor: true, reps: [8, 12],
    avoid: ["LUMBAR_DISC", "HIP"], primary: ["abdominals"], secondary: ["quadriceps"], videoId: "lEJJgWZN8TQ",
    steps: ["Sırtüstü uzan, dizlerini bük, ayaklarını yere bas.", "Karnını hafifçe sık ve bir ayağını yerden biraz kaldır.", "Belin oynamadan yavaşça indir.", "Bacaklarını sırayla değiştir; her kaldırış bir tekrar sayılır."],
  },
  {
    id: "Soft_Hand_Knee_Press", nameEn: "Seated Hand-to-Knee Press", nameTr: "Oturarak Eli Dize Bastırma", slot: "core", reps: [6, 8], hold: "5", each: "side",
    avoid: ["LUMBAR_DISC", "HIP"], primary: ["abdominals"], secondary: ["quadriceps"], videoId: "LOxkaeCcpNQ",
    steps: ["Dik otur, bir elini aynı taraftaki dizinin üstüne koy.", "Dizini yukarı, elini aşağı doğru bastır; ikisi de yerinden oynamasın.", "5 saniye tut, nefes almaya devam et.", "Tekrarları tamamla, sonra diğer tarafa geç."],
  },
  {
    id: "Soft_Standing_Brace", nameEn: "Standing Wall Brace", nameTr: "Duvarda Karın Sıkma", slot: "core", reps: [6, 8], hold: "5",
    goodFor: ["LUMBAR_DISC", "BALANCE"], primary: ["abdominals"], videoId: "4vOFiaCPm8Q",
    steps: ["Sırtını duvara yasla, ayaklarını biraz öne al, dizlerin hafif bükük olsun.", "Belin oynamadan karnını hafifçe sık.", "5 saniye tut, bu sırada normal nefes al.", "Gevşet ve tekrarla."],
  },

  // ---------- Denge ve ayak bileği ----------
  {
    id: "Soft_Heel_Raise", nameEn: "Supported Heel Raise", nameTr: "Tutunarak Parmak Ucuna Kalkma", slot: "balance", reps: [8, 12], hold: "1–2",
    avoid: ["BALANCE"], primary: ["calves"], videoId: "J3qQrxPEhHA",
    steps: ["Sandalyenin arkasına ya da tezgâha iki elinle tutun.", "Topuklarını yavaşça kaldırıp parmak uçlarına yüksel.", "1–2 saniye bekle, yavaşça in."],
  },
  {
    id: "Soft_Seated_Heel_Toe", nameEn: "Seated Heel and Toe Raise", nameTr: "Oturarak Topuk ve Parmak Kaldırma", slot: "balance", reps: [10, 15],
    goodFor: ["BALANCE"], primary: ["calves"], videoId: "ohvR3shCV90",
    steps: ["Sandalyede dik otur, ayakların yere tam bassın.", "Önce iki topuğunu kaldır ve indir.", "Sonra topukların yerdeyken parmak uçlarını kaldır ve indir.", "İkisi birlikte bir tekrar sayılır."],
  },
  {
    id: "Soft_Weight_Shift", nameEn: "Supported Weight Shift", nameTr: "Tutunarak Ağırlık Aktarma", slot: "balance", reps: [8, 10], hold: "3",
    goodFor: ["BALANCE"], primary: ["abductors"], secondary: ["glutes"], videoId: "ZXL9qLfGlSM",
    steps: ["Tezgâha iki elinle tutun, ayaklarını kalça genişliğinde aç; arkanda bir sandalye dursun.", "Ayaklarını kaldırmadan ağırlığını yavaşça bir bacağına ver, 3 saniye bekle.", "Ortaya dön ve diğer tarafa geç."],
  },
  {
    id: "Soft_Side_Step", nameEn: "Countertop Side Step", nameTr: "Tezgâh Boyunca Yan Adım", slot: "balance", reps: [10, 16], countsSteps: true,
    avoid: ["BALANCE"], primary: ["abductors"], secondary: ["quadriceps"], videoId: "W3blNAjq5hw",
    steps: ["Yüzünü tezgâha dön ve iki elinle tutun; yerde halı ya da terlik gibi takılacak bir şey olmasın.", "Yana doğru küçük bir adım at, diğer ayağını yanına getir.", "Tezgâh boyunca ilerle, sonra ters yöne dön. Her adım bir tekrar sayılır."],
  },
  {
    id: "Soft_Tandem_Stance", nameEn: "Supported Tandem Stance", nameTr: "Tutunarak Topuk-Burun Duruşu", slot: "balance", reps: [3, 4], hold: "10",
    avoid: ["BALANCE"], primary: ["calves"], secondary: ["abdominals"], videoId: "ra7tzlPxnsQ",
    steps: ["Tezgâhın yanında dur ve bir elinle tutun.", "Bir ayağının topuğunu diğer ayağının parmak ucunun hemen önüne koy.", "10 saniye bekle, sonra ayak değiştir.", "Her bekleyiş bir tekrar sayılır. Tezgâhı bırakma."],
  },
  {
    id: "Soft_Single_Leg_Stance", nameEn: "Supported Single-Leg Stance", nameTr: "Tutunarak Tek Ayak Üstünde Durma", slot: "balance", reps: [3, 4], hold: "5–10",
    avoid: ["BALANCE", "HIP", "KNEE", "OSTEOPOROSIS"], primary: ["glutes"], secondary: ["calves"], videoId: "gMcuj0VStxU",
    steps: ["Sandalyenin arkasına ya da tezgâha iki elinle tutun.", "Bir ayağını yerden biraz kaldır ve 5–10 saniye bekle.", "İndir ve diğer ayağa geç; her bekleyiş bir tekrar sayılır."],
  },
  {
    id: "Soft_Toe_Raise", nameEn: "Supported Toe Raise", nameTr: "Tutunarak Topuk Üstüne Kalkma", slot: "balance", reps: [8, 12], hold: "1–2",
    avoid: ["BALANCE"], primary: ["calves"], videoId: "jbh9Wzt2Lfk",
    steps: ["Tezgâha iki elinle tutun, kalçanı geriye atmadan dik dur.", "Topukların yerdeyken parmak uçlarını yavaşça kaldır.", "1–2 saniye bekle.", "Yavaşça indir."],
  },
  {
    id: "Soft_Front_Toe_Tap", nameEn: "Supported Forward Toe Tap", nameTr: "Tutunarak Öne Dokundurma", slot: "balance", reps: [8, 10], each: "leg",
    avoid: ["BALANCE", "HIP"], primary: ["glutes"], secondary: ["quadriceps", "abductors"], videoId: "aGIx4zn7bJg",
    steps: ["Tezgâhın yanında dur ve bir elinle tutun.", "Bir ayağının ucunu öne uzatıp yere hafifçe dokundur.", "Ayağını geri getir; ağırlığın hep duran bacağında kalsın.", "Tekrarları tamamla, sonra diğer bacağa geç."],
  },
  {
    id: "Soft_Ankle_Alphabet", nameEn: "Seated Ankle Circles", nameTr: "Oturarak Ayak Bileği Çevirme", slot: "balance", reps: [8, 10], each: "leg",
    goodFor: ["BALANCE"], primary: ["calves"], videoId: "bX6e_SwJWDk",
    steps: ["Sandalyede dik otur ve bir ayağını yerden biraz kaldır.", "Ayak bileğinle yavaşça daireler çiz.", "Tekrarların yarısını bir yöne, yarısını diğer yöne yap.", "Ayağını indir ve diğerine geç."],
  },

  // ---------- Esneme ve rahatlama ----------
  {
    id: "Soft_Wall_Calf_Stretch", nameEn: "Gentle Wall Calf Stretch", nameTr: "Duvarda Baldır Esnetme", slot: "stretch", reps: [2, 3], hold: "15–20", each: "leg",
    avoid: ["BALANCE"], primary: ["calves"], videoId: "mafo7o7OnFo",
    steps: ["Ellerini duvara daya, bir ayağını geriye al.", "Arkadaki topuğun yerde, dizin düz kalırken duvara doğru yaklaş.", "Baldırında hafif bir gerilme hissedince 15–20 saniye bekle.", "Diğer bacağa geç."],
  },
  {
    id: "Soft_Seated_Breathing", nameEn: "Seated Diaphragmatic Breathing", nameTr: "Oturarak Karından Nefes", slot: "stretch", reps: [5, 6],
    primary: ["abdominals"], videoId: "qhcBjSirMss",
    steps: ["Rahatça otur, bir elini karnına koy.", "Burnundan yavaşça nefes al; karnın elini öne itsin.", "Ağzından, alışından biraz daha uzun sürede ver.", "Başın dönerse normal nefesine dön."],
  },
  {
    id: "Soft_Cross_Body_Stretch", nameEn: "Gentle Cross-Body Stretch", nameTr: "Kolu Göğüste Esnetme", slot: "stretch", reps: [2, 3], hold: "15–20", each: "arm",
    avoid: ["SHOULDER", "NECK_DISC"], primary: ["shoulders"], secondary: ["middle back"], videoId: "TOCcgbqzq5g",
    steps: ["Bir kolunu göğsünün önünden karşıya uzat.", "Diğer elinle dirseğinin üstünden nazikçe kendine çek.", "15–20 saniye bekle, kol değiştir."],
  },
  {
    id: "Soft_Doorway_Stretch", nameEn: "Gentle Doorway Chest Stretch", nameTr: "Kapı Pervazında Göğüs Esnetme", slot: "stretch", reps: [2, 3], hold: "15–20",
    avoid: ["SHOULDER", "NECK_DISC", "BALANCE"], primary: ["chest"], secondary: ["shoulders"], videoId: "O8rJw_TmC1Y",
    steps: ["Kapı aralığında dur, ön kollarını iki yandaki pervaza daya.", "Bir ayağını öne al ve göğsünde hafif bir gerilme hissedene kadar ağırlığını öne ver.", "15–20 saniye bekle, geri dön."],
  },
  {
    id: "Soft_Seated_Hamstring_Stretch", nameEn: "Seated Hamstring Stretch", nameTr: "Oturarak Arka Bacak Esnetme", slot: "stretch", reps: [2, 3], hold: "15–20", each: "leg",
    avoid: ["LUMBAR_DISC", "OSTEOPOROSIS", "HIP"], primary: ["hamstrings"], videoId: "1rscgJNW27g",
    steps: ["Sandalyenin ön kısmına otur, bir bacağını topuğun yerde kalacak şekilde uzat.", "Sırtını düz tutarak kalçandan hafifçe öne eğil.", "Uyluğunun arkasında gerilme hissedince 15–20 saniye bekle, bacak değiştir."],
  },
  {
    id: "Soft_Neck_Side_Bend", nameEn: "Gentle Neck Side Bend", nameTr: "Boynu Yana Eğme", slot: "stretch", reps: [2, 3], hold: "10–15", each: "side",
    avoid: ["NECK_DISC", "OSTEOPOROSIS"], primary: ["neck"], secondary: ["traps"], videoId: "dWICLaovAVc",
    steps: ["Dik otur, omuzlarını gevşet.", "Kulağını yavaşça omzuna yaklaştır; elinle bastırma.", "10–15 saniye bekle, ortaya dön ve diğer tarafa geç."],
  },
  {
    id: "Soft_Cat_Cow", nameEn: "Gentle Cat-Cow", nameTr: "Kedi-Deve", slot: "stretch", floor: true, reps: [6, 8],
    avoid: ["LUMBAR_DISC", "NECK_DISC", "KNEE", "OSTEOPOROSIS", "SHOULDER"], primary: ["lower back"], secondary: ["abdominals"], videoId: "1Y0YjXS9sKI",
    steps: ["Dört ayak üstünde dur; istersen dizlerinin altına havlu koy.", "Nefes verirken sırtını yavaşça yukarı yuvarla.", "Nefes alırken göğsünü öne açarak geri dön.", "Hareketi küçük ve yavaş tut."],
  },
  {
    id: "Soft_Childs_Pose", nameEn: "Gentle Child's Pose", nameTr: "Çocuk Pozu", slot: "stretch", floor: true, reps: [2, 3], hold: "15–20",
    avoid: ["LUMBAR_DISC", "KNEE", "HIP", "OSTEOPOROSIS", "SHOULDER", "NECK_DISC"], primary: ["lower back"], secondary: ["lats"], videoId: "kH12QrSGedM",
    steps: ["Dizlerinin üstünde otur, kalçanı topuklarına doğru bırak.", "Kollarını öne uzat, alnını yere ya da bir yastığa koy.", "15–20 saniye rahatça nefes al, ellerinden destek alarak doğrul."],
  },
  {
    id: "Soft_Knee_To_Chest", nameEn: "Gentle Single Knee to Chest", nameTr: "Tek Dizi Göğse Çekme", slot: "stretch", floor: true, reps: [2, 3], hold: "15–20", each: "leg",
    avoid: ["LUMBAR_DISC", "HIP", "KNEE", "OSTEOPOROSIS"], primary: ["glutes"], secondary: ["lower back"], videoId: "1UVIT5G1R2k",
    steps: ["Sırtüstü uzan, dizlerini bük.", "Bir uyluğunu arkasından tutarak dizini göğsüne doğru yavaşça çek.", "15–20 saniye bekle, bacak değiştir."],
  },
  {
    id: "Soft_Wrist_Stretch", nameEn: "Gentle Wrist Stretch", nameTr: "Bilek Esnetme", slot: "stretch", reps: [2, 3], hold: "10–15", each: "arm",
    primary: ["forearms"], videoId: "_uINTR_7X-g",
    steps: ["Dik otur, bir kolunu göğüs hizasının altında öne uzat.", "Diğer elinle parmaklarını nazikçe kendine doğru çek.", "10–15 saniye bekle; ağrı olmasın.", "Kol değiştir."],
  },
  {
    id: "Soft_Self_Hug", nameEn: "Upper Back Hug Stretch", nameTr: "Kendine Sarılma", slot: "stretch", reps: [2, 3], hold: "15–20",
    avoid: ["SHOULDER", "NECK_DISC", "OSTEOPOROSIS"], primary: ["middle back"], secondary: ["shoulders"], videoId: "wT9Mnqbs1Dk",
    steps: ["Dik otur ve kollarını çapraz yaparak omuzlarını tut.", "Kürek kemiklerinin arasında hafif bir gerilme hissedene kadar kendine sarıl.", "15–20 saniye rahatça nefes al.", "Bırak, üstteki kolunu değiştirip tekrarla."],
  },
  {
    id: "Soft_Towel_Calf", nameEn: "Seated Towel Calf Stretch", nameTr: "Havluyla Baldır Esnetme", slot: "stretch", floor: true, reps: [2, 3], hold: "15–20", each: "leg",
    avoid: ["LUMBAR_DISC", "SHOULDER", "OSTEOPOROSIS"], goodFor: ["BALANCE"], primary: ["calves"], secondary: ["hamstrings"], videoId: "SvWC_-PLwcY",
    steps: ["Yere otur, istersen sırtını duvara yasla; bir bacağını öne uzat ve havluyu ayağının ön kısmına geçir.", "Sırtını düz tutarak havluyu nazikçe kendine çek.", "Baldırında hafif gerilme hissedince 15–20 saniye bekle.", "Diğer bacağa geç."],
  },
  {
    id: "Soft_Relaxed_Breathing", nameEn: "Supine Relaxed Breathing", nameTr: "Sırtüstü Dinlenme ve Nefes", slot: "stretch", floor: true, reps: [5, 6],
    goodFor: ["LUMBAR_DISC"], primary: ["abdominals"], videoId: "xsT-pGh4Y3E",
    steps: ["Sırtüstü uzan, dizlerini bük ya da altına bir yastık koy; başının altına da ince bir yastık yerleştir.", "Bir elini karnına koy ve burnundan yavaşça nefes al.", "Ağzından, alışından biraz daha uzun sürede ver.", "Omuzlarını ve çeneni gevşet; bitince yan dönerek kalk."],
  },
  {
    id: "Soft_Side_Reach", nameEn: "Seated Side Reach", nameTr: "Oturarak Yana Uzanma", slot: "stretch", reps: [2, 3], hold: "10–15", each: "side",
    avoid: ["LUMBAR_DISC", "OSTEOPOROSIS", "SHOULDER", "NECK_DISC", "BALANCE"], primary: ["lats"], secondary: ["abdominals"], videoId: "RTZf-pIlaWg",
    steps: ["Sandalyede dik otur, bir elinle sandalyenin kenarına tutun.", "Diğer kolunu yukarı uzat ve gövdeni yavaşça biraz yana eğ.", "10–15 saniye bekle; öne ya da arkaya dönme.", "Ortaya dön ve diğer tarafa geç."],
  },
];

const EACH_TR = { leg: "her bacak", arm: "her kol", side: "her taraf" } as const;

/** Listede set × tekrar: tek setlik ısınma ve esnemede sayının ne olduğu yazılır (ör. "20–30 adım", "2–3 kez") */
export function repsText(sets: number, reps: string, externalId?: string): string {
  const soft = externalId ? BY_ID.get(externalId) : undefined;
  if (!soft) return `${sets} × ${reps}`;
  const unit = soft.countsSteps ? " adım" : "";
  return sets === 1 ? `${reps}${unit || " kez"}` : `${sets} × ${reps}${unit}`;
}

/** Tekrarın altına yazılan not: kaç saniye tutulacağı ve her bacak için ayrı mı yapılacağı; gerekmiyorsa null */
export function repsNote(externalId: string): string | null {
  const e = BY_ID.get(externalId);
  if (!e) return null;
  return [e.hold && `${e.hold} sn tut`, e.each && EACH_TR[e.each]].filter(Boolean).join(" · ") || null;
}

const BY_ID = new Map(SOFT_EXERCISES.map((e) => [e.id, e]));
export const softExercise = (externalId: string): SoftExercise | undefined => BY_ID.get(externalId);

const has = (list: readonly string[], value: string) => list.includes(value);

/** Profildeki seçimlere göre program tarzı; klasikse null */
export function softStyle(limitations: readonly string[]): SoftStyle | null {
  return SOFT_STYLES.find((s) => has(limitations, s)) ?? null;
}

/** Hafif programın günü mü? (gün anahtarları "soft_" ile başlar) */
export const isSoftDay = (key: string) => key.startsWith("soft_");

/** Hareket bu tarza ve durumlara uygun mu? İleri yaşta yere yatılan hareket hiç yok. */
export function isSoftSuitable(e: SoftExercise, limitations: readonly string[]): boolean {
  if (e.floor && (has(limitations, "SOFT_SENIOR") || has(limitations, "NO_FLOOR"))) return false;
  return !(e.avoid ?? []).some((c) => has(limitations, c));
}
