# Design

This site has two versions with the same content and separate identities. They share only the content files and the amber accent.

## The room (`src/room`, `tools/room`)

- **Idea:** you wake up in Agung's bedroom and find his work in his own things.
- **Reading:** a portfolio for developers and designers, lived-in and warm. ENERGY 3 / RHYTHM 3 / MOTION 2.
- **Type:** Schibsted Grotesk, a sturdy newspaper face that stays readable on small labels over a busy picture.
- **Colour:** comes from the real room. The interface stays neutral, amber marks what can be pressed.
- **Movement:** the camera walks, because the visitor does. The fan, curtain, dust, clock and laptop move on their own, slowly.

## The web version (`src/web`)

- **Idea:** no theme. The name, the work and the way they move are the design.
- **Reading:** a portfolio for developers and designers, light and clean, close to current Awwwards winners. ENERGY 3 / RHYTHM 3 / MOTION 3.
- **Signature:** a WebGL wheel of projects that bends with speed. Opening one grows its picture into the page about it.
- **Motif:** type that fills its line. Letters widen near the pointer and their neighbours give way.

| Decision | Reason |
|---|---|
| Ground `#F1F1EE`, not white | The project screenshots are white and need something to stand out from |
| Ink `#141413`, one accent `#F59E0B` (`#B45309` for thin marks on light) | Colour should come from the projects |
| Amber fills the contact chapter | It is the one thing a visitor should do, so it is the only coloured screen |
| Mona Sans (OFL) | Its width is a variable axis, which the opening depends on |
| Square corners, no shadows, no cards | Pictures and type carry the layout, so nothing needs a container |
| Each chapter has its own composition | Wheel, timeline and lists hold different kinds of content |
| Buttons fill from below, links draw a line | One answer per role, used everywhere |

Scroll-linked movement is deliberate here and was asked for; it overrides the animation limits in `AGENTS.md` for this version only.
With reduced motion there is no smooth scrolling, no WebGL and no waiting: everything is on the page from the start.
