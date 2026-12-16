"use strict";

const restoration = [
  { minutes: 0, name: "Neglected banks", detail: "Rubbish has piled up along the river, and the streets are empty." },
  { minutes: 25, name: "Cleanup crew", detail: "Volunteers have cleared most of the litter from the footpath." },
  { minutes: 75, name: "Clean water", detail: "The river runs clear again, and light reaches the neighborhood." },
  { minutes: 150, name: "Community gardens", detail: "Trees and flower beds have taken root along the riverbank." },
  { minutes: 250, name: "Thriving neighborhood", detail: "Homes are lit, gardens are blooming, and the riverside is gathering again." },
];

const restorationKey = "devtrail.restoration.v1";
const minutesPerCredit = 25;
const neighborhoodProjects = [
  { id: "park", cost: 2, name: "Orchard Park", proposal: "Turn the vacant lot into an orchard with benches and shade.", completed: "The orchard is open. Fruit trees and seating fill the old vacant lot." },
  { id: "bridge", cost: 4, name: "Footbridge", proposal: "Build a wooden crossing to connect both sides of the river.", completed: "Neighbors can now cross the river on the new footbridge." },
  { id: "wetland", cost: 6, name: "Reed Beds", proposal: "Plant native reeds and give river birds a place to return.", completed: "Native reeds line the water, and birds have returned to the shore." },
  { id: "market", cost: 8, name: "Night Market", proposal: "Open a lantern-lit market for local growers and makers.", completed: "The riverside market lights up with stalls and lanterns." },
];
let selectedProject = neighborhoodProjects[0];

function restoredProjects() {
  const saved = JSON.parse(localStorage.getItem(restorationKey) ?? "[]");
  if (!Array.isArray(saved)) throw new TypeError("Invalid restoration state");
  return new Set(neighborhoodProjects.filter(({ id }) => saved.includes(id)).map(({ id }) => id));
}

function projectBalance(minutes, built) {
  const spent = neighborhoodProjects.reduce((total, project) => total + (built.has(project.id) ? project.cost : 0), 0);
  return Math.floor(minutes / minutesPerCredit) - spent;
}

function renderProjects(minutes, built) {
  const balance = projectBalance(minutes, built);
  for (const { id, name } of neighborhoodProjects) {
    const completed = built.has(id);
    for (const prefix of ["pin", "project"]) {
      const button = document.getElementById(`${prefix}-${id}`);
      button.setAttribute("aria-pressed", String(selectedProject.id === id));
      button.dataset.restored = String(completed);
      button.setAttribute("aria-label", completed ? `${name}, restored` : name);
    }
  }
  const { id, name, cost, proposal, completed } = selectedProject;
  const isBuilt = built.has(id);
  const restore = document.getElementById("restore-project");
  document.getElementById("restoration-count").textContent = `${built.size} of ${neighborhoodProjects.length} restored`;
  document.getElementById("restoration-balance").textContent = `${Math.max(0, balance)} credits`;
  document.getElementById("project-name").textContent = name;
  document.getElementById("project-description").textContent = isBuilt ? completed : proposal;
  restore.textContent = isBuilt ? "Restored" : `Restore · ${cost} credits`;
  restore.disabled = isBuilt || balance < cost;

  let hint = "Earn 1 credit per 25 minutes of logged work.";
  if (built.size === neighborhoodProjects.length) hint = "Every neighborhood project is complete.";
  else if (!isBuilt && balance < cost) {
    const minutesNeeded = (cost - balance) * minutesPerCredit - minutes % minutesPerCredit;
    hint += ` Log ${minutesNeeded}m more to fund this project.`;
  }
  document.getElementById("restoration-hint").textContent = hint;
}

function initializeRestoration(getMinutes) {
  const feedback = document.getElementById("restoration-feedback");
  for (const project of neighborhoodProjects) {
    for (const prefix of ["pin", "project"]) {
      document.getElementById(`${prefix}-${project.id}`).addEventListener("click", () => {
        selectedProject = project;
        feedback.textContent = "";
        renderRestoration(getMinutes());
      });
    }
  }
  document.getElementById("restore-project").addEventListener("click", async () => {
    const project = selectedProject;
    const purchase = () => {
      const minutes = getMinutes();
      const built = restoredProjects();
      if (built.has(project.id) || projectBalance(minutes, built) < project.cost) {
        renderRestoration(minutes);
        return;
      }
      built.add(project.id);
      localStorage.setItem(restorationKey, JSON.stringify([...built]));
      renderRestoration(minutes);
      document.getElementById(`project-${project.id}`).focus({ preventScroll: true });
      feedback.textContent = `${project.name} restored.`;
    };
    try {
      const locks = globalThis.navigator?.locks;
      if (locks) await locks.request(restorationKey, purchase);
      else purchase();
    } catch {
      feedback.textContent = "Could not save this project in your browser.";
    }
  });
}

function renderRestoration(minutes) {
  const level = restoration.findLastIndex((stage) => stage.minutes <= minutes);
  const stage = restoration[level];
  const next = restoration[level + 1];
  const meter = document.getElementById("world-meter");
  document.getElementById("world-stage").textContent = `Stage ${level + 1} of ${restoration.length}`;
  document.getElementById("world-unlock").textContent = stage.name;
  document.getElementById("world-description").textContent = stage.detail;
  document.getElementById("world-next").textContent = next
    ? `${next.minutes - minutes}m to ${next.name}`
    : "All restoration milestones reached";
  meter.max = next ? next.minutes - stage.minutes : 1;
  meter.value = next ? minutes - stage.minutes : 1;
  let built;
  try {
    built = restoredProjects();
  } catch {
    built = new Set();
  }
  renderProjects(minutes, built);
  drawRiverbend(document.getElementById("world-scene").getContext("2d"), level, built);
  renderRiverbend3d(level, built);
}

function drawRiverbend(ctx, level, built) {
  if (!ctx) return;
  const [sky, horizon, hill, ground, water, bank] = [
    ["#aca497", "#d9c2a7", "#8b8979", "#92886b", "#536b62", "#b0a17d"],
    ["#b9b9a6", "#e3cead", "#8c9a80", "#92956e", "#5d7b72", "#bdab83"],
    ["#92b7b5", "#e8ddba", "#83a691", "#849b72", "#458e93", "#cab48b"],
    ["#8dbbb9", "#f0e4ba", "#74a287", "#64966c", "#428e98", "#c9ba8d"],
    ["#78b6bf", "#f6e7b8", "#6a9c88", "#5b926b", "#337f94", "#d8c29a"],
  ][level];

  const ellipse = (x, y, width, height, color) => {
    ctx.beginPath();
    ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  const polygon = (points, color) => {
    ctx.beginPath();
    for (const [index, [x, y]] of points.entries()) {
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  const rectangle = (x, y, width, height, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  };

  const gradient = ctx.createLinearGradient(0, 0, 0, 198);
  gradient.addColorStop(0, sky);
  gradient.addColorStop(1, horizon);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1000, 320);
  ellipse(790, 68, 37, 37, level >= 2 ? "#fff0bd" : "#dbc5a5");
  ellipse(778, 86, 62, 4, horizon);
  for (const [x, y, size] of [[125, 66, 54], [425, 48, 43], [896, 110, 55]]) {
    ellipse(x, y, size, 7, "#ffffff27");
    ellipse(x - size / 4, y - 7, size / 2, 6, "#ffffff24");
  }

  polygon([[0, 150], [110, 95], [192, 130], [292, 86], [409, 139], [526, 110], [637, 151],
    [768, 109], [884, 129], [1000, 101], [1000, 206], [0, 206]], hill);
  ellipse(300, 213, 402, 73, ground);
  ellipse(850, 222, 393, 78, ground);
  rectangle(0, 213, 1000, 107, ground);
  ellipse(611, 241, 318, 27, "#18392e1f");
  polygon([[500, 180], [582, 180], [621, 212], [721, 245], [857, 320], [464, 320], [538, 260], [482, 220]], bank);
  polygon([[513, 180], [568, 180], [607, 216], [706, 251], [827, 320], [490, 320], [554, 264], [498, 218]], water);
  for (const [x, y, width] of [[536, 195, 13], [550, 224, 24], [628, 252, 34], [601, 286, 42], [690, 307, 39]]) {
    ellipse(x, y, width, 1.7, level >= 2 ? "#bbebe591" : "#dfd5af44");
  }
  polygon([[0, 284], [148, 259], [284, 265], [420, 241], [475, 245], [408, 270], [285, 291], [159, 283], [0, 313]], bank);
  polygon([[732, 222], [877, 212], [1000, 228], [1000, 246], [884, 226], [758, 230]], bank);

  const house = (x, y, scale, wall, roof) => {
    const w = 62 * scale;
    const h = 49 * scale;
    ellipse(x + w / 2 + 4, y + h, w * .65, 7 * scale, "#22392f38");
    rectangle(x, y, w, h, wall);
    rectangle(x + w * .72, y, w * .28, h, "#23392c29");
    polygon([[x - 7 * scale, y], [x + w / 2, y - 28 * scale], [x + w + 7 * scale, y]], roof);
    for (const offset of [0.16, 0.58]) {
      rectangle(x + w * offset, y + h * .24, 10 * scale, 11 * scale, level === 4 ? "#ffe3a1" : "#4a584b");
    }
    rectangle(x + w * .39, y + h * .61, 11 * scale, 19 * scale, "#514d44");
  };
  house(124, 171, 1.21, level >= 2 ? "#daba8c" : "#aa9a83", "#6a4d41");
  house(214, 157, .85, level >= 2 ? "#ddc8a0" : "#afa08c", "#6c6251");
  house(343, 169, .94, level >= 2 ? "#e6c5a4" : "#b2a695", "#745447");
  house(786, 157, 1.03, level >= 2 ? "#e0c7a5" : "#ad9a83", "#69554b");
  house(873, 167, 1.13, level >= 2 ? "#e6bb99" : "#b5a788", "#755447");

  const debris = [[39, 286], [103, 262], [194, 294], [249, 244], [299, 308], [386, 285],
    [464, 224], [553, 238], [622, 281], [756, 260], [876, 272], [950, 305]];
  const remaining = [debris.length, 4, 1, 0, 0][level];
  debris.slice(0, remaining).forEach(([x, y], index) => {
    ellipse(x + 3, y + 5, 10, 3, "#23332943");
    polygon([[x - 6, y + 3], [x - 3, y - 5], [x + 6, y - 3], [x + 8, y + 4]],
      ["#574f49", "#bfb293", "#875e4a"][index % 3]);
  });

  const trees = [[61, 236, 1.2], [302, 230, 1.04], [430, 228, .8], [742, 210, .7],
    [966, 222, 1.1], [355, 295, 1.0], [883, 286, 1.25], [118, 312, .9]];
  for (const [x, y, scale] of trees.slice(0, level >= 3 ? trees.length : 3)) {
    ellipse(x + 7, y + 2, 17 * scale, 5 * scale, "#14362235");
    rectangle(x - 2 * scale, y - 39 * scale, 5 * scale, 39 * scale, "#645648");
    if (level >= 3) {
      ellipse(x, y - 39 * scale, 20 * scale, 25 * scale, "#386d51");
      ellipse(x - 7 * scale, y - 46 * scale, 13 * scale, 17 * scale, "#7aab6c");
    } else {
      polygon([[x, y - 20 * scale], [x - 14 * scale, y - 41 * scale],
        [x + 2, y - 30 * scale], [x + 11 * scale, y - 51 * scale],
        [x + 9 * scale, y - 31 * scale]], "#645648");
    }
  }

  if (level >= 3) {
    for (const [x, y] of [[49, 260], [241, 304], [430, 274], [748, 275], [948, 254]]) {
      ellipse(x, y, 22, 6, "#3e7958");
      for (let i = 0; i < 5; i++) ellipse(x - 15 + i * 7, y - i % 2 * 5, 2.5, 2.5, i % 2 ? "#f4ca77" : "#e3a5a7");
    }
  }
  if (level === 4) {
    for (const [x, y] of [[177, 268], [781, 232], [912, 235]]) {
      ellipse(x, y, 20, 18, "#ffe18c3d");
      rectangle(x - 1, y, 3, 21, "#3b4e3c");
      rectangle(x - 4, y - 3, 9, 7, "#ffe8a6");
    }
    polygon([[638, 269], [676, 269], [665, 276], [646, 276]], "#eee5c7");
    polygon([[656, 246], [656, 267], [641, 267]], "#fff1ca");
    polygon([[659, 251], [672, 267], [659, 267]], "#d18466");
  }

  if (built.has("park")) {
    ellipse(105, 246, 67, 17, "#6d9c57");
    for (const [x, y] of [[64, 246], [98, 234], [134, 247]]) {
      rectangle(x - 2, y - 26, 5, 26, "#6f4c35");
      ellipse(x, y - 23, 16, 17, "#39744e");
      ellipse(x - 4, y - 27, 12, 11, "#7da354");
      ellipse(x - 7, y - 23, 3, 3, "#f4ac61");
      ellipse(x + 5, y - 26, 3, 3, "#ed7457");
    }
    rectangle(108, 247, 24, 5, "#dfb282");
    rectangle(111, 251, 3, 5, "#6f4c35");
    rectangle(125, 251, 3, 5, "#6f4c35");
  }
  if (built.has("bridge")) {
    polygon([[493, 216], [612, 201], [636, 219], [516, 237]], "#574538");
    polygon([[493, 210], [612, 196], [633, 213], [514, 229]], "#c39b66");
    polygon([[493, 209], [612, 194], [612, 198], [493, 214]], "#6f5140");
    polygon([[511, 225], [630, 209], [631, 213], [511, 230]], "#6f5140");
    for (const [x, y] of [[493, 198], [527, 194], [567, 189], [610, 183], [513, 214], [551, 209], [600, 202], [628, 198]]) {
      rectangle(x, y, 4, 13, "#6f5140");
    }
    polygon([[493, 199], [613, 184], [613, 188], [493, 203]], "#eee2ba");
    polygon([[513, 214], [632, 198], [632, 202], [513, 218]], "#eee2ba");
  }
  if (built.has("wetland")) {
    for (const [x, y] of [[743, 253], [760, 267], [779, 282], [799, 293], [823, 307]]) {
      ellipse(x, y, 20, 5, "#59835e");
      for (const offset of [-9, 0, 8]) {
        polygon([[x + offset - 2, y], [x + offset - 5, y - 24], [x + offset + 3, y]], "#315e4d");
        rectangle(x + offset - 2, y - 19, 4, 7, "#956643");
      }
    }
    ellipse(731, 284, 10, 4, "#f0e9d4");
    ellipse(739, 278, 4, 5, "#f0e9d4");
    polygon([[741, 277], [749, 279], [741, 280]], "#dda65a");
  }
  if (built.has("market")) {
    for (const [x, y, stripe] of [[803, 235, "#ad5f48"], [853, 250, "#487569"], [913, 254, "#a26a52"]]) {
      ellipse(x + 20, y + 7, 25, 6, "#18392e33");
      rectangle(x, y - 18, 39, 24, "#694e3c");
      rectangle(x + 3, y - 15, 33, 14, "#f7d18b");
      polygon([[x - 6, y - 13], [x + 2, y - 28], [x + 36, y - 28], [x + 45, y - 13]], "#e6c994");
      for (const offset of [0, 15, 30]) {
        polygon([[x + offset - 3, y - 13], [x + offset + 3, y - 28],
          [x + offset + 9, y - 28], [x + offset + 4, y - 13]], stripe);
      }
      ellipse(x + 18, y - 7, 6, 4, "#fff1b9");
    }
  }
}
