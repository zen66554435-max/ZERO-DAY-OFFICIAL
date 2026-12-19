import type { SVGProps } from 'react'

// ============================================================
// Icon — أيقونات SVG مضمّنة (بديل خفيف بدون تبعيات خارجية)
// كل أيقونة: 24x24، stroke قابلة للتخصيص عبر className
// ============================================================

export type IconName =
  | 'alert-triangle'
  | 'arrow-up'
  | 'bot'
  | 'check'
  | 'check-circle'
  | 'copy'
  | 'download'
  | 'external-link'
  | 'eye'
  | 'eye-off'
  | 'file-json'
  | 'file-text'
  | 'key-round'
  | 'loader'
  | 'menu'
  | 'message-square'
  | 'moon'
  | 'octagon-x'
  | 'pencil'
  | 'plus'
  | 'search'
  | 'settings'
  | 'settings-2'
  | 'shield-alert'
  | 'sparkles'
  | 'square'
  | 'sun'
  | 'trash'
  | 'user'
  | 'x'
  | 'x-circle'
  | 'zap'

const PATHS: Record<IconName, string> = {
  'alert-triangle':
    'm21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 20h16a2 2 0 0 0 1.73-2M12 9v4M12 17h.01',
  'arrow-up': 'M12 19V5M5 12l7-7 7 7',
  bot: 'M12 8V4H8m8 4V4h-4M4 12h16v4a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-4Zm4-4h8v4H8v-4Zm-6 6H2m20 0h-2M9 16h.01M15 16h.01',
  check: 'M20 6 9 17l-5-5',
  'check-circle': 'M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4 12 14.01l-3-3',
  copy: 'M8 8h12v12H8zM4 16V4h12',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  'external-link': 'M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  'eye-off':
    'M9.88 9.88a3 3 0 1 0 4.24 4.24m1.7-5.7C18 9.7 20 12 20 12s-3.5 7-10 7a9.7 9.7 0 0 1-5.3-1.6M6.1 6.1C3.6 7.7 2 12 2 12m0 0 1.6-1.6M22 22 2 2',
  'file-json': 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M10 12v5a2 2 0 1 1-4 0M16 12v5a2 2 0 1 0 4 0v-3a2 2 0 0 0-2-2h-1',
  'file-text': 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 13h8M8 17h5',
  'key-round':
    'M2 18v3c0 .6.4 1 1 1h4v-3h3v-3h2l1.4-1.4a6.5 6.5 0 1 0-4-4Zm12.5-8.5a1 1 0 1 1 2 0 1 1 0 0 1-2 0Z',
  loader: 'M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83',
  menu: 'M4 6h16M4 12h16M4 18h16',
  'message-square': 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10Z',
  moon: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z',
  'octagon-x': 'M7.86 2h8.28L22 7.86v8.28L16.14 22H7.86L2 16.14V7.86L7.86 2Zm1 6 6 6m0-6-6 6',
  pencil: 'M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z',
  plus: 'M5 12h14M12 5v14',
  search: 'm21 21-4.35-4.35M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z',
  settings:
    'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Zm-1 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  'settings-2': 'M20 7h-9M14 17H5m11-11a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM5 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z',
  'shield-alert': 'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1Zm-8-1v4m0 4h.01',
  sparkles: 'M9.94 14.06 4 8.12 8.12 4l5.94 5.94-4.12 4.12Zm7.94-7.94-1.5-3.5-1.5 3.5-3.5 1.5 3.5 1.5 1.5 3.5 1.5-3.5 3.5-1.5-3.5-1.5ZM6 16l-1 2-2 1 2 1 1 2 1-2 2-1-2-1-1-2Z',
  square: 'M5 5h14v14H5z',
  sun: 'M12 4V2m0 20v-2M4 12H2m20 0h-2M6 6 4.9 4.9M19.1 19.1 18 18M6 18l-1.1 1.1M19.1 4.9 18 6M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z',
  trash: 'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14ZM10 11v6M14 11v6',
  user: 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  x: 'M18 6 6 18M6 6l12 12',
  'x-circle': 'm21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 20h16a2 2 0 0 0 1.73-2M12 9v4M12 17h.01',
  zap: 'M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14Z',
}

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName
  className?: string
}

export function Icon({ name, className, ...rest }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      <path d={PATHS[name]} />
    </svg>
  )
}

// ============================================================
// أسماء متوافقة مع استخدام lucide السابق — للانتقال السلس
// ============================================================

export type NamedIconProps = Omit<IconProps, 'name'>

export function AlertTriangle(p: NamedIconProps) { return <Icon {...p} name="alert-triangle" /> }
export function ArrowUp(p: NamedIconProps) { return <Icon {...p} name="arrow-up" /> }
export function Bot(p: NamedIconProps) { return <Icon {...p} name="bot" /> }
export function Check(p: NamedIconProps) { return <Icon {...p} name="check" /> }
export function CheckCircle2(p: NamedIconProps) { return <Icon {...p} name="check-circle" /> }
export function Copy(p: NamedIconProps) { return <Icon {...p} name="copy" /> }
export function Download(p: NamedIconProps) { return <Icon {...p} name="download" /> }
export function ExternalLink(p: NamedIconProps) { return <Icon {...p} name="external-link" /> }
export function Eye(p: NamedIconProps) { return <Icon {...p} name="eye" /> }
export function EyeOff(p: NamedIconProps) { return <Icon {...p} name="eye-off" /> }
export function FileJson(p: NamedIconProps) { return <Icon {...p} name="file-json" /> }
export function FileText(p: NamedIconProps) { return <Icon {...p} name="file-text" /> }
export function KeyRound(p: NamedIconProps) { return <Icon {...p} name="key-round" /> }
export function Loader2(p: NamedIconProps) { return <Icon {...p} name="loader" className={`animate-spin ${p.className ?? ''}`} /> }
export function Menu(p: NamedIconProps) { return <Icon {...p} name="menu" /> }
export function MessageSquare(p: NamedIconProps) { return <Icon {...p} name="message-square" /> }
export function Moon(p: NamedIconProps) { return <Icon {...p} name="moon" /> }
export function OctagonX(p: NamedIconProps) { return <Icon {...p} name="octagon-x" /> }
export function Pencil(p: NamedIconProps) { return <Icon {...p} name="pencil" /> }
export function Plus(p: NamedIconProps) { return <Icon {...p} name="plus" /> }
export function Search(p: NamedIconProps) { return <Icon {...p} name="search" /> }
export function Settings(p: NamedIconProps) { return <Icon {...p} name="settings" /> }
export function Settings2(p: NamedIconProps) { return <Icon {...p} name="settings-2" /> }
export function ShieldAlert(p: NamedIconProps) { return <Icon {...p} name="shield-alert" /> }
export function Sparkles(p: NamedIconProps) { return <Icon {...p} name="sparkles" /> }
export function Square(p: NamedIconProps) { return <Icon {...p} name="square" fill={p.fill ?? 'none'} /> }
export function Sun(p: NamedIconProps) { return <Icon {...p} name="sun" /> }
export function Trash2(p: NamedIconProps) { return <Icon {...p} name="trash" /> }
export function User(p: NamedIconProps) { return <Icon {...p} name="user" /> }
export function X(p: NamedIconProps) { return <Icon {...p} name="x" /> }
export function XCircle(p: NamedIconProps) { return <Icon {...p} name="x-circle" /> }
export function Zap(p: NamedIconProps) { return <Icon {...p} name="zap" /> }
