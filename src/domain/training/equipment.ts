import type { TRAINING_ENVS } from "../profile/enums";

type TrainingEnv = (typeof TRAINING_ENVS)[number];

/** Evde bulunabileceğini varsaydığımız ekipmanlar (free-exercise-db adlarıyla) */
const HOME_EQUIPMENT = new Set([
  "body only",
  "dumbbell",
  "bands",
  "kettlebells",
  "exercise ball",
  "medicine ball",
]);

const BODYWEIGHT_EQUIPMENT = new Set(["body only"]);

/**
 * Bir hareketin ekipmanı kullanıcının antrenman ortamında var mı?
 * Ekipmanı belirtilmemiş (null) hareketler vücut ağırlığıyla yapılan hareket sayılır.
 */
export function isEquipmentAvailable(equipment: string | null, env: TrainingEnv): boolean {
  const item = equipment ?? "body only";
  switch (env) {
    case "GYM":
      return true;
    case "HOME":
      return HOME_EQUIPMENT.has(item);
    case "BODYWEIGHT":
      return BODYWEIGHT_EQUIPMENT.has(item);
  }
}