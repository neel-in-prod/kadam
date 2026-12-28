import type { Activity, Lang } from "./types";

/**
 * Guided videos in public/guides/<id>: poster.jpg, and one video per language with its own voice.
 * Easiest first. The yoga manual grades the poses; the exercises go from seated to standing to the floor.
 */
export const GUIDES = [
  { id: "mountain-pose", activity: "yoga", minutes: 1, name: { en: "Mountain Pose", hi: "ताड़ासन", kn: "ತಾಡಾಸನ", mr: "ताडासन", gu: "તાડાસન" } },
  { id: "child-pose", activity: "yoga", minutes: 1, name: { en: "Child Pose", hi: "बालासन", kn: "ಬಾಲಾಸನ", mr: "बालासन", gu: "બાલાસન" } },
  { id: "wind-releasing-pose", activity: "yoga", minutes: 1, name: { en: "Wind-releasing Pose", hi: "पवनमुक्तासन", kn: "ಪವನಮುಕ್ತಾಸನ", mr: "पवनमुक्तासन", gu: "પવનમુક્તાસન" } },
  { id: "corpse-pose", activity: "yoga", minutes: 1, name: { en: "Corpse Pose", hi: "शवासन", kn: "ಶವಾಸನ", mr: "शवासन", gu: "શવાસન" } },
  { id: "diamond-pose", activity: "yoga", minutes: 1, name: { en: "Diamond Pose", hi: "वज्रासन", kn: "ವಜ್ರಾಸನ", mr: "वज्रासन", gu: "વજ્રાસન" } },
  { id: "accomplished-pose", activity: "yoga", minutes: 1, name: { en: "Accomplished Pose", hi: "सिद्धासन", kn: "ಸಿದ್ಧಾಸನ", mr: "सिद्धासन", gu: "સિદ્ધાસન" } },
  { id: "hero-pose", activity: "yoga", minutes: 1, name: { en: "Hero Pose", hi: "वीरासन", kn: "ವೀರಾಸನ", mr: "वीरासन", gu: "વીરાસન" } },
  { id: "lion-pose", activity: "yoga", minutes: 1, name: { en: "Lion Pose", hi: "सिंहासन", kn: "ಸಿಂಹಾಸನ", mr: "सिंहासन", gu: "સિંહાસન" } },
  { id: "triangle-pose", activity: "yoga", minutes: 1, name: { en: "Triangle Pose", hi: "त्रिकोणासन", kn: "ತ್ರಿಕೋಣಾಸನ", mr: "त्रिकोणासन", gu: "ત્રિકોણાસન" } },
  { id: "half-moon-pose", activity: "yoga", minutes: 1, name: { en: "Half Moon Pose", hi: "अर्धचंद्रासन", kn: "ಅರ್ಧಚಂದ್ರಾಸನ", mr: "अर्धचंद्रासन", gu: "અર્ધચંદ્રાસન" } },
  { id: "hand-to-big-toe-pose", activity: "yoga", minutes: 1, name: { en: "Hand to Big Toe Pose", hi: "हस्त पादांगुष्ठासन", kn: "ಹಸ್ತ ಪಾದಾಂಗುಷ್ಠಾಸನ", mr: "हस्त पादांगुष्ठासन", gu: "હસ્ત પાદાંગુષ્ઠાસન" } },
  { id: "fish-pose", activity: "yoga", minutes: 1, name: { en: "Fish Pose", hi: "मत्स्यासन", kn: "ಮತ್ಸ್ಯಾಸನ", mr: "मत्स्यासन", gu: "મત્સ્યાસન" } },
  { id: "eagle-pose", activity: "yoga", minutes: 1, name: { en: "Eagle Pose", hi: "गरुड़ासन", kn: "ಗರುಡಾಸನ", mr: "गरुडासन", gu: "ગરુડાસન" } },
  { id: "king-of-the-dance-pose", activity: "yoga", minutes: 1, name: { en: "King of the Dance Pose", hi: "नटराजासन", kn: "ನಟರಾಜಾಸನ", mr: "नटराजासन", gu: "નટરાજાસન" } },
  { id: "sun-salutation", activity: "yoga", minutes: 2, name: { en: "Sun Salutation", hi: "सूर्य नमस्कार", kn: "ಸೂರ್ಯ ನಮಸ್ಕಾರ", mr: "सूर्यनमस्कार", gu: "સૂર્ય નમસ્કાર" } },
  { id: "seated-knee-extensions", activity: "exercise", minutes: 1, name: { en: "Seated Knee Extensions", hi: "बैठकर पैर सीधा करना", kn: "ಕೂತು ಕಾಲು ಚಾಚುವುದು", mr: "बसून पाय सरळ करणे", gu: "બેસીને પગ સીધો કરવો" } },
  { id: "gentle-stretching", activity: "exercise", minutes: 1, name: { en: "Gentle Stretching", hi: "हल्की स्ट्रेचिंग", kn: "ಹಗುರ ಸ್ಟ್ರೆಚಿಂಗ್", mr: "हलके स्ट्रेचिंग", gu: "હળવું સ્ટ્રેચિંગ" } },
  { id: "arm-raises", activity: "exercise", minutes: 1, name: { en: "Arm Raises", hi: "हाथ ऊपर उठाना", kn: "ಕೈ ಮೇಲೆ ಎತ್ತುವುದು", mr: "हात वर उचलणे", gu: "હાથ ઉપર ઉઠાવવા" } },
  { id: "marching-in-place", activity: "exercise", minutes: 1, name: { en: "Marching in Place", hi: "एक जगह कदमताल", kn: "ನಿಂತಲ್ಲೇ ನಡಿಗೆ", mr: "जागेवर चालणे", gu: "એક જગ્યાએ ચાલવું" } },
  { id: "chair-squats", activity: "exercise", minutes: 1, name: { en: "Chair Squats", hi: "कुर्सी से उठना-बैठना", kn: "ಕುರ್ಚಿಯಿಂದ ಎದ್ದು ಕೂರುವುದು", mr: "खुर्चीवरून उठ-बस", gu: "ખુરશી પરથી ઊઠ-બેસ" } },
  { id: "leg-lifts", activity: "exercise", minutes: 2, name: { en: "Leg Lifts", hi: "लेटकर पैर उठाना", kn: "ಮಲಗಿ ಕಾಲು ಎತ್ತುವುದು", mr: "झोपून पाय उचलणे", gu: "સૂઈને પગ ઉઠાવવા" } },
] as const satisfies { id: string; activity: Activity; minutes: number; name: Record<Lang, string> }[];

export type Guide = (typeof GUIDES)[number];
