import type { Answers } from "./types";

export interface Option { id: string; label: string; desc?: string; icon: string; exclusive?: boolean; min?: number; max?: number | null }
export interface Question {
  key: keyof Answers;
  type: "budget" | "single" | "multi" | "brands" | "rank" | "text";
  title: string;
  sub?: string;
  options: Option[];
  required: boolean;
  max?: number;
}

export const BRANDS = ["Samsung","Apple","OnePlus","Xiaomi","Redmi","POCO","iQOO","Vivo","OPPO","Motorola","Nothing","Realme","Google","Lava"];

export const QUESTIONS: Question[] = [
  { key: "budget", type: "budget", required: true, title: "How much are you planning to spend on your next phone?",
    sub: "Pick a range or type your own maximum. We never show phones above it, and we stay close to the lower end.",
    options: [
      { id: "b10", label: "Under ₹10,000", icon: "Wallet", min: 0, max: 10000 },
      { id: "b15", label: "₹10,000–₹15,000", icon: "Wallet", min: 10000, max: 15000 },
      { id: "b20", label: "₹15,000–₹20,000", icon: "Wallet", min: 15000, max: 20000 },
      { id: "b25", label: "₹20,000–₹25,000", icon: "Wallet", min: 20000, max: 25000 },
      { id: "b30", label: "₹25,000–₹30,000", icon: "Wallet", min: 25000, max: 30000 },
      { id: "b40", label: "₹30,000–₹40,000", icon: "Wallet", min: 30000, max: 40000 },
      { id: "b50", label: "₹40,000–₹50,000", icon: "Wallet", min: 40000, max: 50000 },
      { id: "b70", label: "₹50,000–₹70,000", icon: "Wallet", min: 50000, max: 70000 },
      { id: "b100", label: "₹70,000–₹1,00,000", icon: "Gem", min: 70000, max: 100000 },
      { id: "none", label: "No budget limit", icon: "Infinity", min: 0, max: null },
    ] },
  { key: "usage", type: "multi", required: true, title: "What do you usually do on your phone?", sub: "Choose all that apply.",
    options: [
      { id: "gaming", label: "Gaming enthusiast", icon: "Gamepad2" },
      { id: "photo", label: "Photography and camera", icon: "Camera" },
      { id: "social", label: "Social media and entertainment", icon: "Share2" },
      { id: "video", label: "Watching movies and videos", icon: "Clapperboard" },
      { id: "work", label: "Work, productivity and multitasking", icon: "Briefcase" },
      { id: "study", label: "Studying and everyday use", icon: "GraduationCap" },
      { id: "all", label: "A little bit of everything", icon: "Sparkles", exclusive: true },
    ] },
  { key: "gaming", type: "single", required: true, title: "How seriously do you game?",
    options: [
      { id: "none", label: "I don't play games.", icon: "Ban" },
      { id: "casual", label: "Casual games like Candy Crush and Subway Surfers.", icon: "Puzzle" },
      { id: "bgmi", label: "Games like BGMI, COD Mobile and Free Fire.", icon: "Crosshair" },
      { id: "heavy", label: "Heavy gaming with high graphics and smooth gameplay.", icon: "Flame" },
      { id: "competitive", label: "Competitive gaming – I want the best possible performance.", icon: "Trophy" },
    ] },
  { key: "camera", type: "multi", required: true, title: "What matters most when taking photos?", sub: "Choose all that apply.",
    options: [
      { id: "portrait", label: "Beautiful portraits and natural skin tones.", icon: "User" },
      { id: "landscape", label: "Landscape and travel photography.", icon: "Mountain" },
      { id: "night", label: "Night photography.", icon: "Moon" },
      { id: "selfie", label: "Selfies and social media content.", icon: "Smile" },
      { id: "video", label: "Professional-looking videos and vlogging.", icon: "Video" },
      { id: "zoom", label: "Zoom photography.", icon: "ZoomIn" },
      { id: "decent", label: "I just need a decent camera.", icon: "Check", exclusive: true },
    ] },
  { key: "battery", type: "single", required: true, title: "How long should your phone comfortably last?",
    options: [
      { id: "normal", label: "Just get me through a normal day.", icon: "Battery" },
      { id: "heavy", label: "A full day with heavy usage.", icon: "BatteryMedium" },
      { id: "oneplus", label: "More than one day.", icon: "BatteryFull" },
      { id: "two", label: "Two days or longer.", icon: "BatteryCharging" },
      { id: "any", label: "Battery isn't a major concern.", icon: "Meh" },
    ] },
  { key: "display", type: "single", required: true, title: "What kind of screen experience do you enjoy?",
    options: [
      { id: "vivid", label: "Bright and colorful display for movies and entertainment.", icon: "Sun" },
      { id: "smooth", label: "Super smooth scrolling and gaming.", icon: "Zap" },
      { id: "large", label: "Large display for watching content.", icon: "Maximize2" },
      { id: "compact", label: "Compact phone that's easy to use with one hand.", icon: "Hand" },
      { id: "sharp", label: "Sharp, premium display with excellent clarity.", icon: "Gem" },
      { id: "any", label: "Anything good enough for everyday use.", icon: "Smartphone" },
    ] },
  { key: "perf", type: "single", required: true, title: "How do you normally use multiple apps?",
    options: [
      { id: "basic", label: "Basic usage – WhatsApp, calls, browsing.", icon: "MessageCircle" },
      { id: "social", label: "Multiple social media and everyday apps.", icon: "Layers" },
      { id: "many", label: "Switching between many apps throughout the day.", icon: "Repeat" },
      { id: "heavy", label: "Heavy multitasking, editing and productivity.", icon: "Cpu" },
      { id: "flagship", label: "I want flagship-level speed without compromises.", icon: "Rocket" },
    ] },
  { key: "storage", type: "single", required: true, title: "How much space do you need?",
    sub: "Think about big games, downloaded files and videos you keep.",
    options: [
      { id: "64", label: "64GB – Basic usage.", icon: "HardDrive" },
      { id: "128", label: "128GB – Normal everyday usage.", icon: "HardDrive" },
      { id: "256", label: "256GB – Games, photos and videos.", icon: "Database" },
      { id: "512", label: "512GB – Heavy storage requirements.", icon: "Database" },
      { id: "1024", label: "1TB or more – I store almost everything.", icon: "Archive" },
      { id: "auto", label: "Not sure – Recommend what is suitable.", icon: "HelpCircle" },
    ] },
  { key: "charging", type: "single", required: true, title: "How important is fast charging?",
    options: [
      { id: "none", label: "Not important.", icon: "Minus" },
      { id: "normal", label: "Normal charging is fine.", icon: "Plug" },
      { id: "fast", label: "I want reasonably fast charging.", icon: "Zap" },
      { id: "thirty", label: "I want my phone charged in around 30 minutes.", icon: "Timer" },
      { id: "must", label: "Fast charging is a must-have.", icon: "BatteryCharging" },
    ] },
  { key: "software", type: "single", required: true, title: "What kind of phone experience do you prefer?",
    options: [
      { id: "clean", label: "Clean interface with minimal unnecessary apps.", icon: "Eraser" },
      { id: "custom", label: "Highly customizable with lots of features.", icon: "SlidersHorizontal" },
      { id: "smooth", label: "Smooth, simple and easy to use.", icon: "Feather" },
      { id: "updates", label: "Long software and security updates.", icon: "ShieldCheck" },
      { id: "any", label: "I don't have a preference.", icon: "Meh" },
    ] },
  { key: "size", type: "single", required: true, title: "What kind of phone feels right to you?",
    options: [
      { id: "compact", label: "Compact and lightweight.", icon: "Minimize2" },
      { id: "normal", label: "Normal-sized phone.", icon: "Smartphone" },
      { id: "large", label: "Large display.", icon: "Maximize2" },
      { id: "premium", label: "Premium-looking design.", icon: "Gem" },
      { id: "durable", label: "Durable phone that can handle rough usage.", icon: "Hammer" },
      { id: "any", label: "No preference.", icon: "Meh" },
    ] },
  { key: "features", type: "multi", required: false, title: "Which of these would you love to have?",
    sub: "Optional. Anything you pick counts as a must-have, so choose only what you truly need.",
    options: [
      { id: "ip", label: "Water and dust resistance.", icon: "Droplets" },
      { id: "glass", label: "Strong glass protection.", icon: "Shield" },
      { id: "stereo", label: "Stereo speakers.", icon: "Volume2" },
      { id: "fp", label: "In-display fingerprint sensor.", icon: "Fingerprint" },
      { id: "wireless", label: "Wireless charging.", icon: "Radio" },
      { id: "5g", label: "5G connectivity.", icon: "Signal" },
      { id: "nfc", label: "NFC.", icon: "Nfc" },
      { id: "sd", label: "Expandable storage.", icon: "CreditCard" },
      { id: "updates", label: "Long software support.", icon: "CalendarClock" },
      { id: "any", label: "No particular preference.", icon: "Meh", exclusive: true },
    ] },
  { key: "brands", type: "brands", required: false, title: "Any brands you prefer?",
    sub: "Tap once to include a brand, tap again to exclude it, and a third time to clear.",
    options: BRANDS.map((b) => ({ id: b, label: b, icon: "Tag" })) },
  { key: "priorities", type: "rank", required: false, max: 3, title: "If you had to choose, what matters most?",
    sub: "Tap up to three, in order of importance. The first tap counts the most.",
    options: [
      { id: "performance", label: "Performance", icon: "Cpu" },
      { id: "camera", label: "Camera", icon: "Camera" },
      { id: "battery", label: "Battery", icon: "BatteryFull" },
      { id: "display", label: "Display", icon: "Monitor" },
      { id: "software", label: "Software experience", icon: "Layers" },
      { id: "design", label: "Design", icon: "Gem" },
      { id: "durability", label: "Durability", icon: "Shield" },
      { id: "value", label: "Value for money", icon: "BadgePercent" },
    ] },
  { key: "notes", type: "text", required: false, title: "Anything else we should know?",
    sub: "Optional. Write it the way you'd tell a friend. We read it and fold it into the scoring.",
    options: [] },
];

export const NOTE_EXAMPLES = [
  "I need a phone for BGMI and college.",
  "I want an excellent camera and battery.",
  "I want a phone that stays fast for at least four years.",
  "I don't want a curved display.",
  "I want a phone without unnecessary preinstalled apps.",
];

/** The short quiz asks only what changes the ranking most. Gaming is added for people who game. */
export const QUICK_KEYS: (keyof Answers)[] = ["budget", "usage", "gaming", "storage", "brands", "priorities"];

export function visibleQuestions(a: Answers): Question[] {
  if (a.quick) return QUESTIONS.filter((q) => QUICK_KEYS.includes(q.key) && (q.key !== "gaming" || a.usage.includes("gaming")));
  const gamesMaybe = a.usage.includes("gaming") || a.usage.includes("all") || a.usage.length === 0;
  return QUESTIONS.filter((q) => (q.key === "gaming" ? gamesMaybe : true));
}

export function isAnswered(q: Question, a: Answers): boolean {
  switch (q.key) {
    case "budget": return !!a.budget && (a.budget.max === null || a.budget.max > 0);
    case "usage": return a.usage.length > 0;
    case "camera": return a.camera.length > 0;
    case "features": case "priorities": case "notes": case "brands": return true;
    default: return !!a[q.key];
  }
}

export function validate(q: Question, a: Answers): string | null {
  if (q.key === "budget") {
    if (!a.budget) return "Pick a budget range or type your own to continue.";
    if (a.budget.max !== null && a.budget.max < 5000) return "Please enter a maximum budget of at least ₹5,000.";
    if (a.budget.max !== null && a.budget.max > 500000) return "That's above what we track. Choose “No budget limit” instead.";
    return null;
  }
  if (q.required && !isAnswered(q, a)) return q.type === "multi" ? "Choose at least one option to continue." : "Choose an option to continue.";
  if (q.key === "notes" && a.notes.length > 500) return "Please keep this under 500 characters.";
  return null;
}
