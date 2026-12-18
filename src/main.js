const email = 'omar.bouattour.03@gmail.com';
const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');
function closeMenu() {
  menuToggle.setAttribute('aria-expanded', 'false');
  navLinks.classList.remove('is-open');
}
menuToggle.addEventListener('click', () => {
  const open = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(open));
  navLinks.classList.toggle('is-open', open);
});
navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
document.addEventListener('click', event => { if (!event.target.closest('.navigation')) closeMenu(); });

const themeToggle = document.querySelector('.theme-toggle');
function updateThemeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  themeToggle.setAttribute('aria-pressed', String(dark));
  themeToggle.setAttribute('aria-label', 'Switch to ' + (dark ? 'light' : 'dark') + ' theme');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  themeColor.setAttribute('content', dark ? '#14151b' : '#fafafc');
}
themeToggle.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('omar-portfolio-theme', next); } catch {}
  updateThemeButton();
});
updateThemeButton();

const technologyMarquee = document.querySelector('.technology-marquee');
const motionToggle = document.querySelector('.motion-toggle');
const motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
let scrollingPaused = false;
document.querySelectorAll('.technology-logo').forEach(button => {
  button.addEventListener('click', () => button.focus({ preventScroll: true }));
});
document.querySelectorAll('.technology-track').forEach(track => {
  const copy = track.querySelector('.technology-list').cloneNode(true);
  copy.classList.add('technology-copy');
  copy.setAttribute('aria-hidden', 'true');
  copy.removeAttribute('aria-label');
  copy.querySelectorAll('button').forEach(button => button.setAttribute('inert', ''));
  track.append(copy);
});
function updateScrolling() {
  const reducedMotion = motionPreference?.matches === true;
  const running = !scrollingPaused && !reducedMotion;
  if (running) technologyMarquee.querySelector('.technology-viewport').scrollLeft = 0;
  technologyMarquee.classList.toggle('is-running', running);
  motionToggle.hidden = reducedMotion;
  motionToggle.setAttribute('aria-pressed', String(scrollingPaused));
  motionToggle.textContent = scrollingPaused ? 'Resume scrolling' : 'Pause scrolling';
}
motionToggle.addEventListener('click', () => {
  scrollingPaused = !scrollingPaused;
  updateScrolling();
});
motionPreference?.addEventListener('change', updateScrolling);
updateScrolling();

const cards = [...document.querySelectorAll('.project-card')];
document.querySelectorAll('[data-filter]').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-filter]').forEach(item => {
      const selected = item === button;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    let count = 0;
    cards.forEach(card => {
      const show = button.dataset.filter === 'all' || card.dataset.category === button.dataset.filter;
      card.hidden = !show;
      if (show) count++;
    });
    document.querySelector('.project-count').textContent = count + (count === 1 ? ' project' : ' projects');
  });
});

const items = {
  'web-failover': {
    category: 'INFRASTRUCTURE · WEB AVAILABILITY',
    title: 'Two-Site Web Failover',
    description: 'I built the backup site for a guestbook shared across two sites. If the primary site becomes unreachable, visitors can still read entries on a local K3s cluster.',
    details: [
      'Provisioned five Debian VMs with Vagrant and Ansible behind an OPNsense gateway. Two HAProxy servers share a virtual IP through Keepalived.',
      'Configured HAProxy to check the primary app over IPsec and switch to the standby when the check fails.',
      'Deployed the Flask guestbook on two K3s nodes. It reads from a MariaDB replica and blocks writes until a coordinated database promotion.',
      'Simulated a lost connection to the primary site, verified that both proxies served the standby, then restored connectivity and confirmed traffic returned automatically.',
      'Monitored CPU and memory on both K3s nodes with Prometheus and Grafana.'
    ],
    tags: ['HAProxy', 'Keepalived', 'K3s', 'MariaDB', 'OPNsense', 'IPsec', 'Vagrant', 'Ansible']
  },
  platelens: {
    category: 'COMPUTER VISION · OPTICAL CHARACTER RECOGNITION',
    title: 'PlateLens',
    description: 'Our team built PlateLens to read Tunisian license plates in photos and uploaded videos. The app highlights each plate, records video timestamps and exports annotated media, CSV and JSON.',
    details: [
      'Combined a pretrained YOLO11n vehicle detector with a second detector fine-tuned to locate plates inside each vehicle.',
      'Fine-tuned PARSeq on real, augmented and synthetic plate crops. The reader checks both orientations and validates the format of the predicted text.',
      'Compared three OCR models with the same detectors on 279 test photos of standard Tunisian plates, split by plate identity.',
      'The PARSeq pipeline read 255 plates exactly (91.4%), compared with 225 for EasyOCR and 132 for a CRNN trained from scratch.',
      'Added experimental support for NT plates. Only three real NT photos were available for development checks.'
    ],
    tags: ['Python', 'PyTorch', 'YOLO11n', 'OpenCV', 'PARSeq', 'EasyOCR', 'Gradio'],
    repository: 'https://github.com/OmarBouat/PlateLens',
    demo: 'https://huggingface.co/spaces/OmarBouat/platelens'
  },
  'big-data': {
    category: 'DATA ENGINEERING · HIGH-AVAILABILITY LAB',
    title: 'Hadoop HA & Big Data Platform',
    description: 'A reproducible, single-host lab with four virtual machines for Hadoop high availability, SQL analytics, and distributed PySpark workloads.',
    details: [
      'Automated a four-VM VirtualBox environment with Vagrant, Ansible, and Make, including dual HDFS NameNodes and YARN ResourceManagers with ZooKeeper-coordinated failover.',
      'Configured Hive services with a MySQL InnoDB Cluster and local Routers; documented automatic primary failover, writable Router endpoints, and full database-outage recovery.',
      'Deployed HBase with two HMasters and two RegionServers on HA HDFS, and documented master promotion with a successful read after failover.',
      'Ran Spark on YARN, including SparkPi, request-log aggregation, and distributed matrix multiplication using PySpark joins and reduceByKey.',
      'Analyzed 1,004,894 LAPD crime reports through Hive over HDFS and cross-checked the aggregate distributions against the source CSV snapshot.'
    ],
    tags: ['Hadoop', 'Spark', 'Hive', 'HBase', 'ZooKeeper', 'MySQL', 'Vagrant', 'Ansible'],
    repository: 'https://github.com/OmarBouat/big-data-ha-cluster'
  },
  pda: {
  "category": "DATA ANALYSIS · HEALTHY MINDS STUDY",
  "title": "Student Mental Health Analysis",
  "description": "A research project exploring student well-being through two Healthy Minds Study survey waves. The workflow moves from data preparation and visual exploration to multivariate analysis and machine-learning evaluation.",
  "details": [
    "Combined the 2023–2024 and 2024–2025 survey waves, covering 189,464 responses, and prepared shared variables and questionnaire scores for analysis.",
    "Created exploratory visualizations of demographics, financial stress, well-being, and treatment patterns.",
    "Used principal component analysis and correspondence analysis to examine numerical structure and categorical associations.",
    "Explored K-means clustering and compared logistic regression with random forests, including a class-balanced evaluation."
  ],
  "tags": [
    "Python",
    "Pandas",
    "NumPy",
    "Matplotlib",
    "Seaborn",
    "Scikit-learn",
    "PCA"
  ],
  "repository": "https://github.com/OmarBouat/Project-Data-Analysis"
},
  llm: {
    category: 'AI INFRASTRUCTURE · APR — MAY 2026',
    title: 'LLM Serving Platform',
    description: 'A production-oriented LLM serving platform built around a centralized GPU inference backend on Kubernetes.',
    details: [
      'Served Qwen2.5-3B-Instruct with vLLM through an OpenAI-compatible API.',
      'Integrated chat, an API gateway, a SQL agent, multimodal components, and monitoring around one inference backend.',
      'Used Prometheus and Grafana to observe latency, time to first token, throughput, KV-cache usage, and request behavior.',
      'Compared prefix caching, tensor parallelism, pipeline parallelism, and Multi-LoRA serving under concurrent workloads.'
    ],
    tags: ['vLLM', 'LiteLLM', 'LangChain', 'Kubernetes', 'Prometheus', 'Grafana']
  },
  kubernetes: {
    category: 'CLOUD & DEVOPS · INFRASTRUCTURE AS CODE',
    title: 'Kubernetes Platform with End-to-End CI/CD',
    description: 'A self-hosted platform that connects reproducible provisioning with automated application delivery.',
    details: [
      'Provisioned a four-node infrastructure environment using Vagrant and Ansible, with containerd as the Kubernetes runtime.',
      'Connected Gitea, image builds, Nexus, and Kubernetes into a pipeline from commit to cluster rollout.',
      'Kept infrastructure definitions in code to support repeatable environments and deployments.'
    ],
    tags: ['Kubernetes', 'Vagrant', 'Ansible', 'containerd', 'Gitea', 'Nexus'],
    repository: 'https://github.com/OmarBouat/K8S_IaC'
  },
  vision: {
    category: 'DEEP LEARNING · COMPUTER VISION',
    title: 'Vegetable Image Classification',
    description: 'An image classification study comparing pretrained networks with a custom convolutional neural network.',
    details: [
      'Trained and evaluated MobileNetV2, ResNet50, and a custom CNN across 36 fruit and vegetable categories.',
      'Achieved 97% classification accuracy.',
      'Analyzed trade-offs between classification accuracy, inference speed, and model size.'
    ],
    tags: ['TensorFlow', 'Keras', 'MobileNetV2', 'ResNet50', 'CNN']
  },
  crop: {
    category: 'MACHINE LEARNING · AGRICULTURE',
    title: 'Crop Recommendation System',
    description: 'An end-to-end machine learning pipeline that uses soil and climate features to recommend crops.',
    details: [
      'Built a recommendation pipeline using soil and climate data.',
      'Compared Logistic Regression, Random Forest, SVM, and Gradient Boosting using cross-validation.',
      'Deployed the selected approach through a Flask prediction application.'
    ],
    tags: ['Python', 'Scikit-learn', 'Flask', 'Cross-validation']
  },
...{
  "technova": {
    "story": true,
    "category": "HACKATHON · 1ST PLACE",
    "title": "Technova 1.0",
    "description": "A first-place finish at Technova 1.0, part of my journey of building and problem solving through hackathons.",
    "details": [
      "Awarded 1st place at Technova 1.0."
    ],
    "tags": [
      "Hackathon",
      "1st place"
    ]
  },
  "fit-tech": {
    "story": true,
    "category": "HACKATHON · 1ST PLACE",
    "title": "Fit-Tech 1.0",
    "description": "A first-place finish at Fit-Tech 1.0. One of the hackathon experiences that shaped my approach to working with a team.",
    "details": [
      "Awarded 1st place at Fit-Tech 1.0."
    ],
    "tags": [
      "Hackathon",
      "1st place"
    ]
  },
  "masterfaster": {
    "story": true,
    "category": "HACKATHON · 2ND PLACE",
    "title": "MasterFaster 2.0",
    "description": "A second-place finish at MasterFaster 2.0, alongside other challenges and competitions throughout my studies.",
    "details": [
      "Awarded 2nd place at MasterFaster 2.0.",
      "Other hackathon results include 3rd place at I2I 1.0 and TRC 2.0."
    ],
    "tags": [
      "Hackathon",
      "2nd place"
    ]
  },
  "cpc": {
    "story": true,
    "category": "CPC FSS · COMMUNITY & LEADERSHIP",
    "title": "Growing with CPC FSS",
    "description": "Learning is better when it is shared. My time with CPC FSS has grown from member coordination to club leadership, mentoring, algorithms workshops, and community speaking.",
    "details": [
      "Mentor, 2025–present: helping students with algorithms, data structures, and competitive programming.",
      "CPC FSS workshop: Brute Force & Greedy Algorithms, announced for November 12, 2025.",
      "Featured in the Hello World Game 5.0 information-session announcement with Mohamed Yassine Abid, April 14, 2025.",
      "Featured alongside CPC lead Emna Mnejja in an Episode 3 community guest announcement.",
      "Club lead, 2024–2025: coordinated training sessions, contests, and club initiatives.",
      "HR manager, 2023–2024: managed onboarding, communication, and member coordination."
    ],
    "tags": [
      "Mentoring",
      "Algorithms workshops",
      "Leadership",
      "Community"
    ]
  },
  "hello-world": {
    "story": true,
    "category": "COMPETITIVE PROGRAMMING · 1ST PLACE",
    "title": "Hello World 6.0",
    "description": "Our team, “Our first and sadly last”, won first place at Hello World 6.0, a competitive-programming contest held at CRNS on April 26, 2026.",
    "details": [
      "Solved 9 of the 14 contest problems to secure first place.",
      "Competed alongside Helmi Benfraj (ISIMS) and Ayman Feki (ENET’Com).",
      "The contest was organized by IEEE CS ENIS SBC and held at CRNS on April 26, 2026."
    ],
    "tags": [
      "Competitive programming",
      "1st place",
      "9 / 14 problems",
      "Teamwork"
    ]
  },
  "techresolve": {
    "story": true,
    "category": "TECHNICAL HACKATHON · 3RD PLACE",
    "title": "TechResolve Challenge 2.0",
    "description": "A third-place finish at TechResolve Challenge 2.0, a technical hackathon hosted at ISIMS by IEEE ISIMS Student Branch.",
    "details": [
      "Won the third prize at TechResolve Challenge 2.0, held on March 24–25, 2025.",
      "Collaborated with Mohamed Ali Djemal, Haithem Ben Elbey, and Taher Chaltout.",
      "Worked through team brainstorming and implementation during the technical challenge."
    ],
    "tags": [
      "Hackathon",
      "3rd place",
      "IEEE ISIMS",
      "Teamwork"
    ]
  }
}
};

const dialog = document.querySelector('#project-dialog');
const gallery = document.querySelector('.dialog-gallery');
const galleryImage = document.querySelector('#gallery-image');
const galleryError = document.querySelector('#gallery-error');
const thumbnails = document.querySelector('.gallery-thumbnails');
let media = { albums: {} };
let activePhotos = [];
let activeId = null;
let dialogTrigger = null;
let photoIndex = 0;

function renderPhoto(index) {
  if (!activePhotos.length) return;
  photoIndex = (index + activePhotos.length) % activePhotos.length;
  const photo = activePhotos[photoIndex];
  galleryImage.hidden = false;
  galleryError.hidden = true;
  galleryImage.alt = photo.alt;
  galleryImage.src = photo.src;
  document.querySelector('#gallery-original').href = photo.src;
  document.querySelector('#gallery-caption').textContent = photo.caption || '';
  document.querySelector('#gallery-counter').textContent = (photoIndex + 1) + ' / ' + activePhotos.length;
  thumbnails.querySelectorAll('.gallery-thumbnail').forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === photoIndex));
  });
  if (thumbnails.scrollWidth > thumbnails.clientWidth) {
    const selected = thumbnails.children[photoIndex].getBoundingClientRect();
    const strip = thumbnails.getBoundingClientRect();
    if (selected.left < strip.left) thumbnails.scrollLeft += selected.left - strip.left;
    else if (selected.right > strip.right) thumbnails.scrollLeft += selected.right - strip.right;
  }
}
function populateGallery() {
  activePhotos = media.albums[activeId] || [];
  gallery.hidden = activePhotos.length === 0;
  dialog.classList.toggle('no-photos', activePhotos.length === 0);
  thumbnails.replaceChildren();
  thumbnails.hidden = activePhotos.length < 2;
  document.querySelector('.gallery-prev').disabled = activePhotos.length < 2;
  document.querySelector('.gallery-next').disabled = activePhotos.length < 2;
  activePhotos.forEach((photo, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gallery-thumbnail';
    button.setAttribute('aria-label', 'Show photo ' + (index + 1));
    button.setAttribute('aria-pressed', String(index === 0));
    const image = document.createElement('img');
    image.src = photo.src;
    image.alt = '';
    image.loading = 'lazy';
    button.append(image);
    button.addEventListener('click', () => renderPhoto(index));
    thumbnails.append(button);
  });
  if (activePhotos.length) renderPhoto(0);
  else { galleryImage.removeAttribute('src'); galleryImage.alt = ''; }
}
galleryImage.addEventListener('error', () => { galleryImage.hidden = true; galleryError.hidden = false; });
galleryImage.addEventListener('load', () => { galleryError.hidden = true; galleryImage.hidden = false; });
document.querySelector('.gallery-prev').addEventListener('click', () => renderPhoto(photoIndex - 1));
document.querySelector('.gallery-next').addEventListener('click', () => renderPhoto(photoIndex + 1));
dialog.addEventListener('keydown', event => {
  if (!activePhotos.length || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
  event.preventDefault();
  renderPhoto(photoIndex + (event.key === 'ArrowLeft' ? -1 : 1));
});

function openItem(id, trigger) {
  const item = items[id];
  if (!item) return;
  activeId = id;
  dialogTrigger = trigger;
  document.querySelector('#dialog-category').textContent = item.category;
  document.querySelector('#dialog-title').textContent = item.title;
  document.querySelector('#dialog-description').textContent = item.description;
  document.querySelector('#dialog-details-heading').textContent = item.story ? 'The highlights' : 'What I built';
  document.querySelector('#dialog-details').replaceChildren(...item.details.map(text => {
    const node = document.createElement('li'); node.textContent = text; return node;
  }));
  document.querySelector('#dialog-tags').replaceChildren(...item.tags.map(text => {
    const node = document.createElement('span'); node.textContent = text; return node;
  }));
  const links = document.querySelector('#dialog-links');
  links.replaceChildren();
  for (const [href, label, style] of [
    [item.repository, 'View on GitHub ↗', 'button-primary'],
    [item.demo, 'Try the demo ↗', 'button-secondary']
  ]) {
    if (!href) continue;
    const link = document.createElement('a');
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.className = 'button ' + style;
    link.textContent = label;
    links.append(link);
  }
  const discuss = document.createElement('a');
  discuss.href = 'mailto:' + email + '?subject=' + encodeURIComponent('Let’s talk about ' + item.title);
  discuss.className = 'text-link';
  discuss.textContent = item.story ? 'Let’s connect ↗' : 'Discuss this project ↗';
  links.append(discuss);
  populateGallery();
  dialog.showModal();
  document.body.classList.add('dialog-open');
}
document.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => openItem(button.dataset.open, button)));
document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
dialog.addEventListener('close', () => {
  document.body.classList.remove('dialog-open');
  activeId = null;
  dialogTrigger?.focus();
});

function validPhoto(photo) {
  return photo && typeof photo.src === 'string' && photo.src.startsWith('/images/') && typeof photo.alt === 'string';
}
fetch('/media.json', { cache: 'no-cache' }).then(response => {
  if (!response.ok) throw new Error('Photo manifest unavailable');
  return response.json();
}).then(result => {
  media.albums = {};
  for (const id of Object.keys(items)) {
    media.albums[id] = Array.isArray(result.albums?.[id]) ? result.albums[id].filter(validPhoto) : [];
  }
  if (validPhoto(result.portrait)) {
    const portrait = document.querySelector('.portrait');
    portrait.addEventListener('error', () => {
      if (portrait.getAttribute('src') !== '/images/profile/portrait.png') portrait.src = '/images/profile/portrait.png';
    });
    portrait.src = result.portrait.src;
    portrait.alt = result.portrait.alt;
  }
  document.querySelectorAll('[data-album-card]').forEach(card => {
    const photos = media.albums[card.dataset.albumCard] || [];
    if (!photos.length) return;
    const image = card.querySelector('[data-cover-image]');
    const fallback = card.querySelector('[data-cover-fallback]');
    const badge = card.querySelector('[data-photo-count]');
    image.loading = 'lazy';
    image.decoding = 'async';
    image.addEventListener('error', () => { image.hidden = true; fallback.hidden = false; });
    image.src = photos[0].src;
    image.alt = photos[0].alt;
    image.hidden = false;
    fallback.hidden = true;
    badge.textContent = photos.length + (photos.length === 1 ? ' photo' : ' photos');
    badge.hidden = false;
  });
  if (activeId) populateGallery();
}).catch(() => {
  // The CV content, portrait, details, and illustrated covers still work offline.
});

let copyResetTimer;
document.querySelector('.copy-email').addEventListener('click', async () => {
  const label = document.querySelector('.copy-email span');
  const status = document.querySelector('#copy-status');
  clearTimeout(copyResetTimer);
  try {
    await navigator.clipboard.writeText(email);
    label.textContent = 'Email copied';
    status.textContent = 'Email address copied to clipboard.';
  } catch {
    label.textContent = 'Use the email link';
    status.textContent = 'Copy unavailable. Select the email address or use the email link.';
  }
  copyResetTimer = setTimeout(() => { label.textContent = 'Copy email address'; status.textContent = ''; }, 4000);
});
document.querySelector('#year').textContent = new Date().getFullYear();
if ('IntersectionObserver' in window) {
  const revealObserver = new window.IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      if (!motionPreference?.matches) entry.target.classList.add('is-revealed');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.08 });
  document.querySelectorAll('.about-grid > *, .experience-entry, .project-card, .moment-card, .contact-card').forEach(item => revealObserver.observe(item));
  const observer = new window.IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      document.querySelectorAll('.nav-links a').forEach(link => {
        if (link.hash === '#' + entry.target.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-15% 0px -55% 0px' });
  document.querySelectorAll('main > section[id]').forEach(section => observer.observe(section));
}
