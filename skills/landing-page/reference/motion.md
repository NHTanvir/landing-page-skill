# Motion without JavaScript

The page must be complete without motion. Add it on top, inside both conditions:

```css
@media screen and (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .reveal { animation: reveal linear both; animation-timeline: view(); animation-range: entry 5% entry 70%; }
  }
}
@keyframes reveal { from { opacity: 0; transform: translateY(1.5rem); } }
```

- The first condition respects people who turned motion off.
- The second one keeps browsers without scroll timelines from playing the animation once at the start.
- Write `animation-timeline` after `animation`, because the short form resets it.
- End the range before the element is fully in view (`entry 70%`). Then the last element of the page finishes too.

`init` writes this recipe. Give an element `class="reveal"` to use it. Don't use it on the hero: people should see that at once.

A progress line at the top, also inside both conditions:

```css
.progress { position: fixed; inset: 0 0 auto; height: 3px; background: var(--accent); transform-origin: left; animation: grow linear; animation-timeline: scroll(); }
```

with `@keyframes grow { from { transform: scaleX(0); } }` and `<div class="progress" aria-hidden="true"></div>`. Outside the conditions, set `.progress { display: none; }`, and show it inside them.

Change only `transform` and `opacity` in keyframes. `width`, `height`, `top` or `margin` move the layout on every frame, and `check` reports them.
