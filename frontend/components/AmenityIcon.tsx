import {
  Car,
  Dumbbell,
  Flame,
  KeyRound,
  Laptop,
  Snowflake,
  Sparkles,
  Sun,
  Umbrella,
  Utensils,
  WashingMachine,
  Waves,
  Wifi,
  Zap,
  CheckCircle2,
} from "lucide-react";

interface AmenityIconProps {
  name: string;
  className?: string;
}

export function AmenityIcon({ name, className = "w-5 h-5" }: AmenityIconProps) {
  switch (name) {
    case "wifi":
      return <Wifi className={className} strokeWidth={1.75} />;
    case "utensils":
      return <Utensils className={className} strokeWidth={1.75} />;
    case "washing-machine":
      return <WashingMachine className={className} strokeWidth={1.75} />;
    case "snowflake":
      return <Snowflake className={className} strokeWidth={1.75} />;
    case "laptop":
      return <Laptop className={className} strokeWidth={1.75} />;
    case "car":
      return <Car className={className} strokeWidth={1.75} />;
    case "waves":
      return <Waves className={className} strokeWidth={1.75} />;
    case "sparkles":
      return <Sparkles className={className} strokeWidth={1.75} />;
    case "zap":
      return <Zap className={className} strokeWidth={1.75} />;
    case "dumbbell":
      return <Dumbbell className={className} strokeWidth={1.75} />;
    case "flame":
      return <Flame className={className} strokeWidth={1.75} />;
    case "sun":
      return <Sun className={className} strokeWidth={1.75} />;
    case "umbrella":
      return <Umbrella className={className} strokeWidth={1.75} />;
    case "key-round":
      return <KeyRound className={className} strokeWidth={1.75} />;
    default:
      return <CheckCircle2 className={className} strokeWidth={1.75} />;
  }
}
