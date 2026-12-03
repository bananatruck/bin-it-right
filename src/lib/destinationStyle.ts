import {
  Apple,
  BatteryCharging,
  CircleHelp,
  Cpu,
  Lightbulb,
  PaintBucket,
  Droplets,
  FlaskConical,
  HandHeart,
  Ban,
  BedDouble,
  Pill,
  Recycle,
  Trash2,
  TreePine,
  Truck,
  type LucideIcon,
} from 'lucide-react'
import type { DestinationId } from '@/data/schema'

// Colour is never the only signal: every destination also has a text label and an icon.
// Colour carries one meaning on this page. A filled panel is a cart at the kerb (blue, green, trash grey)
// or a hazardous drop-off (amber, every one of them on the City's Hazardous Waste 101 pages).
// A panel in the page's own surface colour with a heavy outline means "take it somewhere"; a dashed outline
// means the City gives no place. Those two follow the light or dark theme; the filled panels keep their colours.
// `slab` is the panel background and `ink` the text on it (all pass WCAG AA; white on green is 5.1:1).
// None of these is the site's green accent (#2fbf71), which is theme only and never marks a cart.
export interface DestinationStyle {
  slab: string
  ink: string
  icon: LucideIcon
  // Outlined instead of filled: a drop-off or pickup elsewhere, not a cart and not a hazard.
  outlined: boolean
  // Dashed outline for destinations where the City gives no place to take the item.
  uncertain: boolean
}

// Destinations that depend on City collection service, where a private hauler's rules may differ.
// Public drop-offs (hazardous waste, e-waste, batteries, bulbs, medical, mattress, Treecycling, donation) do not.
export const CITY_SERVICE_DESTINATIONS: ReadonlySet<DestinationId> = new Set<DestinationId>([
  'blue-cart',
  'green-cart',
  'trash-cart',
  'special-collection',
  'used-oil',
  'no-cart',
])

const CART_BLUE = '#1D5FD1'
const CART_GREEN = '#2F7D3A'
const KERB_GREY = '#4A5560'
const HAZARD_AMBER = '#F2A900'
const ASPHALT = '#151413'
const WHITE = '#FFFFFF'
const SURFACE = 'var(--paper)'
const PAGE_INK = 'var(--ink)'

const cart = (slab: string, icon: LucideIcon): DestinationStyle => ({ slab, ink: WHITE, icon, outlined: false, uncertain: false })
const hazard = (icon: LucideIcon): DestinationStyle => ({ slab: HAZARD_AMBER, ink: ASPHALT, icon, outlined: false, uncertain: false })
const elsewhere = (icon: LucideIcon): DestinationStyle => ({ slab: SURFACE, ink: PAGE_INK, icon, outlined: true, uncertain: false })
const unknown = (icon: LucideIcon): DestinationStyle => ({ slab: SURFACE, ink: PAGE_INK, icon, outlined: true, uncertain: true })

export const DESTINATION_STYLE: Record<DestinationId, DestinationStyle> = {
  'blue-cart': cart(CART_BLUE, Recycle),
  'green-cart': cart(CART_GREEN, Apple),
  'trash-cart': cart(KERB_GREY, Trash2),
  'special-collection': elsewhere(Truck),
  'hazardous-dropoff': hazard(FlaskConical),
  'paintcare-dropoff': hazard(PaintBucket),
  'e-waste-dropoff': hazard(Cpu),
  'battery-dropoff': hazard(BatteryCharging),
  'bulb-dropoff': hazard(Lightbulb),
  'medical-dropoff': hazard(Pill),
  'used-oil': hazard(Droplets),
  'mattress-dropoff': elsewhere(BedDouble),
  treecycling: elsewhere(TreePine),
  donate: elsewhere(HandHeart),
  'no-cart': unknown(Ban),
  'ask-the-city': unknown(CircleHelp),
}

// Class names for a panel or swatch of this destination: `base`, plus `base--outlined` or `base--uncertain`.
export function panelClass(base: string, style: DestinationStyle): string {
  if (style.uncertain) return `${base} ${base}--outlined ${base}--uncertain`
  if (style.outlined) return `${base} ${base}--outlined`
  return base
}
