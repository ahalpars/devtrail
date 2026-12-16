"use strict";

const restoration = [
  { minutes: 0, name: "Neglected banks", detail: "Rubbish has piled up along the river, and the streets are empty." },
  { minutes: 25, name: "Cleanup crew", detail: "Volunteers have cleared most of the litter from the footpath." },
  { minutes: 75, name: "Clean water", detail: "The river runs clear again, and light reaches the neighborhood." },
  { minutes: 150, name: "Community gardens", detail: "Trees and flower beds have taken root along the riverbank." },
  { minutes: 250, name: "Thriving neighborhood", detail: "Homes are lit, gardens are blooming, and the riverside is gathering again." },
];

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
  drawRiverbend(document.getElementById("world-scene").getContext("2d"), level);
}

function drawRiverbend(ctx, level) {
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
}
