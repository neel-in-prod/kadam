import type { Activity, Lang } from "./types";

/**
 * Guided videos in public/guides/<id>: poster.jpg, and one video per language with its own voice.
 * Easiest first. The yoga manual grades the poses; the exercises go from seated to standing to the floor.
 */
export const GUIDES = [
  { id: "mountain-pose", activity: "yoga", minutes: 1, name: { en: "Mountain Pose", hi: "ताड़ासन", kn: "ತಾಡಾಸನ" } },
  { id: "child-pose", activity: "yoga", minutes: 1, name: { en: "Child Pose", hi: "बालासन", kn: "ಬಾಲಾಸನ" } },
  { id: "wind-releasing-pose", activity: "yoga", minutes: 1, name: { en: "Wind-releasing Pose", hi: "पवनमुक्तासन", kn: "ಪವನಮುಕ್ತಾಸನ" } },
  { id: "corpse-pose", activity: "yoga", minutes: 1, name: { en: "Corpse Pose", hi: "शवासन", kn: "ಶವಾಸನ" } },
  { id: "diamond-pose", activity: "yoga", minutes: 1, name: { en: "Diamond Pose", hi: "वज्रासन", kn: "ವಜ್ರಾಸನ" } },
  { id: "accomplished-pose", activity: "yoga", minutes: 1, name: { en: "Accomplished Pose", hi: "सिद्धासन", kn: "ಸಿದ್ಧಾಸನ" } },
  { id: "hero-pose", activity: "yoga", minutes: 1, name: { en: "Hero Pose", hi: "वीरासन", kn: "ವೀರಾಸನ" } },
  { id: "lion-pose", activity: "yoga", minutes: 1, name: { en: "Lion Pose", hi: "सिंहासन", kn: "ಸಿಂಹಾಸನ" } },
  { id: "triangle-pose", activity: "yoga", minutes: 1, name: { en: "Triangle Pose", hi: "त्रिकोणासन", kn: "ತ್ರಿಕೋಣಾಸನ" } },
  { id: "half-moon-pose", activity: "yoga", minutes: 1, name: { en: "Half Moon Pose", hi: "अर्धचंद्रासन", kn: "ಅರ್ಧಚಂದ್ರಾಸನ" } },
  { id: "hand-to-big-toe-pose", activity: "yoga", minutes: 1, name: { en: "Hand to Big Toe Pose", hi: "हस्त पादांगुष्ठासन", kn: "ಹಸ್ತ ಪಾದಾಂಗುಷ್ಠಾಸನ" } },
  { id: "fish-pose", activity: "yoga", minutes: 1, name: { en: "Fish Pose", hi: "मत्स्यासन", kn: "ಮತ್ಸ್ಯಾಸನ" } },
  { id: "eagle-pose", activity: "yoga", minutes: 1, name: { en: "Eagle Pose", hi: "गरुड़ासन", kn: "ಗರುಡಾಸನ" } },
  { id: "king-of-the-dance-pose", activity: "yoga", minutes: 1, name: { en: "King of the Dance Pose", hi: "नटराजासन", kn: "ನಟರಾಜಾಸನ" } },
  { id: "sun-salutation", activity: "yoga", minutes: 2, name: { en: "Sun Salutation", hi: "सूर्य नमस्कार", kn: "ಸೂರ್ಯ ನಮಸ್ಕಾರ" } },
  { id: "seated-knee-extensions", activity: "exercise", minutes: 1, name: { en: "Seated Knee Extensions", hi: "बैठकर पैर सीधा करना", kn: "ಕೂತು ಕಾಲು ಚಾಚುವುದು" } },
  { id: "gentle-stretching", activity: "exercise", minutes: 1, name: { en: "Gentle Stretching", hi: "हल्की स्ट्रेचिंग", kn: "ಹಗುರ ಸ್ಟ್ರೆಚಿಂಗ್" } },
  { id: "arm-raises", activity: "exercise", minutes: 1, name: { en: "Arm Raises", hi: "हाथ ऊपर उठाना", kn: "ಕೈ ಮೇಲೆ ಎತ್ತುವುದು" } },
  { id: "marching-in-place", activity: "exercise", minutes: 1, name: { en: "Marching in Place", hi: "एक जगह कदमताल", kn: "ನಿಂತಲ್ಲೇ ನಡಿಗೆ" } },
  { id: "chair-squats", activity: "exercise", minutes: 1, name: { en: "Chair Squats", hi: "कुर्सी से उठना-बैठना", kn: "ಕುರ್ಚಿಯಿಂದ ಎದ್ದು ಕೂರುವುದು" } },
  { id: "leg-lifts", activity: "exercise", minutes: 2, name: { en: "Leg Lifts", hi: "लेटकर पैर उठाना", kn: "ಮಲಗಿ ಕಾಲು ಎತ್ತುವುದು" } },
] as const satisfies { id: string; activity: Activity; minutes: number; name: Record<Lang, string> }[];

export type Guide = (typeof GUIDES)[number];
