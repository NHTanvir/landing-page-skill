# Motion without JavaScript

The page must be complete without motion. Every recipe adds it on top, inside two conditions:

- `prefers-reduced-motion: no-preference` respects people who turned motion off.
- `@supports (animation-timeline: ...)` keeps browsers without scroll timelines from playing the animation once at the start. They show the finished page.

Two or three recipes are enough for one page. `init` writes the first one. Copy the others to the end of `styles.css`. [The slides example](https://github.com/NHTanvir/landing-page-skill/tree/develop/examples/slides) uses all six.

## 1. Reveal: a block moves in once

Use `class="reveal"` on text blocks and cards below the top of the page. Not on the hero: people should see that at once.

```css
@media screen and (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .reveal { animation: reveal linear both; animation-timeline: view(); animation-range: entry 5% entry 70%; }
  }
}
@keyframes reveal { from { opacity: 0; transform: translateY(1.5rem); } }
```

## 2. Stagger: cards in a row follow each other

Use `class="stagger"` on the list, and no `reveal` on its items. On a phone the cards are below each other and simply move in one by one.

```css
@media screen and (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .stagger > * { animation: stagger linear both; animation-timeline: view(); animation-range: entry 0% entry 50%; }
    .stagger > :nth-child(3n + 2) { animation-range: entry 15% entry 70%; }
    .stagger > :nth-child(3n) { animation-range: entry 30% entry 90%; }
  }
}
@keyframes stagger { from { opacity: 0; transform: translateY(2.5rem); } }
```

## 3. Progress: a line shows how far people have read

Put `<div class="progress" aria-hidden="true"></div>` at the start of the body. Good for long pages only.

```css
.progress { display: none; }
@media screen and (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: scroll()) {
    .progress { display: block; position: fixed; inset: 0 0 auto; z-index: 3; height: 3px; background: var(--accent); transform-origin: left; animation: progress linear both; animation-timeline: scroll(); }
  }
}
@keyframes progress { from { transform: scaleX(0); } }
```

## 4. Grow: a picture gets to its full size

Use `class="grow"` on a picture below the top of the page.

```css
@media screen and (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .grow { animation: grow linear both; animation-timeline: view(); animation-range: entry 0% entry 100%; }
  }
}
@keyframes grow { from { transform: scale(0.88); } }
```

## 5. Drift: a background picture moves slower than the page

Use `<div class="drift"><img src="band.svg" width="1600" height="500" alt="" loading="lazy"></div>`. The edges are cut off, so use it only for decoration, never for a picture with information.

```css
.drift { overflow: clip; }
.drift img { width: 100%; height: clamp(10rem, 24vw, 20rem); object-fit: cover; border-radius: 0; }
@media screen and (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .drift img { animation: drift linear both; animation-timeline: view(); }
  }
}
@keyframes drift { from { transform: scale(1.25) translateY(-9%); } to { transform: scale(1.25) translateY(9%); } }
```

## 6. Header line: the header stays, and a line appears under it

Use `class="site-header stuck"`. On a small screen the header scrolls away, so that it doesn't cover the text.

```css
@media (min-width: 52rem) {
  html { scroll-padding-top: 6rem; }
  .stuck { position: sticky; top: 0; z-index: 2; background: var(--page); color: var(--text); }
  .stuck::after { content: ""; position: absolute; inset: auto 0 0; height: 1px; background: var(--line); }
}
@media screen and (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: scroll()) {
    .stuck::after { animation: line linear both; animation-timeline: scroll(); animation-range: 0 6rem; }
  }
}
@keyframes line { from { opacity: 0; } }
```

## When you write your own

- Write `animation-timeline` after `animation`, because the short form resets it.
- `view()` follows the nearest box that can scroll, and `overflow: hidden` makes such a box. Use `overflow: clip` around an animated element, or it stands still.
- For something that fades in, end the range before `entry 100%`. Then the last element of the page finishes too.
- Change only `transform` and `opacity` in keyframes. `width`, `height`, `top` or `margin` move the layout on every frame, and `check` reports them.
- Don't hide content in the normal styles and show it with a script. If the script fails, the page is empty.
