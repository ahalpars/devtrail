"use strict";

const riverbendLandmarks = {
  park: [-5.65, 1.65, 2.85],
  bridge: [0.2, 1.12, 0.65],
  wetland: [3.65, 1.15, 3.35],
  market: [5.6, 1.85, -0.55],
};

function buildRiverbendMesh(level, built) {
  const vertices = [];
  const colors = new Map();
  const [grass, water, bank, foliage, light] = [
    ["#999075", "#526760", "#b5a58c", "#827c56", "#514942"],
    ["#aaa47b", "#61857d", "#c4b497", "#898d54", "#62584a"],
    ["#96ab7b", "#4c9b9e", "#d1c0a0", "#668b55", "#635847"],
    ["#85aa73", "#4296a4", "#d9c7a4", "#558153", "#675744"],
    ["#88ae75", "#4196a8", "#e1cbaa", "#4b8155", "#ffd180"],
  ][level];

  function face(points, color, shade = 1) {
    if (!colors.has(color)) {
      colors.set(color, [1, 3, 5].map((index) => parseInt(color.slice(index, index + 2), 16) / 255));
    }
    const rgb = colors.get(color).map((channel) => Math.min(1, channel * shade));
    for (let i = 1; i < points.length - 1; i++) {
      for (const point of [points[0], points[i], points[i + 1]]) vertices.push(...point, ...rgb);
    }
  }

  function slab(x, z, y, width, depth, color) {
    const a = width / 2;
    const b = depth / 2;
    face([[x-a,y,z-b],[x+a,y,z-b],[x+a,y,z+b],[x-a,y,z+b]], color);
  }

  function box(x, z, bottom, width, depth, height, color, top = color) {
    const y = bottom + height;
    const a = x - width / 2, b = x + width / 2;
    const c = z - depth / 2, d = z + depth / 2;
    slab(x, z, y, width, depth, top);
    face([[a,bottom,c],[a,bottom,d],[a,y,d],[a,y,c]], color, .78);
    face([[b,bottom,c],[b,bottom,d],[b,y,d],[b,y,c]], color, .89);
    face([[a,bottom,d],[b,bottom,d],[b,y,d],[a,y,d]], color);
    face([[a,bottom,c],[b,bottom,c],[b,y,c],[a,y,c]], color, .86);
  }

  function crown(x, z, y, radius, height, color) {
    const ring = [[x-radius,y,z],[x,y,z-radius],[x+radius,y,z],[x,y,z+radius]];
    ring.forEach((point, i) => {
      const next = ring[(i + 1) % ring.length];
      face([point,next,[x-.08,y+height,z]], color, [.9, .8, 1, 1.14][i]);
      face([point,next,[x,y-.36,z]], color, [.73, .77, .87, .93][i]);
    });
  }

  const banks = [
    [-5.65, -.85, 1.10], [-3.95, -.3, 1.65], [-2.05, .35, 2.35],
    [-.2, -.05, 2.14], [1.65, -1.12, 1.40], [3.85, -1.53, 1.24], [5.65, -.68, 2.20],
  ];
  const edge = 8.12;
  const verge = .32;
  const point = (x, y, z) => [x, y, z];
  function strip(a, b, leftA, rightA, leftB, rightB, y, color, shade = 1) {
    face([point(leftA,y,a[0]),point(rightA,y,a[0]),point(rightB,y,b[0]),point(leftB,y,b[0])], color, shade);
  }
  function wall(x1, z1, x2, z2, y1, y2, color, shade = 1) {
    face([point(x1,y1,z1),point(x2,y1,z2),point(x2,y2,z2),point(x1,y2,z1)], color, shade);
  }

  slab(0, 0, -1.24, 17.3, 12.32, "#aabdb1");
  box(0, 0, -1.08, 16.72, 11.7, .24, "#39594d", "#698174");
  box(0, 0, -.84, 16.34, 11.38, .36, "#746957", "#8b7b63");
  const terrain = [];
  for (let i = 0; i < banks.length - 1; i++) {
    const a = banks[i], b = banks[i + 1];
    const [za, la, ra] = a, [zb, lb, rb] = b;
    strip(a,b,-edge,la-verge,-edge,lb-verge,0,grass,1 + (i % 3 - 1) * .022);
    strip(a,b,ra+verge,edge,rb+verge,edge,0,grass,1 + (i % 2) * .026);
    wall(-edge,za,-edge,zb,-.48,0,"#948268",.87);
    wall(edge,za,edge,zb,-.48,0,"#948268",.94);
    face([[la-verge,0,za],[la,-.32,za],[lb,-.32,zb],[lb-verge,0,zb]], bank,.88);
    face([[ra,-.32,za],[ra+verge,0,za],[rb+verge,0,zb],[rb,-.32,zb]], bank);
    strip(a,b,la,ra,lb,rb,-.32,water,1 + (i % 3 - 1) * .04);
    for (let j = 0; j < 4; j++) {
      const t = (j + .4) / 4;
      const z = za + (zb - za) * t;
      const l = la + (lb - la) * t;
      const r = ra + (rb - ra) * t;
      const x = l + (r - l) * (.23 + ((i * 7 + j * 3) % 7) * .09);
      slab(x,z,-.315,.19 + (j % 3) * .13,.025,level > 1 ? "#9cd5cb" : "#81968b");
    }
    terrain.push([za, la - verge - .34, ra + verge + .34]);
  }
  const last = banks[banks.length - 1];
  terrain.push([last[0], last[1] - verge - .34, last[2] + verge + .34]);
  for (const [z, l, r] of [banks[0], last]) {
    wall(-edge,z,l-verge,z,-.48,0,"#99866c");
    wall(r+verge,z,edge,z,-.48,0,"#99866c");
    wall(l-verge,z,r+verge,z,-.48,-.32,"#786e5d");
  }
  for (let i = 0; i < terrain.length - 1; i++) {
    const a = terrain[i], b = terrain[i + 1];
    strip(a,b,a[1]-.13,a[1]+.13,b[1]-.13,b[1]+.13,.014,"#d2bf9b");
    strip(a,b,a[2]-.13,a[2]+.13,b[2]-.13,b[2]+.13,.014,"#d2bf9b");
  }

  function house(x, z, width, depth, height, walls, roof) {
    const a = x - width / 2 - .09, b = x + width / 2 + .09;
    const c = z - depth / 2 - .09, d = z + depth / 2 + .09;
    const top = height + .55;
    slab(x+.16,z+.18,.009,width+.55,depth+.50,"#75866a");
    box(x,z,0,width,depth,height,walls);
    face([[a,height,c],[a,height,d],[x,top,d],[x,top,c]],roof,.82);
    face([[b,height,c],[b,height,d],[x,top,d],[x,top,c]],roof);
    face([[a,height,d],[b,height,d],[x,top,d]],walls,1.05);
    face([[a,height,c],[b,height,c],[x,top,c]],walls,.88);
    for (const offset of [-.27,.27]) {
      box(x+width*offset,z+depth/2+.018,height*.51,.23,.035,.26,light);
      box(x-width/2-.018,z+depth*offset,height*.51,.035,.23,.26,light);
    }
    box(x,z+depth/2+.018,0,.24,.036,height*.46,"#594b43");
    box(x+width*.22,z-depth*.20,height+.23,.18,.20,.53,"#886a5a");
  }

  house(-5.8,-2.8,1.55,1.35,1.20,"#e0bf92","#a96850");
  house(-3.62,-3.65,1.20,1.20,.96,"#ddd0b1","#6d776d");
  house(-3.7,-.9,1.16,1.22,1.10,"#edcb9e","#916253");
  house(4.12,-3.2,1.50,1.32,1.12,"#e3c4a0","#956156");
  house(6.42,-3.6,1.20,1.17,1.04,"#d6cfb2","#69786f");
  house(6.64,1.12,1.32,1.26,1.10,"#e3c4a0","#a36b55");

  function tree(x, z, scale = 1, fruit = false) {
    slab(x+.11,z+.12,.013,scale*.68,scale*.56,"#728567");
    box(x,z,0,.13*scale,.14*scale,.85*scale,"#755d43");
    if (level >= 3 || fruit) {
      crown(x,z,.92*scale,.55*scale,.55*scale,fruit ? "#668e50" : foliage);
      crown(x-.17*scale,z+.08*scale,.69*scale,.39*scale,.36*scale,fruit ? "#7c9f59" : "#719960");
      if (fruit) {
        crown(x-.41*scale,z+.26*scale,.72*scale,.075,.08,"#f4ac61");
        crown(x+.24*scale,z+.34*scale,.93*scale,.075,.08,"#e77955");
      }
    } else {
      box(x+.11,z,.54*scale,.28*scale,.075*scale,.09*scale,"#766049");
      box(x-.05,z+.10,.35*scale,.08*scale,.27*scale,.1*scale,"#766049");
    }
  }

  const trees = [[-7.15,-4.0,1.23],[-6.46,.36,.9],[-2.3,-4.35,.9],[3.1,-4.96,1.25],
    [7.25,-4.42,1.28],[-7.2,4.81,1.15],[-3.0,4.54,.85],[6.9,4.45,1.18],[4.85,2.66,.88]];
  for (const [x,z,s] of trees) tree(x,z,s);
  const litter = [[-4.8,4.2],[-6.5,1.1],[2.7,2.3],[7.2,2.7],[-2.4,.6],[-2.0,-3.2],[4.3,-1.7],[-5.0,2.8],[3.1,4.65],[6.3,-1.7]];
  litter.slice(0,[10,5,1,0,0][level]).forEach(([x,z],i) =>
    box(x,z,0,.18 + .04*(i%3),.14,.075,["#6d675b","#c6b490","#8f6b58"][i%3]));

  if (built.has("park")) {
    slab(-5.6,2.75,.015,2.7,2.15,"#81a563");
    slab(-5.6,2.78,.018,2.65,.19,"#d6c290");
    for (const [x,z] of [[-6.42,2.14],[-5.56,2.14],[-4.78,2.14],[-6.32,3.43],[-4.82,3.43]]) tree(x,z,.73,true);
    box(-5.58,3.30,.12,.51,.19,.08,"#b38c68");
    for (const x of [-5.77,-5.4]) box(x,3.30,0,.065,.13,.12,"#695344");
  }
  if (built.has("bridge")) {
    for (const x of [-.91,-.10,.73,1.63]) box(x,.39,-.34,.15,.67,.49,"#806446");
    box(.37,.40,.10,3.64,.77,.14,"#926d50","#c39b66");
    for (const z of [.02,.78]) {
      box(.37,z,.52,3.68,.055,.075,"#ac8860");
      for (const x of [-1.43,-.61,.30,1.23,2.16]) box(x,z,.21,.09,.10,.39,"#977454");
    }
    for (let x = -1.32; x < 2.05; x += .24) slab(x,.4,.242,.02,.72,"#9c7857");
  }
  if (built.has("wetland")) {
    for (const [x,z] of [[2.18,2.75],[2.34,3.63],[2.14,4.71],[2.60,5.12]]) {
      slab(x,z,.011,.70,.57,"#7a9a6d");
      for (let i = 0; i < 7; i++) {
        const stemX = x + (i % 3 - 1) * .16;
        const stemZ = z + (Math.floor(i / 3) - 1) * .16;
        const h = .30 + (i % 4) * .11;
        box(stemX,stemZ,0,.035,.036,h,"#315e4d");
        box(stemX,stemZ,h,.055,.055,.11,"#976949");
      }
    }
  }
  if (built.has("market")) {
    slab(5.72,-.43,.013,2.94,1.91,"#d3bf9f");
    for (const [x,z,stripe] of [[4.73,-.72,"#ad5f48"],[5.73,-.72,"#557a6e"],[6.70,-.72,"#a67555"]]) {
      box(x,z,0,.65,.50,.48,"#80604a");
      box(x,z+.18,.39,.64,.25,.12,"#c29971");
      for (const a of [-.3,.3]) for (const b of [-.23,.23]) box(x+a,z+b,.36,.035,.035,.43,"#6f5545");
      box(x,z,.76,.74,.59,.075,"#dfc18f");
      for (const a of [-.25,0,.25]) slab(x+a,z,.838,.11,.58,stripe);
      box(x,z+.22,.63,.11,.085,.13,"#ffd991");
    }
  }
  return new Float32Array(vertices);
}

let riverbendRenderer;

function renderRiverbend3d(level, built) {
  if (riverbendRenderer === undefined) {
    try {
      riverbendRenderer = createRiverbendRenderer();
    } catch {
      riverbendRenderer = null;
    }
  }
  riverbendRenderer?.update(level, built);
}

function createRiverbendRenderer() {
  const canvas = document.getElementById("world-3d");
  const fallback = document.getElementById("world-scene");
  const controls = document.getElementById("world-camera");
  const help = document.getElementById("world-map-help");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) return null;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }

  const vertex = compile(gl.VERTEX_SHADER, `
    attribute vec3 a_position;
    attribute vec3 a_color;
    uniform mat4 u_camera;
    varying vec3 v_color;
    void main() {
      gl_Position = u_camera * vec4(a_position, 1.0);
      v_color = a_color;
    }
  `);
  const fragment = compile(gl.FRAGMENT_SHADER, `
    precision mediump float;
    varying vec3 v_color;
    void main() {
      gl_FragColor = vec4(v_color, 1.0);
    }
  `);
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));

  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const position = gl.getAttribLocation(program, "a_position");
  const color = gl.getAttribLocation(program, "a_color");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(color);
  gl.vertexAttribPointer(color, 3, gl.FLOAT, false, 24, 12);
  const camera = gl.getUniformLocation(program, "u_camera");
  const pins = Object.entries(riverbendLandmarks).map(([id, point]) => [document.getElementById(`pin-${id}`), point]);
  let angle = .55;
  let height = .69;
  let zoom = 1;
  let count = 0;
  let sceneKey = "";
  let pendingFrame = 0;
  let pointer = null;

  function draw() {
    pendingFrame = 0;
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const density = Math.min(globalThis.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * density);
    const h = Math.round(canvas.clientHeight * density);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const scale = Math.min(w / 19.6, h / 13.25) * zoom;
    const sx = 2 * scale / w;
    const sy = 2 * scale / h;
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const ch = Math.cos(height), sh = Math.sin(height);
    const centerY = .24;
    const matrix = [
      ca*sx,-sa*sh*sy,-sa*ch/28,0,
      0,ch*sy,-sh/28,0,
      -sa*sx,-ca*sh*sy,-ca*ch/28,0,
      0,-centerY*ch*sy,centerY*sh/28,1,
    ];
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(camera, false, matrix);
    gl.drawArrays(gl.TRIANGLES, 0, count);
    for (const [pin, [x,y,z]] of pins) {
      const left = 50 + 50 * (x*matrix[0] + z*matrix[8]);
      const top = 50 - 50 * (x*matrix[1] + y*matrix[5] + z*matrix[9] + matrix[13]);
      pin.style.left = `${left}%`;
      pin.style.top = `${top}%`;
      pin.style.visibility = left < 3 || left > 97 || top < 5 || top > 95 ? "hidden" : "";
    }
  }

  function redraw() {
    if (!pendingFrame) pendingFrame = requestAnimationFrame(draw);
  }

  const changes = {
    "world-left": () => { angle -= Math.PI / 8; },
    "world-right": () => { angle += Math.PI / 8; },
    "world-zoom-out": () => { zoom = Math.max(.72, zoom / 1.16); },
    "world-zoom-in": () => { zoom = Math.min(1.8, zoom * 1.16); },
    "world-reset-view": () => { angle = .55; height = .69; zoom = 1; },
  };
  const keyboard = new Map([
    ["ArrowLeft", "world-left"], ["ArrowRight", "world-right"], ["+", "world-zoom-in"],
    ["=", "world-zoom-in"], ["-", "world-zoom-out"], ["Home", "world-reset-view"],
  ]);
  for (const [id, change] of Object.entries(changes)) {
    document.getElementById(id).addEventListener("click", () => { change(); redraw(); });
  }
  canvas.addEventListener("keydown", (event) => {
    const action = keyboard.get(event.key);
    if (!action) return;
    event.preventDefault();
    changes[action]();
    redraw();
  });
  canvas.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (pointer?.id !== event.pointerId) return;
    angle += (event.clientX - pointer.x) * .008;
    height = Math.max(.36, Math.min(1.14, height + (event.clientY - pointer.y) * .006));
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    redraw();
  });
  canvas.addEventListener("lostpointercapture", () => { pointer = null; });
  const resize = new ResizeObserver(redraw);
  resize.observe(canvas);
  canvas.addEventListener("webglcontextlost", () => {
    resize.disconnect();
    cancelAnimationFrame(pendingFrame);
    riverbendRenderer = null;
    canvas.hidden = controls.hidden = help.hidden = true;
    fallback.hidden = false;
    for (const [pin] of pins) {
      pin.style.left = pin.style.top = pin.style.visibility = "";
    }
  });

  canvas.hidden = controls.hidden = help.hidden = false;
  fallback.hidden = true;
  return {
    update(level, built) {
      const nextKey = `${level}:${[...built].sort().join(",")}`;
      if (sceneKey === nextKey) return;
      sceneKey = nextKey;
      const mesh = buildRiverbendMesh(level, built);
      count = mesh.length / 6;
      gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
      redraw();
    },
  };
}
