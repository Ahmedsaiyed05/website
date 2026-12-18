# Experience walkthroughs

The portfolio helps a visitor understand what Ahmed operated, what changed and how he measured the result. Each of the 23 Experience links opens a self-contained walkthrough. The current role leads with three examples of impact. Four expandable topics hold the other 14 projects. Earlier roles expand separately.

## Visual direction

Use the existing typography, light and dark colours, and compact controls. The homepage conveyor illustrates CI/CD. Choose a visual specific to each engineering problem on the detail pages.

- Monitoring spend fell from about $1,540 to $250 per month after reducing Ops Agent metrics on 39 VMs. Keep the fleet count steady and show which metrics stay enabled.
- A manual Actions run builds Care and Patient against a shared preview database by default. A separate teardown releases the slot and leaves the host online.
- Timing probes compare the public and local paths in parallel. The difference helps distinguish network delays from origin problems.
- Billing reports group resources by brand. Keep illustrative charges clearly separate from recorded project totals.

## Editing and verification

The link in index.html, the walkthrough in architecture-data.js and the renderer in architecture-scenes.js share a project ID. Keep the renderer in sync with the order of the walkthrough steps. The shared controls in architecture.js support automatic playback, pausing, step selection and a text walkthrough. Use architecture.css for the scenes and styles.css for the Experience list.

Use public-safe examples. Label illustrative measurements and uncertain topologies. Keep the Cloud Run experiment labelled as a proof of concept. The figures for deployment speed, hosting savings and release consistency come from the portfolio owner and need separate supporting records.

Serve the repository with python -m http.server 4173 --bind 127.0.0.1 and open /#experience. Check the three visible examples, expand every topic and role, and verify that each project loads at desktop and mobile widths. Check a complete playback cycle and a manually selected step in both themes.
