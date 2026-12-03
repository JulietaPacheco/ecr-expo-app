import {
  Activity,
  AlarmClock,
  ArrowLeftRight,
  ArrowRight,
  AtSign,
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CirclePlus,
  Clipboard,
  CloudDownload,
  Download,
  ExternalLink,
  File,
  FileText,
  House,
  Link,
  List,
  type LucideIcon,
  Mail,
  MailOpen,
  MessageCircleMore,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Send,
  Settings,
  Sheet,
  ShieldCheck,
  Sparkles,
  SquareKanban,
  Star,
  Stethoscope,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react-native';

/**
 * Inline SVG icons (lucide). They don't depend on an icon font, so they render
 * the same on iOS, Android and the static web build.
 */
const ICONS = {
  add: Plus,
  'add-circle': CirclePlus,
  alarm: AlarmClock,
  alert: CircleAlert,
  'arrow-forward': ArrowRight,
  attach: Paperclip,
  board: SquareKanban,
  briefcase: Briefcase,
  check: Check,
  'chevron-back': ChevronLeft,
  'chevron-forward': ChevronRight,
  clipboard: Clipboard,
  close: X,
  'cloud-download': CloudDownload,
  download: Download,
  edit: Pencil,
  email: AtSign,
  external: ExternalLink,
  feedback: MessageCircleMore,
  file: File,
  'file-text': FileText,
  grid: Sheet,
  home: House,
  link: Link,
  list: List,
  mail: Mail,
  'mail-open': MailOpen,
  people: Users,
  pulse: Activity,
  search: Search,
  send: Send,
  settings: Settings,
  shield: ShieldCheck,
  sparkles: Sparkles,
  star: Star,
  stethoscope: Stethoscope,
  swap: ArrowLeftRight,
  trash: Trash2,
  upload: Upload,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 18,
  color = 'currentColor',
  filled,
  strokeWidth = 2,
}: {
  name: IconName;
  size?: number;
  color?: string;
  /** Fill the shape (e.g. a solid star) */
  filled?: boolean;
  strokeWidth?: number;
}) {
  const Cmp = ICONS[name];
  return <Cmp size={size} color={color} strokeWidth={strokeWidth} fill={filled ? color : 'none'} />;
}
