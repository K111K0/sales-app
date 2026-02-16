# Premium Light Mode Glassmorphism Style Guide

## Overview

The application now features a sophisticated **premium light mode** with advanced **glassmorphism effects**. This design system provides a modern, clean, and professional appearance while maintaining excellent accessibility and performance.

## Color System

### Base Colors

```css
/* Premium White Background */
--app-bg: #ffffff

/* Surface Layers (with increasing opacity) */
--surface-1: rgba(255, 255, 255, 0.98)    /* Primary surface */
--surface-2: rgba(255, 255, 255, 0.95)    /* Elevated surface */
--surface-3: rgba(248, 250, 252, 0.92)    /* Alternative surface */
--surface-elevated: rgba(255, 255, 255, 0.99) /* Top layer */
```

### Brand Colors

- **Primary Brand**: `#6366f1` (Indigo)
- **Brand 600**: `#4f46e5` (Darker Indigo)
- **Brand 400**: `#818cf8` (Lighter Indigo)

### Accent Colors

```css
--accent-emerald: #10b981     /* Success, positive */
--accent-blue: #3b82f6        /* Info, secondary */
--accent-purple: #a855f7      /* Premium, interactive */
--accent-pink: #ec4899        /* Alert, attention */
```

### Text Colors

```css
--text-strong: #0f172a        /* Primary text, headings */
--text-primary: #1e293b       /* Standard text */
--text-muted: rgba(15, 23, 42, 0.65)      /* Secondary text */
--text-subtle: rgba(15, 23, 42, 0.45)     /* Tertiary text */
```

### Border Colors

```css
--border-soft: rgba(15, 23, 42, 0.06)     /* Very subtle borders */
--border-medium: rgba(15, 23, 42, 0.12)   /* Standard borders */
--border-glass: rgba(15, 23, 42, 0.08)    /* Glass effect borders */
```

## Glassmorphism Effects

### Backdrop Blur Levels

```css
--blur-light: blur(8px)       /* Subtle blur for text overlays */
--blur-medium: blur(12px)     /* Standard blur for cards */
--blur-strong: blur(16px)     /* Strong blur for modal overlays */
```

### Shadow System

The application uses a **premium shadow system** for depth and glassmorphism:

```css
box-shadow: var(--glass-sm)   /* 0 4px 6px for small elements */
box-shadow: var(--glass-md)   /* 0 10px 15px for medium elements */
box-shadow: var(--glass-lg)   /* 0 20px 25px for large cards/modals */
box-shadow: var(--glass-xl)   /* 0 25px 50px for maximum depth */
```

## Component Classes

### Cards & Surfaces

#### `.card-glass`
Premium glass effect card with moderate blur and subtle shadow.
```html
<div class="card-glass">
  <!-- Content -->
</div>
```
- Base: `rgba(255, 255, 255, 0.98)`
- Border: 1px solid `var(--border-glass)`
- Blur: `var(--blur-medium)`
- Shadow: `var(--glass-md)`
- Hover: Lifts with enhanced shadow

#### `.card-premium`
Premium card with gradient background and elevated glass effect.
```html
<div class="card-premium">
  <!-- Content -->
</div>
```
- Gradient: 135deg from white to light gray
- Enhanced glassmorphism
- Premium elevation on hover

#### `.glass-premium-sm`, `.glass-premium-md`, `.glass-premium-lg`
Size-variant premium glass containers.

### Buttons

#### `.btn-brand`
Primary brand button with gradient and premium styling.
```html
<button class="btn-brand">Action</button>
```
- Gradient: Brand 500 → Brand 600
- Shadow: `var(--glass-sm)`
- Hover: Enhanced shadow and lift effect

#### `.btn-glass`
Secondary glass button for tertiary actions.
```html
<button class="btn-glass">Secondary</button>
```
- Background: `var(--surface-1)`
- Border: 1px `var(--border-glass)`
- Hover: Lighter background with enhanced shadow

#### `.btn-glass-outline`
Minimal outline button with subtle styling.
```html
<button class="btn-glass-outline">Minimal</button>
```

#### `.btn-premium-solid` & `.btn-premium-ghost`
Advanced button variants for comprehensive design control.

### Forms

#### `.input-glass`
Premium input field with glassmorphic styling.
```html
<input class="input-glass" type="text" placeholder="Enter text" />
```
- Background: `var(--surface-2)`
- Focus: Brand color ring with purple light background
- Backdrop blur for subtle glass effect

#### `.input-premium`
Enhanced input with gradient background.
```html
<input class="input-premium" type="text" />
```
- Gradient background
- Premium focus state
- Enhanced accessibility

#### `textarea.glass-input`
Premium textarea with glass effect.
```html
<textarea class="glass-input" placeholder="Message..."></textarea>
```

### Badges

#### Color Variants
- `.badge-emerald` - Success, positive actions
- `.badge-blue` - Info, secondary info
- `.badge-purple` - Premium, special status
- `.badge-yellow` - Warning
- `.badge-gray` - Neutral, muted status
- `.badge-alert` - Alert, error state (animated)

#### Premium Variants
- `.badge-premium-success` - Enhanced success badge
- `.badge-premium-info` - Enhanced info badge
- `.badge-premium-warning` - Enhanced warning badge
- `.badge-premium-danger` - Enhanced danger badge

### Status Indicators

#### `.status-indicator`
Animated circular status markers.
```html
<span class="status-indicator status-active"></span>
```
- Available classes: `status-active`, `status-warning`, `status-alert`

### Navigation

#### `.nav-item`
Premium navigation item with purple accent on hover.
```html
<div class="nav-item active">Navigation Item</div>
```
- Hover: Purple light background with text color change

### Headers

#### `.header-sticky`
Sticky header with glassmorphic effect.
```html
<header class="header-sticky">
  <!-- Navigation -->
</header>
```
- Sticky positioning at top
- Premium blur and border
- Subtle top shadow

### Modals

#### `.modal-overlay`
Premium modal overlay with subtle blur.
```html
<div class="modal-overlay">
  <div class="modal-content">
    <!-- Modal content -->
  </div>
</div>
```
- Background: `rgba(0, 0, 0, 0.4)` (lighter than before)
- Backdrop blur: `var(--blur-light)`

#### `.modal-content`
Premium modal content with gradient and glass effect.
```html
<div class="modal-content">
  <!-- Content -->
</div>
```
- Gradient background
- Premium glass border and shadow
- Enhanced animations

## Animation Classes

### Entrance Animations
- `.animate-slide-right` - Slide in from right
- `.animate-slide-bottom` - Slide in from bottom
- `.animate-scale-up` - Scale up with fade in

### Hover Effects
- `.hover-lift` - Lifts up on hover with enhanced shadow
- `.hover-glow-brand` - Glows with brand color
- `.hover-glow-emerald` - Glows with emerald color

## Utility Classes

### Text Effects
- `.text-gradient` - Gradient text (brand to pink)
- `.text-shadow-subtle` - Subtle text shadow
- `.text-shadow-sm` - Small text shadow
- `.text-strong` - Strong text weight

### Dividers
- `.divider-glass` - Subtle glassmorphic divider
- `.divider-premium` - Premium gradient divider

## Usage Examples

### Premium Card with Content
```jsx
<div class="card-premium p-6 rounded-2xl">
  <h2 class="text-strong text-lg font-bold mb-4">Premium Card</h2>
  <p class="text-muted mb-4">This is a beautiful glassmorphic card.</p>
  <button class="btn-brand">Action</button>
</div>
```

### Form Group
```jsx
<div class="space-y-4">
  <label class="block text-strong mb-2">Your Name</label>
  <input 
    class="input-premium w-full" 
    type="text" 
    placeholder="Enter your name"
  />
  <button class="btn-brand w-full">Submit</button>
</div>
```

### Status Badge
```jsx
<div class="flex items-center gap-2">
  <span class="status-indicator status-active"></span>
  <span class="badge-emerald">Active</span>
</div>
```

### Navigation Structure
```jsx
<nav class="header-sticky">
  <div class="nav-item active">Home</div>
  <div class="nav-item">About</div>
  <div class="nav-item">Contact</div>
</nav>
```

## Design Principles

### 1. **Clarity**
- High contrast text on light backgrounds
- Clear visual hierarchy with color and typography
- Transparent layers reveal content below

### 2. **Premium Feel**
- Refined shadows for depth perception
- Smooth gradients and premium transitions
- Sophisticated color palette with restrained use of accents

### 3. **Accessibility**
- All text meets WCAG AA contrast requirements
- Focus states clearly visible with purple accent
- Readable fonts with adequate sizing

### 4. **Performance**
- Glassmorphism using CSS backdrop-filter (GPU-accelerated)
- Minimal animations for smooth 60fps performance
- Optimized shadow system with precise values

### 5. **Responsiveness**
- Mobile-first design approach
- Touch-friendly button and input sizes (min 44px)
- Responsive spacing and typography scales

## Tailwind Integration

The following Tailwind utilities are available:

```tailwind
/* Colors */
bg-glass-50, bg-glass-100, bg-glass-200, bg-glass-300
border-glass
text-glass-text, text-glass-muted

/* Brand */
bg-brand-400, bg-brand-500, bg-brand-600
text-brand-500, text-brand-600

/* Accents */
bg-accent-emerald, bg-accent-blue, bg-accent-purple, bg-accent-pink

/* Premium */
bg-premium-light, bg-premium-50, bg-premium-100, bg-premium-200

/* Shadow */
shadow-glass-sm, shadow-glass-md, shadow-glass-lg, shadow-glass-xl
shadow-glow-brand, shadow-glow-emerald

/* Backdrop Blur */
backdrop-blur-xs, backdrop-blur-sm, backdrop-blur-md, backdrop-blur-lg, backdrop-blur-xl
```

## Dark Mode Support

The entire system supports dark mode. When dark mode is enabled:
- All colors automatically adjust to dark variants
- Surface layers become translucent white
- Text colors reverse for readability
- Shadows remain consistent

Components automatically respond to dark mode via CSS variables—no additional work needed!

## Best Practices

1. **Use semantic classes** - Choose `.card-premium` instead of multiple utility classes when possible
2. **Maintain color hierarchy** - Reserve brand colors for primary actions
3. **Respect spacing** - Use gap and padding utilities for consistent spacing
4. **Animate purposefully** - Use transitions only to guide user attention
5. **Test contrast** - Always verify text on transparency with accessibility tools
6. **Monitor performance** - Glass effects use GPU acceleration, monitor on lower-end devices
7. **Responsive testing** - Test components on mobile, tablet, and desktop

## Component Migration

If migrating from old styles:

```javascript
// Old
<div class="bg-white border border-gray-200">

// New (Premium Light Mode)
<div class="card-glass">
```

## Additional Resources

- Tailwind CSS Configuration: `tailwind.config.js`
- CSS Variables: `index.css` (`:root` section)
- Component Examples: Throughout `pages/` and `components/`
- Accessibility: WCAG 2.1 Level AA compliant

---

**Version**: 1.0  
**Last Updated**: February 2026  
**Status**: Production Ready ✓
