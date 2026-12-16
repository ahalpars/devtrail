"use strict";

const riverbendLandmarks = {
  park: [-5.65, 1.8, 2.85],
  bridge: [.4, 1.12, .4],
  wetland: [2.85, 1.1, 3.6],
  market: [5.75, 1.72, -.52],
};

function buildRiverbendMesh(level, built) {
  const vertices = [];
  const colors = new Map();
  const [grass, water, bank, foliage, light] = [
    ["#918e69", "#56766b", "#b4a487", "#70804c", "#666557"],
    ["#a1a477", "#578d86", "#b8ad88", "#688d53", "#70685b"],
    ["#a2b67b", "#459ca6", "#c6b795", "#578750", "#61685b"],
    ["#99b678", "#388e9d", "#d3c39c", "#528a53", "#6e705c"],
    ["#8db376", "#328c9d", "#d9c49e", "#468356", "#f6c473"],
  ][level];

  function face(points, color, shade = 1, material = 0) {
    if (!colors.has(color)) {
      colors.set(color, [1, 3, 5].map((index) => parseInt(color.slice(index, index + 2), 16) / 255));
    }
    const rgb = colors.get(color).map((channel) => Math.min(1, channel * shade));
    for (let i = 1; i < points.length - 1; i++) {
      for (const point of [points[0], points[i], points[i + 1]]) vertices.push(...point, ...rgb, material);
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

  function disk(x, z, y, rx, rz, color, material = 0) {
    const points = Array.from({ length: 16 }, (_, i) => {
      const angle = i * Math.PI / 8;
      return [x + rx * Math.cos(angle), y, z + rz * Math.sin(angle)];
    });
    face(points, color, 1, material);
  }

  function crown(x, z, y, radius, height, color, sides = 8) {
    const pointAt = (row, side) => {
      const lat = (row / 4 - .5) * Math.PI;
      const lon = side * 2 * Math.PI / sides + row * .19;
      return [x + Math.cos(lat)*Math.cos(lon)*radius, y + Math.sin(lat)*height,
        z + Math.cos(lat)*Math.sin(lon)*radius];
    };
    for (let row = 0; row < 4; row++) {
      for (let side = 0; side < sides; side++) {
        const a = pointAt(row, side), b = pointAt(row, side + 1);
        const c = pointAt(row + 1, side + 1), d = pointAt(row + 1, side);
        const sun = Math.cos(side * 2 * Math.PI / sides + 1.35);
        const shade = .70 + row * .13 + sun * .09;
        face([a,b,d],color,shade);
        face([b,c,d],color,shade+.027);
      }
    }
  }

  function riverAt(z) {
    const center = .42 + .78 * Math.sin(-z * .58) + .14 * Math.sin(z * 1.05);
    const halfWidth = 1.10 + .12 * Math.cos(z * .75);
    return [z, center - halfWidth, center + halfWidth];
  }
  const banks = Array.from({ length: 49 }, (_, i) => riverAt(-5.65 + 11.3 * i / 48));
  const edge = 8.12;
  const verge = .32;
  const point = (x, y, z) => [x, y, z];
  function strip(a, b, leftA, rightA, leftB, rightB, y, color, material = 0) {
    face([point(leftA,y,a[0]),point(rightA,y,a[0]),point(rightB,y,b[0]),point(leftB,y,b[0])], color, 1, material);
  }
  function wall(x1, z1, x2, z2, y1, y2, color, shade = 1) {
    face([point(x1,y1,z1),point(x2,y1,z2),point(x2,y2,z2),point(x1,y2,z1)], color, shade);
  }

  box(0, 0, -.93, 16.70, 11.73, .18, "#344d40", "#6c8c73");
  box(0, 0, -.75, 16.38, 11.45, .27, "#82725c", "#927d64");
  const terrain = [];
  for (let i = 0; i < banks.length - 1; i++) {
    const a = banks[i], b = banks[i + 1];
    const [za, la, ra] = a, [zb, lb, rb] = b;
    strip(a,b,-edge,la-verge,-edge,lb-verge,0,grass,1);
    strip(a,b,ra+verge,edge,rb+verge,edge,0,grass,1);
    wall(-edge,za,-edge,zb,-.48,0,"#998164",.88);
    wall(edge,za,edge,zb,-.48,0,"#a38b6c",.94);
    face([[la-verge,0,za],[la,-.32,za],[lb,-.32,zb],[lb-verge,0,zb]], bank,.90,1);
    face([[ra,-.32,za],[ra+verge,0,za],[rb+verge,0,zb],[rb,-.32,zb]], bank,1,1);
    strip(a,b,la,ra,lb,rb,-.32,water,2);
    strip(a,b,la,la+.15,lb,lb+.15,-.317,level >= 2 ? "#78bdb4" : "#739186",2);
    strip(a,b,ra-.13,ra,rb-.13,rb,-.317,level >= 2 ? "#8bc7b3" : "#7b998b",2);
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
    strip(a,b,a[1]-.21,a[1]+.21,b[1]-.21,b[1]+.21,.014,"#ddd1ad",1);
    strip(a,b,a[2]-.19,a[2]+.19,b[2]-.19,b[2]+.19,.014,"#d8cbaa",1);
  }

  function house(x, z, width, depth, height, walls, roof) {
    const a = x - width / 2 - .09, b = x + width / 2 + .09;
    const c = z - depth / 2 - .09, d = z + depth / 2 + .09;
    const top = height + .55;
    disk(x+.13,z+.13,.009,width*.73,depth*.79,"#819466",1);
    box(x,z,0,width+.09,depth+.09,.12,"#a39883");
    box(x,z,0,width,depth,height,walls);
    face([[a,height,c],[a,height,d],[x,top,d],[x,top,c]],roof,.82);
    face([[b,height,c],[b,height,d],[x,top,d],[x,top,c]],roof);
    face([[a,height,d],[b,height,d],[x,top,d]],walls,1.05);
    face([[a,height,c],[b,height,c],[x,top,c]],walls,.88);
    for (const side of [-1,1]) {
      const eave = side < 0 ? a : b;
      for (let row = 1; row < 5; row++) {
        const t = row / 5;
        const xx = eave + (x - eave) * t;
        const yy = height + (top - height) * t + .008;
        face([[xx,yy,c],[xx,yy,d],[xx+side*.025,yy,d],[xx+side*.025,yy,c]],roof,side < 0 ? .73 : .87);
      }
      const end = z + side * (depth / 2 + .015);
      for (const offset of [-.26,.26]) {
        const xx = x + width * offset;
        const yy = height * .50;
        box(xx,end,yy,.30,.031,.32,"#f2e1be");
        box(xx,end+side*.020,yy+.035,.21,.024,.25,light);
        box(xx,end+side*.031,yy+.035,.031,.015,.25,"#d9c9a9");
        box(xx,end+side*.032,yy+.156,.22,.016,.026,"#d9c9a9");
        box(xx,end+side*.035,yy-.035,.33,.10,.055,"#af8d69");
      }
      const xx = x + side * (width / 2 + .025);
      for (const offset of [-.22,.22]) {
        const zz = z + depth * offset;
        box(xx,zz,height*.51,.05,.26,.28,"#e7d6b5");
        box(xx+side*.033,zz,height*.55,.026,.18,.21,light);
      }
    }
    box(x,z+depth/2+.038,0,.33,.042,height*.48,"#eddbb6");
    box(x,z+depth/2+.064,.065,.25,.045,height*.39,"#6a7866");
    box(x+.08,z+depth/2+.092,height*.24,.035,.025,.035,"#cda366");
    box(x,z+depth/2+.12,0,.40,.27,.06,"#998572","#cbb795");
    box(x+width*.22,z-depth*.20,height+.22,.18,.20,.52,"#8f6a58");
    box(x+width*.22,z-depth*.20,height+.73,.25,.25,.07,roof);
    box(x,(c+d)/2,top-.02,.085,depth+.25,.07,roof);
  }

  house(-5.8,-2.8,1.55,1.35,1.25,"#eed2a5","#b0654b");
  house(-3.62,-3.65,1.20,1.20,.97,"#e6d7b9","#687e73");
  house(-3.7,-.9,1.16,1.22,1.09,"#efc59e","#965343");
  house(-6.1,-.62,1.15,1.16,.87,"#ded3ad","#839485");
  house(4.25,-3.2,1.50,1.32,1.15,"#efd4ac","#a96051");
  house(6.42,-3.6,1.20,1.17,1.06,"#e3d3b1","#6c8276");
  house(6.59,1.12,1.32,1.26,1.11,"#efd0a4","#aa674f");
  slab(-4.95,-1.92,.012,3.09,.28,"#c6ba95");
  slab(-3.82,-2.82,.012,.28,1.75,"#c6ba95");
  slab(5.33,-2.43,.012,3.33,.30,"#c6ba95");
  slab(6.02,2.14,.012,2.46,.31,"#c6ba95");

  function tree(x, z, scale = 1, fruit = false) {
    disk(x+.20*scale,z+.17*scale,.012,scale*.57,scale*.42,"#768d5e",1);
    box(x,z,0,.13*scale,.14*scale,1.02*scale,"#856747");
    if (level >= 2 || fruit) {
      crown(x,z,1.16*scale,.53*scale,.49*scale,fruit ? "#83a656" : foliage);
      crown(x-.29*scale,z+.09*scale,.97*scale,.35*scale,.35*scale,fruit ? "#90ad60" : "#789b59");
      crown(x+.26*scale,z+.11*scale,1.02*scale,.37*scale,.31*scale,fruit ? "#749c50" : "#628b51");
      crown(x-.07*scale,z-.10*scale,1.40*scale,.30*scale,.28*scale,"#83a45c");
      if (fruit) {
        crown(x-.41*scale,z+.26*scale,.72*scale,.075,.08,"#f4ac61");
        crown(x+.24*scale,z+.34*scale,.93*scale,.075,.08,"#e77955");
      }
    } else {
      box(x+.11,z,.58*scale,.32*scale,.075*scale,.09*scale,"#766049");
      box(x+.24,z,.60*scale,.068*scale,.069*scale,.28*scale,"#766049");
      box(x-.045,z+.12,.37*scale,.082*scale,.30*scale,.1*scale,"#766049");
    }
  }

  const trees = [[-7.15,-4.2,1.23],[-7.46,-1.15,.85],[-2.13,-4.35,1.05],[3.6,-4.96,1.25],
    [7.25,-4.65,1.28],[-7.2,4.63,1.15],[-3.0,4.54,.85],[6.9,4.45,1.18],[4.87,2.77,.88],
    [-2.62,1.67,.83],[-1.99,4.25,.74],[4.05,4.62,1.07],[7.38,-.06,1.08]];
  for (const [x,z,s] of trees) tree(x,z,s);
  for (let i = 0; i < 34; i++) {
    const z = -5.35 + 10.7 * i / 34;
    const [, left, right] = riverAt(z);
    const side = i % 2 === 0 ? -1 : 1;
    const x = (side < 0 ? left : right) + side * (.10 + (i % 3) * .055);
    const scale = .065 + i % 5 * .022;
    crown(x,z,-.20 + (i % 3)*.045,scale,scale*.60,["#b0ad8d","#8d9985","#d0bea1"][i%3],6);
  }
  for (const [x,z] of [[-7.02,-2.61],[-4.35,-4.88],[-2.7,-1.77],[4.14,-1.58],[5.28,-4.79],
    [7.35,3.17],[-4.59,4.43],[-7.35,2.34],[3.94,1.45],[6.21,4.2]]) {
    for (let i=0; i<4; i++) crown(x+i*.17,z+Math.sin(i*2)*.10,.13,.19,.17,level < 2 ? "#889158" : "#779b56",6);
    if (level >= 3) {
      for (let i=0; i<5; i++) crown(x+i*.14,z+.12+(i%2)*.12,.23,.04,.04,i%2 ? "#ddab77" : "#edb4a7",6);
    }
  }
  for (const [x,z] of [[-4.15,1.55],[-4.0,4.50],[5.33,3.62],[7.06,-1.7],[-7.25,1.27]]) {
    const glow = level >= 3 ? "#f6cf83" : "#cabd97";
    box(x,z,0,.064,.064,.76,"#566b5b");
    box(x,z,.71,.16,.16,.17,glow);
    box(x,z,.86,.21,.21,.055,"#557260");
  }
  const litter = [[-4.8,4.2],[-6.5,1.1],[2.7,2.3],[7.2,2.7],[-2.4,.6],[-2.0,-3.2],[4.3,-1.7],[-5.0,2.8],[3.1,4.65],[6.3,-1.7]];
  litter.slice(0,[10,5,1,0,0][level]).forEach(([x,z],i) =>
    box(x,z,0,.18 + .04*(i%3),.14,.075,["#6d675b","#c6b490","#8f6b58"][i%3]));

  if (built.has("park")) {
    disk(-5.62,2.75,.015,1.55,1.12,"#94ac68",1);
    disk(-5.62,2.78,.019,1.2,.26,"#ded1a5",1);
    for (const [x,z] of [[-6.41,2.20],[-5.56,2.09],[-4.77,2.23],[-6.32,3.29],[-4.82,3.33]]) tree(x,z,.79,true);
    box(-5.58,3.24,.16,.62,.23,.065,"#ad784d","#cb9864");
    box(-5.58,3.33,.21,.62,.064,.19,"#ad784d");
    for (const x of [-5.79,-5.37]) box(x,3.24,0,.076,.18,.17,"#695344");
    for (let i=0; i<8; i++) {
      crown(-6.68 + i*.27,3.69 + Math.sin(i*.8)*.08,.09,.078,.078,i%2 ? "#dfad76" : "#d18483",6);
    }
  }
  if (built.has("bridge")) {
    const start = -1.38, end = 2.20, steps = 22;
    const height = (x) => .07 + .55 * Math.sin(Math.PI*(x-start)/(end-start));
    for (const x of [-1.05,1.9]) box(x,.40,-.33,.28,.84,height(x)+.34,"#9c8b72");
    for (let i=0; i<steps; i++) {
      const a = start + (end-start)*i/steps, b = start + (end-start)*(i+1)/steps;
      const ya = height(a), yb = height(b);
      const gap = .016;
      face([[a,ya,.03],[b-gap,yb,.03],[b-gap,yb,.77],[a,ya,.77]],i%3 ? "#cb9e69" : "#bd8d58");
      for (const z of [.03,.77]) {
        face([[a,ya-.13,z],[b,yb-.13,z],[b,yb,z],[a,ya,z]],"#8b694d");
        face([[a,ya+.34,z],[b,yb+.34,z],[b,yb+.40,z],[a,ya+.40,z]],"#a77d53");
        if (i%4 === 0 || i === steps-1) box(a,z,ya,.065,.073,.43,"#8f6747");
      }
    }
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
  const map = document.getElementById("world-map");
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
    attribute float a_material;
    uniform mat4 u_camera;
    varying vec3 v_color;
    varying vec3 v_position;
    varying float v_material;
    void main() {
      gl_Position = u_camera * vec4(a_position, 1.0);
      v_color = a_color;
      v_position = a_position;
      v_material = a_material;
    }
  `);
  const fragment = compile(gl.FRAGMENT_SHADER, `
    precision mediump float;
    varying vec3 v_color;
    varying vec3 v_position;
    varying float v_material;
    float noise(vec2 point) {
      vec2 tile = floor(point);
      vec2 fraction = fract(point);
      fraction = fraction * fraction * (3.0 - 2.0 * fraction);
      vec4 n = vec4(0.0, 29.17, 71.23, 100.40) + dot(tile, vec2(29.17, 71.23));
      n = fract(sin(n) * 1731.1);
      return mix(mix(n.x, n.y, fraction.x), mix(n.z, n.w, fraction.x), fraction.y);
    }
    void main() {
      vec2 ground = v_position.xz;
      vec3 color = v_color;
      float grain = noise(ground * 27.0) - 0.5;
      if (v_material > 1.5) {
        float shimmer = noise(ground * vec2(2.8, 11.0));
        float ripple = sin(ground.y * 25.0 + ground.x * 4.0 + 2.6 * noise(ground * 4.0));
        float glint = smoothstep(0.57, 0.90, shimmer) * smoothstep(0.72, 1.0, ripple);
        color = mix(color * (0.88 + noise(ground * 1.6) * 0.18), vec3(0.82, 0.92, 0.85), glint * 0.62);
      } else if (v_material > 0.5) {
        color *= 0.94 + 0.12 * noise(ground * 1.3) + 0.09 * grain;
      } else {
        color *= 0.975 + 0.04 * noise(v_position.xy * 26.0 + ground.yx * 16.0);
      }
      gl_FragColor = vec4(color, 1.0);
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
  const material = gl.getAttribLocation(program, "a_material");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 28, 0);
  gl.enableVertexAttribArray(color);
  gl.vertexAttribPointer(color, 3, gl.FLOAT, false, 28, 12);
  gl.enableVertexAttribArray(material);
  gl.vertexAttribPointer(material, 1, gl.FLOAT, false, 28, 24);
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

  function zoomBy(factor) {
    zoom = Math.max(.72, Math.min(2.15, zoom * factor));
    redraw();
  }
  function resetView() {
    angle = .55;
    height = .69;
    zoom = 1;
    redraw();
  }
  function wheelZoom(event) {
    if (event.ctrlKey || event.deltaY === 0) return;
    event.preventDefault();
    const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
    const steps = Math.max(-180, Math.min(180, event.deltaY * units));
    zoomBy(Math.exp(-steps * .0017));
  }
  map.addEventListener("wheel", wheelZoom, { passive: false });
  document.getElementById("world-reset-view").addEventListener("click", resetView);
  const keyboard = new Map([
    ["ArrowLeft", () => { angle -= Math.PI / 12; redraw(); }],
    ["ArrowRight", () => { angle += Math.PI / 12; redraw(); }],
    ["+", () => zoomBy(1.16)], ["=", () => zoomBy(1.16)], ["-", () => zoomBy(1 / 1.16)],
    ["Home", resetView],
  ]);
  canvas.addEventListener("keydown", (event) => {
    const action = keyboard.get(event.key);
    if (!action) return;
    event.preventDefault();
    action();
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
    map.removeEventListener("wheel", wheelZoom);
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
      count = mesh.length / 7;
      gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
      redraw();
    },
  };
}
