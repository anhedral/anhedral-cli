# Stack diagram

The [stack diagram](assets/anhedral-stack.svg) shows the clients, backend, storage and event sync in the
progressive scaffold. [Stack standard](stack-standard.md) owns architecture and
[capabilities](capabilities.md) owns composition and acceptance.

The README uses one SVG for both themes. Its transparent background follows the page, and its labels and monochrome logos adapt to the color scheme. Edit the SVG and run
`node docs/assets/render-stack.mjs --png` to refresh the PNG export with
`sharp` from the checkout or `DOCS_NODE_MODULES`.
