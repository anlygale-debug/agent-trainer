import { createElement } from "react";
import {
  Heart,
  Feather,
  Cloud,
  Droplet,
  Sparkles,
  Sprout,
  Leaf,
  Sun,
  Moon,
  Flame,
  Star,
  Lightbulb,
  Compass,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  Heart,
  Feather,
  Cloud,
  Droplet,
  Sparkles,
  Sprout,
  Leaf,
  Sun,
  Moon,
  Flame,
  Star,
  Lightbulb,
  Compass,
};

function pickIcon(name: string): LucideIcon {
  return ICON_MAP[name] || Sparkles;
}

export function AgentIcon({
  name,
  size = 14,
  strokeWidth = 1.6,
  className,
}: {
  name: string;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  return createElement(pickIcon(name), {
    size,
    strokeWidth,
    className: `shrink-0 ${className ?? ""}`,
  });
}
