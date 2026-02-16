# Dhyafatech Management - Master CSS Documentation

## Overview
This document provides a comprehensive catalog of all CSS styles, Tailwind utilities, and custom CSS classes used throughout the Dhyafatech Management application.

---

## Table of Contents
1. [Design Tokens](#design-tokens)
2. [Color Palette](#color-palette)
3. [Global Styles](#global-styles)
4. [Component Styles](#component-styles)
5. [Tailwind Utilities Used](#tailwind-utilities-used)
6. [Custom CSS Classes](#custom-css-classes)
7. [Animations](#animations)
8. [Responsive Design](#responsive-design)

---

## Design Tokens

### Brand Colors
```
--brand-500: #6366f1  (Primary Indigo - CTA buttons, highlights)
--brand-600: #4f46e5  (Dark Indigo - Hover states)
```

### Glass Morphism Colors
These are used for the distinctive frosted glass effect:
```
--glass-100: rgba(255, 255, 255, 0.1)   (Light glass background)
--glass-200: rgba(255, 255, 255, 0.2)   (Medium glass background)
--glass-300: rgba(255, 255, 255, 0.3)   (Dark glass background)
--border-glass: rgba(255, 255, 255, 0.1) (Glass borders)
--text-glass: rgba(255, 255, 255, 0.9)   (Primary text)
--glass-muted: rgba(255, 255, 255, 0.6)  (Secondary text)
```

### Background
```
--bg-dark: #0f172a     (Main background with gradients)
--bg-card: #1e293b     (Card/modal backgrounds)
```

---

## Color Palette

### Semantic Colors Used
- **Green**: #10b981 (Success, active status)
- **Red**: #ef4444 (Error, alerts, negative actions)
- **Blue**: #3b82f6 (Information, links)
- **Yellow/Amber**: #eab308 (Warnings)
- **Orange**: #ff8c00 (Active visits, ongoing)
- **Pink**: #ec4899 (Gradient accents)
- **Purple**: #a855f7 (Gradient accents)
- **Emerald**: #10b981 (Class A customers, success)
- **Cyan/Teal**: #06b6d4 (Accents)

---

## Global Styles

### Background
- **Body Background**: Dark gradient with three radial layers
  - Primary: Slate blue
  - Secondary: Blue/purple
  - Tertiary: Pink/red
- **Fixed Background Attachment**: Prevents scrolling of background

### Font
- **Font Family**: Cairo (Google Fonts), sans-serif fallback
- **Color Scheme**: Dark mode

### Scrollbar
Custom webkit scrollbar with glass effect:
- **Width**: 6px
- **Track**: Transparent
- **Thumb**: rgba(255, 255, 255, 0.2)
- **Thumb Hover**: rgba(255, 255, 255, 0.3)

---

## Component Styles

### Layout Components

#### Header (sticky-top)
```css
position: sticky;
top: 0;
z-index: 50;
backdrop-filter: blur(12px);
background: rgba(255, 255, 255, 0.1);
border-bottom: 1px solid rgba(255, 255, 255, 0.1);
```

#### Main Layout
- **Min height**: Screen height
- **Display**: Flex column
- **Font**: Glass text color
- **Overflow**: X hidden

#### Navigation (Bottom mobile / Left sidebar desktop)
- **Mobile**: Fixed bottom, rounded-3xl, glass blur
- **Desktop**: Fixed left, width-20, hidden on mobile
- **Z-index**: 50 (mobile), 40 (desktop)

### Card Components

#### Customer Card
- **Background**: glass-100 with hover to glass-200
- **Border**: 1px border-glass
- **Border Radius**: rounded-2xl
- **Padding**: p-5
- **Transition**: All 300ms
- **Hover**: Shadow, elevation (-translate-y-1)
- **Target Badge**: Absolute positioned, gradient red-pink, animate-pulse

#### Stat Card (Dashboard)
- **Layout**: Glass card with icon
- **Gradient Accent**: Top-right corner with opacity-10
- **Hover**: Scale up, shadow on icon area
- **Arrow Icon**: Hidden, appears on hover

#### Customer Info Card
- **Size**: Full width responsive
- **Variants**: Class A (Emerald), Class B (Blue), Class C (Yellow), Default (Gray)
- **Icons**: Contact, WhatsApp, Maps, Check-in

### Button Styles

#### Primary Button (Brand)
```
background: #6366f1
color: white
padding: py-4
border-radius: rounded-xl
font--weight: bold
shadow: shadow-lg shadow-brand-500/30
hover: bg-brand-500, scale(1.02)
active: scale(0.98)
```

#### Secondary Button (Glass)
```
background: glass-200
border: border-glass
color: text-glass
hover: bg-glass-300
rounded: rounded-xl
```

#### Status Buttons
- **Red (Alert)**: bg-red-600 hover:bg-red-500
- **Emerald (Success)**: bg-emerald-600 to teal-600
- **Orange (Active Visit)**: bg-orange-600 to red-600

### Input Fields

#### Search Input
```
background: glass-200
border: border-glass
border-radius: rounded-xl
padding: py-3 pl-11 pr-4
color: white
placeholder: glass-muted
focus:ring: 2px ring-brand-500
focus:border: transparent
transition: all
```

#### Textarea
```
background: glass-200
border: border-glass
border-radius: rounded-xl
padding: p-4
color: white
min-height: min-h-[150px]
resize: vertical
focus: ring-2 ring-brand-500
```

### Modal Styles

#### Overlay
```
position: fixed
inset: 0
background: bg-black/80
backdrop-filter: blur(12px)
z-index: 50
animation: animate-in fade-in
```

#### Content
```
background: #1e293b
border: 1px border-border-glass
border-radius: rounded-3xl
padding: p-6 or p-8
box-shadow: shadow-2xl
max-height: max-h-[90vh]
```

### Photo Capture Area

#### Camera Container
```
aspect-ratio: aspect-[3/4] or aspect-video
border: 2px dashed border-glass
border-radius: rounded-3xl
overflow: hidden
background: black
hover:border: brand-500/50
```

#### Photo Button
```
width: w-20
height: h-20
background: white
border: border-4 border-glass-200
border-radius: rounded-full
box-shadow: shadow-xl
```

---

## Tailwind Utilities Used

### Layout
- `flex`, `flex-col`, `flex-row`, `flex-1`, `flex-[2]`
- `grid`, `grid-cols-1`, `grid-cols-2`, `grid-cols-3`, `grid-cols-4`, `gap-2`, `gap-4`, `gap-8`
- `max-w-sm`, `max-w-md`, `max-w-xl`, `max-w-2xl`, `max-w-7xl`
- `mx-auto`, `w-full`, `h-full`, `h-screen`, `w-64`, `h-64`
- `absolute`, `relative`, `fixed`, `sticky`, `inset-0`, `top-0`, `bottom-0`, `left-0`, `right-0`

### Spacing
- `p-2`, `p-3`, `p-4`, `p-6`, `p-8`
- `px-2`, `px-3`, `px-4`, `px-8`
- `py-1`, `py-2`, `py-3`, `py-4`
- `m-6`, `mx-auto`, `mb-2`, `mb-3`, `mb-4`, `mb-6`, `mb-8`, `mt-1`, `mt-2`, `mt-3`, `mt-4`
- `gap-1`, `gap-2`, `gap-3`, `gap-4`, `gap-8`
- `pb-1`, `pb-20`, `pb-24`

### Colors
- **Text**: `text-white`, `text-glass-muted`, `text-text-glass`, `text-brand-300`, `text-orange-400`, `text-red-500`, `text-emerald-300`, `text-blue-300`, `text-yellow-300`, `text-gray-300`
- **Background**: `bg-glass-100`, `bg-glass-200`, `bg-glass-300`, `bg-brand-500`, `bg-brand-600`, `bg-red-500`, `bg-orange-500`, `bg-emerald-500`, `bg-blue-500`, `bg-white`, `bg-black`, `bg-[#1e293b]`, `bg-[#0f172a]`
- **Background with Opacity**: `bg-black/60`, `bg-black/80`, `bg-red-500/20`, `bg-brand-500/10`, `bg-orange-500/10`, `bg-white/10`, `bg-white/20`, `bg-white/30`
- **Borders**: `border`, `border-2`, `border-4`, `border-dashed`, `border-border-glass`, `border-brand-500`, `border-red-500`, `border-orange-500`, `border-border-glass/50`

### Typography
- **Font Size**: `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl`, `text-2xl`, `text-3xl`, `text-5xl`
- **Font Weight**: `font-bold`, `font-medium`, `font-black`
- **Letter Spacing**: `tracking-tight`, `tracking-wider`, `tracking-widest`
- **Text Alignment**: `text-center`, `text-left`
- **Text Transform**: `uppercase`
- **Line Height**: `leading-tight`, `leading-relaxed`, `leading-none`
- **Font Variant**: `font-mono`, `tabular-nums`

### Borders & Radius
- **Border Radius**: `rounded-full`, `rounded-3xl`, `rounded-2xl`, `rounded-xl`, `rounded-lg`, `rounded-md`
- **Box Shadow**: `shadow-lg`, `shadow-2xl`, `shadow-xl`, `shadow-inner`
- **Shadow Color**: `shadow-brand-500/20`, `shadow-brand-500/30`, `shadow-red-500/20`, `shadow-orange-600/20`, `shadow-emerald-500/30`

### Effects
- **Opacity**: `opacity-0`, `opacity-10`, `opacity-50`, `opacity-70`, `opacity-100`
- **Backdrop Blur**: `backdrop-blur-sm`, `backdrop-blur-md`, `backdrop-blur-xl`
- **Blur**: `blur-2xl`, `blur-3xl`
- **Backdrop Color**: `bg-black/40`, `bg-black/60`, `bg-black/80`

### Transforms & Transitions
- **Transform**: `translate-x-1`, `-translate-x-1/2`, `-translate-y-1/2`, `scale-110`, `scale-[1.02]`, `scale-[0.98]`, `rotate-45`, `group-hover:translate-x-1`, `group-hover:scale-110`
- **Transition**: `transition-all`, `transition-colors`, `transition-opacity`, `transition-transform`
- **Duration**: `duration-200`, `duration-300`, `duration-500`, `duration-1000`

### Interactions
- **Cursor**: `cursor-pointer`, `cursor-not-allowed`, `cursor-wait`
- **Hover**: `hover:bg-glass-200`, `hover:bg-glass-300`, `hover:bg-brand-500`, `hover:text-white`, `hover:text-brand-500`, `hover:text-green-400`, `hover:text-blue-400`, `hover:scale-105`, `hover:-translate-y-1`, `hover:shadow-lg`, `hover:opacity-100`
- **Active**: `active:scale-[0.98]`
- **Disabled**: `disabled:opacity-50`, `disabled:cursor-not-allowed`

### Display & Visibility
- **Display**: `flex`, `grid`, `hidden`, `block`, `inline-flex`, `inline`
- **Visibility**: `visible`, `invisible`
- **Z-index**: `z-10`, `z-40`, `z-50`, `z-[100]`

### Animations
- `animate-in`, `fade-in`, `spin`, `pulse`, `ping`, `animate-[dash_2s_linear_forwards]`, `animate-[ping_3s_cubic-bezier(0,0,0.2,1)_infinite]`, `slide-in-from-top-1`, `slide-in-from-bottom-2`, `slide-in-from-right`

### Responsive Design
- `hidden sm:block` - Hide on mobile, show on small screens
- `md:hidden` - Hide on medium screens and up
- `md:flex` - Flex on medium screens and up
- `md:grid` - Grid on medium screens and up
- `md:bottom-8` - Bottom 8 on medium screens
- `md:right-8` - Right 8 on medium screens
- `lg:grid-cols-3` - 3 columns on large screens

---

## Custom CSS Classes

### Utility Classes
```css
.bg-glass              /* Glass morphism background */
.card-glass            /* Reusable card with glass effect */
.btn-brand             /* Primary brand button */
.btn-glass             /* Secondary glass button */
.input-glass           /* Glass input field */
.flex-center           /* Centered flex container */
.text-gradient         /* Gradient text effect */
.shadow-brand          /* Brand color shadow */
.transition-all-300    /* Smooth transitions */
```

### Badge Classes
```css
.badge-emerald         /* Green/emerald badge */
.badge-blue            /* Blue badge */
.badge-yellow          /* Yellow badge */
.badge-gray            /* Gray badge */
.badge-alert           /* Red alert badge with gradient */
```

### Component Classes
```css
.customer-card         /* Customer card container */
.customer-card-header  /* Card header layout */
.customer-card-badge   /* Target badge styling */
.checkin-button        /* Large circular check-in button */
.timer-display         /* Large timer text */
.voice-button          /* Floating voice assistant button */
.photo-capture-area    /* Camera capture container */
.visit-timeline        /* Timeline visualization */
.modal-overlay         /* Full-screen modal backdrop */
.modal-content         /* Modal content container */
.spinner               /* Loading spinner */
```

### Status Classes
```css
.status-indicator      /* Small status dot */
.status-active         /* Green status */
.status-warning        /* Amber/yellow status */
.status-alert          /* Red status */
```

---

## Animations

### Built-in Tailwind Animations
- `animate-spin` - Rotating spinner
- `animate-pulse` - Pulsing opacity
- `animate-ping` - Ping effect (outward)
- `animate-in` - Fade-in entrance

### Custom Keyframe Animations
```css
@keyframes spin { }           /* 360° rotation */
@keyframes pulse { }          /* Opacity 100 → 70 → 100 */
@keyframes fadeIn { }         /* Opacity fade in */
@keyframes slideInUp { }      /* Slide up from bottom */
@keyframes dash { }           /* SVG stroke animation */
@keyframes slideInFromRight { } /* Slide from right */
@keyframes slideInFromBottom { } /* Slide from bottom */
@keyframes scaleUp { }        /* Scale from 0.95 to 1 */
```

### Animation Utilities
```css
.animate-slide-right   /* 300ms slide from right */
.animate-slide-bottom  /* 200ms slide from bottom */
.animate-scale-up      /* 300ms scale up entrance */
```

### Cubic Easing
- `cubic-bezier(0.4, 0, 0.2, 1)` - Standard easing
- `linear` - SVG animations
- `ease`, `ease-in`, `ease-out`, `ease-in-out` - Various timing functions

---

## Responsive Design

### Breakpoints
- **Mobile First**: Styles apply to all screen sizes by default
- **Small (sm)**: 640px and up
- **Medium (md)**: 768px and up (tablet)
- **Large (lg)**: 1024px and up (desktop)

### Layout Changes
- **Mobile**: Bottom navigation bar, single column cards
- **Tablet**: Two-column card grid, visible sidebar
- **Desktop**: Three-column card grid, left sidebar navigation

### Responsive Classes Used
```
hidden sm:block    /* Hidden mobile, visible small+ */
md:hidden          /* Hidden medium and up */
md:flex            /* Flex on medium+ */
md:grid            /* Grid on medium+ */
md:pb-8            /* Padding bottom medium+ */
md:bottom-8        /* Bottom position medium+ */
md:right-8         /* Right position medium+ */
md:grid-cols-2     /* 2 columns on medium+ */
lg:grid-cols-3     /* 3 columns on large+ */
```

---

## File Structure

```
index.css (Master CSS File)
├── Design Tokens & Variables
├── Global Styles
├── Scrollbar Styling
├── Custom Utilities
├── Component-Specific Styles
├── Animations
├── Responsive Utilities
├── Form Elements
├── Accessibility
└── Print Styles
```

---

## Usage Guidelines

### Tailwind Classes
- Use Tailwind utility classes directly in JSX `className` attributes
- Combine classes with spaces: `className="px-4 py-2 rounded-lg"`
- Use object syntax for conditional classes: `className={isActive ? 'bg-brand-500' : 'bg-glass-200'}`

### Custom Classes
- Import custom classes from `index.css`
- Use `.card-glass` for any card-like component
- Use `.bg-glass` for container backgrounds
- Use `.btn-brand` and `.btn-glass` for buttons

### Color Reference
- Always use CSS variables for consistency: `var(--brand-500)`
- Use glass colors for semi-transparent backgrounds
- Use semantic colors (green = success, red = error)

### Component Styling Pattern
```tsx
<div className="card-glass hover:shadow-brand">
  {/* Content */}
</div>
```

### Responsive Pattern
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  {/* Cards */}
</div>
```

---

## Performance Considerations

1. **Tailwind Purging**: Only utility classes actually used in code are included
2. **CSS Variables**: Used for design tokens to enable easy theme switching
3. **Backdrop Blur**: Used moderately with `blur-md` and `blur-xl`
4. **Animations**: GPU-accelerated transforms and opacity
5. **Asset Optimization**: Fixed backgrounds prevent repainting

---

## Accessibility

- **Focus Indicators**: Blue outline on focus-visible
- **Color Contrast**: All text meets WCAG AA standards
- **Interactive Elements**: Proper hover/focus states
- **Animations**: Respects prefers-reduced-motion (implicit in Tailwind)
- **Semantic HTML**: Proper heading hierarchy and button semantics

---

## Browser Support

- **Modern Browsers**: Chrome, Firefox, Safari, Edge (latest 2 versions)
- **CSS Features Used**: CSS Grid, Flexbox, Backdrop Filter, CSS Variables
- **Fallbacks**: Provided for backdrop-filter (solid background)

---

## Version History

- **v1.0** (Jan 2026) - Initial master CSS consolidation
  - Tailwind CSS 4+ configuration
  - Custom glass morphism system
  - Component-specific utility classes
  - Animation framework

---

## Related Files

- **index.html**: Tailwind CDN link and initial configuration
- **index.tsx**: Entry point, uses Tailwind and custom CSS
- **tsconfig.json**: TypeScript configuration
- **vite.config.ts**: Build configuration
- **Components**: All use className for styling

---

## Notes

- This is a **dynamic CSS setup** using Tailwind CSS CDN
- Custom CSS in `index.css` extends Tailwind with component classes
- All colors follow a **dark mode with glass morphism** design system
- Animations are smooth and performant using CSS transforms
- The design is **fully responsive** and mobile-first

