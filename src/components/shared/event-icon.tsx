import {
  ArrowDownToLineIcon,
  BadgeCheckIcon,
  CircleCheckIcon,
  CirclePlayIcon,
  CreditCardIcon,
  DownloadIcon,
  ExternalLinkIcon,
  EyeIcon,
  GraduationCapIcon,
  HeartIcon,
  KeyRoundIcon,
  ListIcon,
  LogInIcon,
  MegaphoneIcon,
  PackageIcon,
  PencilLineIcon,
  PlayIcon,
  SearchIcon,
  SendIcon,
  Share2Icon,
  ShoppingCartIcon,
  TimerIcon,
  Undo2Icon,
  UserPlusIcon,
  UserRoundPlusIcon,
  UsersIcon,
  ZapIcon,
  type LucideIcon,
} from "lucide-react";
import type { EventIcon as EventIconName } from "@/config/events";
import { cn } from "@/lib/utils";

const ICONS: Record<EventIconName, LucideIcon> = {
  eye: EyeIcon,
  "log-in": LogInIcon,
  "user-round-plus": UserRoundPlusIcon,
  timer: TimerIcon,
  "arrow-down-to-line": ArrowDownToLineIcon,
  "external-link": ExternalLinkIcon,
  download: DownloadIcon,
  "pencil-line": PencilLineIcon,
  send: SendIcon,
  search: SearchIcon,
  play: PlayIcon,
  "circle-play": CirclePlayIcon,
  "circle-check": CircleCheckIcon,
  "user-plus": UserPlusIcon,
  "key-round": KeyRoundIcon,
  "badge-check": BadgeCheckIcon,
  "shopping-cart": ShoppingCartIcon,
  "credit-card": CreditCardIcon,
  package: PackageIcon,
  list: ListIcon,
  "undo-2": Undo2Icon,
  "share-2": Share2Icon,
  "graduation-cap": GraduationCapIcon,
  users: UsersIcon,
  megaphone: MegaphoneIcon,
  heart: HeartIcon,
  zap: ZapIcon,
};

/** An event's icon (src/config/events.ts), decorative: its label always says what it is. */
export function EventIcon({ name, className }: { name: EventIconName; className?: string }) {
  const Icon = ICONS[name];
  return <Icon className={cn("size-3.5 shrink-0", className)} aria-hidden="true" />;
}
