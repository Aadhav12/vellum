# Vellum

A square, ink-on-paper React design system: 1px rules, zero radius, serif for the language being learned, mono for labels, and **one accent at a time** — twenty of them.

```bash
npm install
npm run dev      # showcase at http://localhost:5173
npm run build    # typecheck + production build
```

## Colour

Every accent (except `slate`, which is deliberately near-neutral) is `oklch(0.60 0.066 <hue>)` (text: `oklch(0.465 0.058 <hue>)`), so all share the original cyan's lightness and chroma — only hue moves.

```html
<html data-theme="light|dark" data-accent="rose|red|clay|orange|amber|yellow|olive|lime|green|jade|teal|cyan|sky|azure|blue|indigo|violet|plum|magenta|slate">
```

Any element can re-tint its subtree with `data-accent="…"`; single components take `tone="…"` (accents plus `green`, `red`, `warn`, `neutral`). Tokens live in `src/ds/tokens.css`.

## Components

`Button` `IconButton` `ButtonGroup` · `Tag` `Chip` `Kbd` `Badge` `Avatar` `Divider` · `Field` `Input` `Textarea` `NumberInput` `PasswordInput` `SearchInput` `OTPInput` `TagInput` `UmlautBar` `Dropzone` · `Select` (single / multi) `Combobox` · `Checkbox` `Radio` `Switch` `Choice` `Segmented` `ToggleButton` · `Slider` (single / range) · `DateField` (native, restyled) `Calendar` `DatePicker` `DateRangePicker` `TimeField` · `Tooltip` `Popover` `Menu` `Modal` `Drawer` `Toast` `CommandPalette` · `Alert` `FeedbackBar` `Progress` `Ticks` `MasteryBar` `Spinner` `Skeleton` `Stat` `AnimatedNumber` · `Card` `Tabs` `TopBar` `Breadcrumb` `Pagination` `Accordion` `Table` `Stepper` `Timeline` `EmptyState` · `PathMap` `PathNode` `ContinueBar`.

## Dates, the odd one

Native `<input type="date">` is drawn by the browser, so `DateField` styles its vendor parts (`::-webkit-datetime-edit-*-field`, `::-webkit-calendar-picker-indicator`, which is turned into a recolourable CSS mask) and inherits `color-scheme` for the OS popup. Details are commented in `src/ds/datetime.css`. For full control use `DatePicker` / `DateRangePicker`, which are custom.

## Motion

Shared curves/durations are tokens (`--ease`, `--ease-in-out`, `--ease-spring`, `--d1…--d4`). Popups animate out as well as in, tabs/segments slide one indicator, and everything collapses to ~0ms under `prefers-reduced-motion`.

## Charts

SVG, zero dependencies, responsive, animated on enter. Every chart has a hover tooltip, legend (click to toggle series on line/bar), and a **Table** view so no value is hover-only.

`LineChart` `AreaChart` (stacked) · `BarChart` (vertical / horizontal, grouped, stacked, lollipop) · `Histogram` · `ScatterChart` `BubbleChart` · `WaterfallChart` · `CandlestickChart` · `BoxPlot` · `PieChart` `DonutChart` · `RadarChart` · `Treemap` · `Heatmap` `CalendarHeatmap` · `FunnelChart` · `Gauge` `RadialProgress` · `BulletChart` · `SegmentedBar` · `Sparkline` · `StatTile` · `RankList`.

Colour: series use the existing accent engine — series 1 is the live accent, the rest are hue-rotated copies at the identical lightness and chroma (`--s1…--s8`), so changing the accent re-tints every chart. Marks are square (no rounded bars or dots) and each chart sits in the same framed header + body as `Card`. Because the hues are deliberately close in saturation, identity never relies on colour alone: every chart has a legend, hover tooltip and a Table view.

## Calendar & time

`EventCalendar` (month grid + selected-day panel, week time-grid with a live now-line, agenda) · `WeekStrip` · `DateTimePicker` · `DurationInput` · `Countdown` · `Timer` · `Stopwatch` (laps) · `Clock` (analog, any time zone) · `DigitalClock` · `RelativeTime` · `Gantt` · `AvailabilityGrid` (drag to paint). Together with `Calendar`, `DatePicker`, `DateRangePicker`, `TimeField` and the restyled native `DateField`.
