# Adding your photos

The site supports a personal portrait and any number of photos per project, hackathon, or community album. Photos are detected automatically; you do not need to edit the HTML or JavaScript.

## Personal portrait

Put your preferred photo in `public/images/profile/` and name it `portrait.jpg`, `portrait.png`, or `portrait.webp`. A file named `portrait.*` takes priority over other images in that folder. Keep only the portrait you want to publish. Use a reasonably sharp image with your face near the center.

## Project and event albums

Create the relevant folder and add your photos:

| Album | Folder under `public/images/` |
| --- | --- |
| LLM serving platform | `projects/llm/` |
| Kubernetes platform | `projects/kubernetes/` |
| Two-Site Web Failover | `projects/web-failover/` |
| PlateLens | `projects/platelens/` |
| Vegetable classification | `projects/vision/` |
| Crop recommendation | `projects/crop/` |
| Student mental health analysis (PDA) | `projects/student-mental-health/` |
| Hadoop HA & Big Data Platform | `projects/big-data/` |
| Technova 1.0 | `hackathons/technova/` |
| Fit-Tech 1.0 | `hackathons/fit-tech/` |
| MasterFaster 2.0 | `hackathons/masterfaster/` |
| CPC FSS | `community/cpc/` |
| Hello World 6.0 | `competitions/hello-world-6/` |
| TechResolve Challenge 2.0 | `hackathons/techresolve-2/` |

For example:

```text
public/images/hackathons/technova/
  01-team.jpg
  02-demo.jpg
  03-award.jpg
  captions.json
```

JPG, JPEG, PNG, WebP, and AVIF are supported. Numeric filenames control display order. The first image becomes the card cover. Every image is available in the detail gallery using arrows, thumbnails, or the left/right keyboard keys.

## Captions and accessible descriptions

Optionally add a `captions.json` in the same folder:

```json
{
  "01-team.jpg": "Our team at Technova 1.0",
  "02-demo.jpg": "Presenting our project",
  "03-award.jpg": "The first-place award"
}
```

Use captions that accurately describe the real photos. Captions also supply alternative text; files without captions receive an album-based description.

## Preview and publish

Run `npm run dev` and reload the page after adding photos. The local server discovers them on each load. `npm run build` creates the image manifest for hosting. Redeploy the built site to update the hosted portfolio.

Albums without photos keep their designed covers. The event albums contain the photos supplied for the portfolio. Keep images around 1600–2000 pixels on the longest side and compressed for fast loading. Adding or removing files updates album counts automatically.

New album folder definitions live in `content/albums.json`; add matching card and detail content when introducing a new project or event.

## Curated project galleries

Use `00-cover.png` for each project's illustrated cover, except Big Data, which uses `00-thumbnail.png`. The first image doubles as the card thumbnail. Only selected images live under `public/images/projects/`. Keep complete slide sets and other source uploads outside the repository.

- **Student Mental Health Analysis:** source slides **7, 18, 25, 30, 36**. They show the survey cohort, PCA explained variance, correspondence analysis, K-means projection, and balanced model evaluation.
- **Vegetable Image Classification:** source slides **1, 3, 9, 11, 15**. They show the overview, model approaches, test results, prediction examples, and accuracy-versus-efficiency trade-offs.
- **PlateLens** places `01-architecture.png` second to show how uploads reach the shared recognition engine and how it produces annotated media and exports. Slides **32, 9, 19, 25 and 30** from the corrected presentation follow in that order.
- **Two-Site Web Failover** pairs the cover with `01-architecture.png`. The diagram traces the primary and standby HTTP routes, one-way MariaDB replication, monitoring and backups. Keep private lab configuration and backups outside the gallery.

The PDA album folder is `public/images/projects/student-mental-health/`. Retain five selected screenshots plus the cover in each of these curated folders.

### Crop recommendation selection

The crop-recommendation gallery publishes **three screenshots plus its illustrated cover**. The screenshots come from source slides **3, 13, and 15**, showing the prediction objective, tuned model comparisons, and the web application. They are stored under `public/images/projects/crop/`. Keep three selected screenshots plus `00-cover.png` in this gallery.

### Big Data project selection

Keep exactly two approved generated images in `public/images/projects/big-data/`: `00-thumbnail.png` as the card cover and first gallery image, followed by `01-architecture.png`. The thumbnail matches the other projects' purple 3D covers. The architecture diagram shows the four-VM single-host lab, service placement, Hadoop availability, and Hive metadata failover from the supplied project material. These illustrations replace the presentation and terminal screenshots. Original reports, source code, credentials, VM files, and the large CSV stay outside this portfolio repository.
