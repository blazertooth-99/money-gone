import {
  ArrowLeftRight,
  Briefcase,
  Car,
  CircleEllipsis,
  Film,
  HeartPulse,
  Receipt,
  ShoppingBag,
  Sparkles,
  Store,
  Utensils,
  Wallet,
  Zap,
} from "lucide-react-native";

interface CategoryIconProps {
  name?: string | null;
  size?: number;
  color: string;
}

export function CategoryIcon({ name, size = 18, color }: CategoryIconProps) {
  switch (name) {
    case "utensils":
      return <Utensils size={size} color={color} strokeWidth={1.9} />;
    case "car":
      return <Car size={size} color={color} strokeWidth={1.9} />;
    case "shopping-bag":
      return <ShoppingBag size={size} color={color} strokeWidth={1.9} />;
    case "zap":
      return <Zap size={size} color={color} strokeWidth={1.9} />;
    case "heart-pulse":
      return <HeartPulse size={size} color={color} strokeWidth={1.9} />;
    case "film":
      return <Film size={size} color={color} strokeWidth={1.9} />;
    case "arrow-left-right":
      return <ArrowLeftRight size={size} color={color} strokeWidth={1.9} />;
    case "circle-ellipsis":
      return <CircleEllipsis size={size} color={color} strokeWidth={1.9} />;
    case "briefcase":
      return <Briefcase size={size} color={color} strokeWidth={1.9} />;
    case "sparkles":
      return <Sparkles size={size} color={color} strokeWidth={1.9} />;
    case "store":
      return <Store size={size} color={color} strokeWidth={1.9} />;
    case "wallet":
      return <Wallet size={size} color={color} strokeWidth={1.9} />;
    default:
      return <Receipt size={size} color={color} strokeWidth={1.9} />;
  }
}
