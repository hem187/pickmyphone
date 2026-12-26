import { Archive, BadgePercent, Ban, Battery, BatteryCharging, BatteryFull, BatteryMedium, Briefcase, CalendarClock, Camera, Check, Circle, Clapperboard, Cpu, CreditCard, Crosshair, Database, Droplets, Eraser, Feather, Fingerprint, Flame, Gamepad2, Gem, GraduationCap, Hammer, Hand, HardDrive, HelpCircle, Infinity, Layers, Maximize2, Meh, MessageCircle, Minimize2, Minus, Monitor, Moon, Mountain, Nfc, Plug, Puzzle, Radio, Repeat, Rocket, Share2, Shield, ShieldCheck, Signal, SlidersHorizontal, Smartphone, Smile, Sparkles, Sun, Tag, Timer, Trophy, User, Video, Volume2, Wallet, Zap, ZoomIn } from "lucide-react";
import type { LucideProps } from "lucide-react";

const MAP: Record<string, React.ComponentType<LucideProps>> = { Archive, BadgePercent, Ban, Battery, BatteryCharging, BatteryFull, BatteryMedium, Briefcase, CalendarClock, Camera, Check, Circle, Clapperboard, Cpu, CreditCard, Crosshair, Database, Droplets, Eraser, Feather, Fingerprint, Flame, Gamepad2, Gem, GraduationCap, Hammer, Hand, HardDrive, HelpCircle, Infinity, Layers, Maximize2, Meh, MessageCircle, Minimize2, Minus, Monitor, Moon, Mountain, Nfc, Plug, Puzzle, Radio, Repeat, Rocket, Share2, Shield, ShieldCheck, Signal, SlidersHorizontal, Smartphone, Smile, Sparkles, Sun, Tag, Timer, Trophy, User, Video, Volume2, Wallet, Zap, ZoomIn };

export function Icon({ name, ...props }: { name: string } & LucideProps) {
  const C = MAP[name] ?? Circle;
  return <C aria-hidden="true" {...props} />;
}
