(async () => {
  'use strict';

  const section = document.querySelector('#burg-rohbau');
  const canvas = section.querySelector('canvas');
  const status = section.querySelector('[data-burg-status]');
  const load = async name => {
    const response = await fetch(name);
    if (!response.ok) throw new Error(name);
    return response.json();
  };
  let detail, world, routes;
  try {
    [detail, world, routes] = await Promise.all(['burg_dgm.json','welt.json','karrenwege.json'].map(load));
  } catch {
    status.textContent = 'Die Höhen- und Wegedaten der Burg konnten nicht geladen werden.';
    return;
  }
  const unit = 8.4;
  const point = ([x, y]) => new THREE.Vector2((x - 810) / unit, (y - 740) / unit);
  const position = (p, h = 0) => new THREE.Vector3(p.x, height(p) + h, p.y);
  const clamp = THREE.MathUtils.clamp;
  const smooth = THREE.MathUtils.smoothstep;
  const entrance = point([844, 1006]);
  // Position am Bergfried und am burgseitigen Brückenkopf aus dem Weltmodell.
  const gateWorld = new THREE.Vector2(155.2,-143.7);
  const towerWorld = new THREE.Vector2(193.1,-97.75);
  const towerPlan = point([615,554]).sub(entrance);
  const surveyAngle = towerWorld.clone().sub(gateWorld).angle() - towerPlan.angle();
  const origin = new THREE.Vector2();
  const local = ([east,north]) => new THREE.Vector2(east,-north).sub(gateWorld).rotateAround(origin,-surveyAngle).add(entrance);
  const bridgeStart = local([147.6,150.1]);
  const bridgeEnd = entrance.clone().addScaledVector(entrance.clone().sub(bridgeStart).normalize(), 4);
  const bridgeDirection = bridgeEnd.clone().sub(bridgeStart).normalize();
  const bridgeSpan = bridgeStart.distanceTo(bridgeEnd);
  const start = bridgeStart.clone().addScaledVector(bridgeDirection,-3.5);
  const yard = point([811, 934]);
  const inner = point([805, 860]);
  const cartLimit = point([805, 899]).y;
  const road = [start,bridgeStart,entrance,bridgeEnd,...[[814,953],[811,934]].map(point)];
  const footpath = [[811,934],[805,890],[805,860],[803,829],[766,825],[754,819],[741,807],[715,768]].map(point);
  const walls = [];
  const keys = new Set();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe4e1d6);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias:true });
  } catch {
    status.textContent = 'Die 3D-Ansicht braucht WebGL.';
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding;
  const camera = new THREE.PerspectiveCamera(43, 1, .075, 380);
  scene.add(new THREE.HemisphereLight(0xfff4dc, 0x746e5a, .75));
  const sun = new THREE.DirectionalLight(0xffe6c6, .65);
  sun.position.set(-35, 65, 20);
  scene.add(sun);

  function sample(grid, east, north, spacing, values) {
    const x = (east - grid.x0) / spacing, y = (north - grid.y0) / spacing;
    const i = Math.floor(x), j = Math.floor(y);
    if (i < 0 || j < 0 || i >= grid.b - 1 || j >= grid.h - 1) return null;
    const k = j * grid.b + i;
    const upper = THREE.MathUtils.lerp(values[k], values[k+1], x-i);
    const lower = THREE.MathUtils.lerp(values[k+grid.b], values[k+grid.b+1], x-i);
    return THREE.MathUtils.lerp(upper,lower,y-j);
  }
  function height(p) {
    const map = p.clone().sub(entrance).rotateAround(origin,surveyAngle).add(gateWorld);
    const wide = world.gelaende;
    const coarse = sample(wide,map.x,-map.y,wide.z,wide.w) ?? wide.wasser;
    const fine = sample(detail,map.x,-map.y,detail.s,detail.z);
    const edge = Math.min(map.x-detail.x0, detail.x0+(detail.b-1)*detail.s-map.x,
      -map.y-detail.y0,detail.y0+(detail.h-1)*detail.s+map.y);
    return (fine === null ? coarse : THREE.MathUtils.lerp(coarse,100+fine/10,smooth(edge,0,9))) - 185;
  }
  function bridgeCoordinates(p) {
    const delta = p.clone().sub(bridgeStart);
    return [delta.dot(bridgeDirection), Math.abs(delta.cross(bridgeDirection))];
  }
  function travelHeight(p) {
    const [along, side] = bridgeCoordinates(p);
    if (along < -4 || along > bridgeSpan + 2 || side > 2.85) return height(p);
    const deck = 5.25 + 1.15 * clamp(along / bridgeSpan,0,1);
    const land = Math.max(0, -along, along - bridgeSpan);
    return THREE.MathUtils.lerp(deck,height(p),smooth(land,0,along < 0 ? 4 : 2));
  }
  function material(color) {
    return new THREE.MeshStandardMaterial({ color, roughness:1 });
  }
  const cap = material(0xa87a5e);
  const stone = [0x9d735d,0x966750,0xaf8066,0xb48870,0x9f7d68].map(material);
  const wood = material(0x5d422c);
  const iron = material(0x3c3932);
  function mesh(geometry, surface, where, group = scene) {
    const object = new THREE.Mesh(geometry, surface);
    object.position.copy(where);
    group.add(object);
    return object;
  }
  const terrain = new THREE.PlaneGeometry(272, 228, 230, 196);
  terrain.rotateX(-Math.PI / 2);
  const vertices = terrain.attributes.position;
  const colors = [];
  const grass = new THREE.Color();
  for (let i = 0; i < vertices.count; i++) {
    const p = new THREE.Vector2(vertices.getX(i), vertices.getZ(i));
    vertices.setY(i, height(p));
    grass.set(0x78845a).multiplyScalar(1 + .055 * Math.sin(i * 5.79) + .09 * Math.cos(p.x * .28 + p.y * .25));
    colors.push(grass.r, grass.g, grass.b);
  }
  terrain.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrain.computeVertexNormals();
  mesh(terrain, new THREE.MeshStandardMaterial({ vertexColors:true, roughness:1 }), new THREE.Vector3());

  function segment(a, b, h, width) {
    const center = a.clone().lerp(b, .5);
    const length = a.distanceTo(b);
    const ground = Math.min(height(a), height(center), height(b)) - 1.05;
    const top = height(center) + h;
    const block = mesh(new THREE.BoxGeometry(length + .045, top - ground, width),
      stone[Math.abs(Math.round(center.x * 17 + center.y * 11)) % stone.length],
      new THREE.Vector3(center.x, (ground + top) / 2, center.y));
    block.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x);
    const coping = mesh(new THREE.BoxGeometry(length, .16, width + .13), cap,
      new THREE.Vector3(center.x, top, center.y));
    coping.rotation.y = block.rotation.y;
    walls.push({ a, b, radius: width / 2 });
  }
  function wall(points, h = 3.2, width = .92) {
    const line = points.map(point);
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i];
      const count = Math.ceil(a.distanceTo(b) / 3.1);
      for (let j = 0; j < count; j++) segment(a.clone().lerp(b, j / count), a.clone().lerp(b, (j + 1) / count), h, width);
    }
  }
  wall([[398,845],[430,793],[467,732],[490,744]], 2.9);
  wall([[398,845],[679,937],[711,844],[769,858],[789,859]]);
  wall([[822,857],[899,844],[941,735]]);
  wall([[656,964],[789,1038],[800,1047],[833,1015]]);
  wall([[855,997],[892,976],[1069,772],[975,490]]);
  wall([[656,964],[643,997],[622,1060]], 2.8);
  wall([[711,871],[466,801],[506,716],[535,638],[525,498],[555,461],[596,444],[719,493],[785,547]], 3);
  wall([[770,554],[910,514]], 3.4);
  wall([[946,508],[1092,423],[1125,403],[1145,388],[1326,272],[1348,259],[1421,224]], 2.8);
  wall([[769,837],[769,860],[714,845],[614,798],[523,755],[568,668],[565,585],[565,505],[648,507],[725,521],[769,555],[781,794],[777,810]], 4.3, 1.1);
  wall([[371,185],[359,158],[381,151],[403,169],[448,172],[463,150],[484,169],[493,236],[518,286],[427,399],[360,322],[326,310],[326,287],[349,271],[371,185]], 2.5);

  function tower(coords, radius, h, sides = 16) {
    const p = point(coords);
    mesh(new THREE.CylinderGeometry(radius, radius + .14, h, sides), stone[1], position(p, h / 2 - .25));
    mesh(new THREE.CylinderGeometry(radius + .16, radius + .16, .21, sides), cap, position(p, h - .25));
    walls.push({ a:p, b:p, radius:radius + .12 });
  }
  [[399,845],[946,718],[1069,772],[902,969],[800,1047]].forEach(p => tower(p, 2.1, 5));
  tower([615,554], 4.15, 13, 4);
  tower([735,889], 1, 2.3);

  function gate(p, angle, clearance, h, base = height(p)) {
    const group = new THREE.Group();
    group.position.set(p.x,base,p.y);
    group.rotation.y = angle;
    scene.add(group);
    const pier = .58, openingTop = h - .87;
    const cross = new THREE.Vector2(Math.cos(angle), -Math.sin(angle));
    for (const sign of [-1, 1]) {
      const x = sign * (clearance + pier) / 2;
      mesh(new THREE.BoxGeometry(pier, h + .55, 1.35), stone[1], new THREE.Vector3(x, h / 2 - .275, 0), group);
      const side = p.clone().addScaledVector(cross, x);
      const depth = new THREE.Vector2(-cross.y, cross.x).multiplyScalar(.64);
      walls.push({ a:side.clone().sub(depth), b:side.clone().add(depth), radius:pier / 2 });
    }
    const arch = new THREE.Shape();
    const half = clearance / 2;
    const spring = openingTop - half;
    arch.moveTo(-half, spring);
    arch.absarc(0, spring, half, Math.PI, 0, true);
    arch.lineTo(half, h);
    arch.lineTo(-half, h);
    arch.closePath();
    const archGeometry = new THREE.ExtrudeGeometry(arch, { depth:1.25, steps:1, bevelEnabled:false });
    archGeometry.translate(0, 0, -.625);
    mesh(archGeometry, stone[2], new THREE.Vector3(), group);
    mesh(new THREE.BoxGeometry(clearance + 2 * pier + .12,.2,1.52), cap, new THREE.Vector3(0,h,0), group);
    return group;
  }
  const entranceModel = BurgEingang.bauen(scene,{
    bridgeStart,entrance,entranceAngle:.65,bridgeSpan,bottom:-2.6,
    deck:t => 5.25+1.15*t
  });
  for (const obstacle of entranceModel.obstacles) {
    const p = new THREE.Vector3(obstacle.x,0,obstacle.z).applyAxisAngle(new THREE.Vector3(0,1,0),.65);
    const center=entrance.clone().add(new THREE.Vector2(p.x,p.z));
    walls.push({a:center,b:center,radius:obstacle.radius});
  }
  gate(inner, .1, 2.45, 3.65);
  gate(point([932,507]), .48, 3.7, 3.7);

  const labels = [
    ['Oberburg', [667,685], 6],
    ['Vorburg', [927,884], 3],
    ['Eingang · Tor 23', [848,1010], 11],
    ['Burggraben', [924,1032], 2.4],
    ['Stadtaufstieg', [1110,833], 5],
    ['Tor 10', [828,873], 4.7]
  ].map(([label, coordinates, lift]) => {
    const tag = document.createElement('canvas');
    tag.width = 256;
    tag.height = 64;
    const context = tag.getContext('2d');
    context.font = 'bold 29px Georgia';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const width = context.measureText(label).width + 26;
    context.fillStyle = '#f8eedb';
    context.fillRect((256 - width) / 2,10,width,44);
    context.fillStyle = '#38281e';
    context.fillText(label,128,33);
    const texture = new THREE.CanvasTexture(tag);
    texture.encoding = THREE.sRGBEncoding;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({map:texture, depthTest:false}));
    sprite.position.copy(position(point(coordinates),lift));
    sprite.scale.set(23,5.75,1);
    scene.add(sprite);
    return sprite;
  });

  function path(points, width, tint, elevation = height) {
    const vertices = [];
    const faces = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i], b = points[i + 1];
      const direction = b.clone().sub(a).normalize();
      const side = new THREE.Vector2(-direction.y, direction.x).multiplyScalar(width / 2);
      const steps = Math.ceil(a.distanceTo(b));
      for (let j = 0; j <= steps; j++) {
        const p = a.clone().lerp(b, j / steps);
        const index = vertices.length / 3;
        for (const sign of [-1, 1]) {
          const edge = p.clone().addScaledVector(side,sign);
          vertices.push(edge.x,elevation(edge)+.095,edge.y);
        }
        if (j) faces.push(index-2,index-1,index,index-1,index+1,index);
      }
    }
    const strip = new THREE.BufferGeometry();
    strip.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    strip.setIndex(faces);
    strip.computeVertexNormals();
    const surface = material(tint);
    surface.side = THREE.DoubleSide;
    mesh(strip, surface, new THREE.Vector3());
  }
  const slopeRoad = routes.schloss.find(line => line.some(([x,y]) => x === 130.4 && y === 124.1));
  if (slopeRoad) path([...slopeRoad.slice(0,-1).map(local),start],3.7,0xbba486);
  const ditchRoad = routes.schloss.find(line => line.some(([x,y]) => x === 177.9 && y === 147.5));
  if (ditchRoad) path([local([142.7,136.1]),...ditchRoad.map(local)],2.3,0x897763);
  path([start,bridgeStart],3.35,0xb4a07d,travelHeight);
  path([bridgeEnd,...road.slice(4)],3.35,0xb4a07d,travelHeight);

  for (const z of [-1.76,1.76]) {
    const offset=new THREE.Vector2(-bridgeDirection.y,bridgeDirection.x).multiplyScalar(z*1.04);
    walls.push({a:bridgeStart.clone().add(offset),b:entrance.clone().add(offset),radius:.07});
  }

  // Ein paar verortete Hauskörper geben dem Aufstieg einen Anschluss an die Stadt.
  for (const house of world.haeuser) {
    if (!house.p || house.p.length < 3) continue;
    const [x,y] = house.p[0];
    if (x > 132 || x < 47 || y < 65 || y > 172) continue;
    const polygon = house.p.map(local);
    const shape = new THREE.Shape(polygon);
    const body = new THREE.ExtrudeGeometry(shape,{depth:house.n === 'Stiftskirche' ? 10 : 4.1,bevelEnabled:false});
    body.rotateX(Math.PI / 2);
    const floor = Math.min(...polygon.map(height));
    const top = Math.max(...polygon.map(height)) + (house.n === 'Stiftskirche' ? 8 : 3.6);
    body.scale(1,(top-floor)/(house.n === 'Stiftskirche' ? 10 : 4.1),1);
    mesh(body,stone[4],new THREE.Vector3(0,top,0));
  }
  path(footpath, 1.55, 0xb3a282);
  const turn = new THREE.CircleGeometry(4.65, 36);
  turn.rotateX(-Math.PI / 2);
  const turnVertices = turn.attributes.position;
  for (let i = 0; i < turnVertices.count; i++) {
    const p = yard.clone().add(new THREE.Vector2(turnVertices.getX(i),turnVertices.getZ(i)));
    turnVertices.setXYZ(i,p.x,height(p) + .048,p.y);
  }
  turn.computeVertexNormals();
  mesh(turn, material(0xb4a07d), new THREE.Vector3());

  const cart = new THREE.Group();
  scene.add(cart);
  mesh(new THREE.BoxGeometry(1.43,.22,2.1), wood, new THREE.Vector3(0,.63,0), cart);
  for (const x of [-.68,.68]) {
    mesh(new THREE.BoxGeometry(.115,.36,2.1), wood, new THREE.Vector3(x,.87,0), cart);
    const wheel = mesh(new THREE.CylinderGeometry(.40,.40,.115,16), iron, new THREE.Vector3(x * 1.22,.41,.13), cart);
    wheel.rotation.z = Math.PI / 2;
    const hub = mesh(new THREE.CylinderGeometry(.26,.26,.12,12), cap, new THREE.Vector3(x * 1.31,.41,.13), cart);
    hub.rotation.z = Math.PI / 2;
  }
  mesh(new THREE.BoxGeometry(.1,.11,1.4), wood, new THREE.Vector3(0,.47,-1.47), cart);

  function clear(p, radius) {
    if (Math.abs(p.x) > 85 || Math.abs(p.y) > 75) return false;
    return walls.every(({a,b,radius:wallRadius}) => {
      const segment = b.clone().sub(a);
      const t = segment.lengthSq() ? clamp(p.clone().sub(a).dot(segment) / segment.lengthSq(), 0, 1) : 0;
      return p.distanceTo(a.clone().addScaledVector(segment,t)) > radius + wallRadius;
    });
  }
  const initialAngle = Math.atan2(start.x - entrance.x, start.y - entrance.y);
  let mode = '';
  let player = start.clone();
  let heading = initialAngle;
  function setMode(next) {
    keys.clear();
    mode = next;
    player = (mode === 'fuss' ? yard : start).clone();
    heading = mode === 'fuss' ? 0 : initialAngle;
    cart.visible = mode !== 'fuss';
    labels.forEach(label => { label.visible = mode === 'uebersicht'; });
    section.querySelectorAll('[data-burg-modus]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.burgModus === mode)));
    if ((mode === 'karren' || mode === 'fuss')) canvas.focus({preventScroll:true});
  }
  setMode(new URLSearchParams(location.search).get('ansicht') === 'eingang' ? 'graben' : 'uebersicht');
  section.querySelectorAll('[data-burg-modus]').forEach(button => button.addEventListener('click', () => setMode(button.dataset.burgModus)));
  canvas.addEventListener('keydown', event => {
    if (!event.key.startsWith('Arrow')) return;
    event.preventDefault();
    keys.add(event.key);
  });
  window.addEventListener('keyup', event => keys.delete(event.key));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('blur', () => keys.clear());
  section.querySelectorAll('[data-burg-taste]').forEach(button => {
    const key = button.dataset.burgTaste;
    button.addEventListener('pointerdown', event => {
      if (mode !== 'karren' && mode !== 'fuss') return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      keys.add(key);
    });
    for (const event of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(event, () => keys.delete(key));
  });
  function allowed(p, angle) {
    if (mode === 'fuss') return clear(p,.25);
    if (p.y < cartLimit) return false;
    const forward = new THREE.Vector2(-Math.sin(angle),-Math.cos(angle));
    return [-.65,0,.9].every(offset => clear(p.clone().addScaledVector(forward,offset),.93));
  }
  let visible = false;
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(canvas);
  new ResizeObserver(() => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    camera.updateProjectionMatrix();
  }).observe(canvas);
  let last = 0;
  let previousNotice = '';
  function frame(time) {
    requestAnimationFrame(frame);
    const dt = Math.min(.045,(time - last) / 1000);
    last = time;
    if (!visible) return;
    const steering = Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'));
    const throttle = Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown'));
    const nextAngle = heading + steering * dt * (mode === 'karren' ? 1.05 : 1.55);
    if ((mode === 'karren' || mode === 'fuss') && allowed(player,nextAngle)) heading = nextAngle;
    const forward = new THREE.Vector2(-Math.sin(heading),-Math.cos(heading));
    const next = player.clone().addScaledVector(forward,throttle * dt * (mode === 'karren' ? 3.5 : 3.0));
    const blocked = (mode === 'karren' || mode === 'fuss') && throttle && !allowed(next,heading);
    if ((mode === 'karren' || mode === 'fuss') && !blocked) player = next;
    cart.position.set(player.x,travelHeight(player),player.y);
    cart.rotation.y = heading;
    let notice;
    if (mode === 'uebersicht') {
      camera.position.set(87,84,108);
      camera.lookAt(12,-2,9);
      notice = 'Blick vom Stadthang · über den Burggraben zur Oberburg';
    } else if (mode === 'graben') {
      camera.position.set(23,12.7,46);
      camera.lookAt(4.5,8,33);
      notice = 'Eingangstor 23 · Rotsandstein und hölzerne Zugbrücke über dem Burggraben.';
    } else if (mode === 'karren') {
      const eye = player.clone().addScaledVector(forward,-2.65);
      const target = player.clone().addScaledVector(forward,3.8);
      camera.position.set(eye.x,Math.max(travelHeight(eye),travelHeight(player)-.8)+2.25,eye.y);
      camera.lookAt(target.x,travelHeight(target)+.9,target.y);
      notice = blocked ? 'Hier ist die Durchfahrt zu Ende. Zurücksetzen oder zu Fuß weiter.' :
        player.y < entrance.y - 2 ? 'Vorburg · Auf dem hellen Platz kannst du wenden.' : 'Anfahrt · Durch das äußere Tor 23.';
    } else {
      camera.position.copy(position(player,1.68));
      camera.lookAt(position(player.clone().addScaledVector(forward,6),1.25));
      notice = blocked ? 'Hier steht eine Mauer. Dreh dich zum Durchgang.' :
        player.x < point([769,825]).x && player.y < inner.y ? 'Oberburg · Auf der Kuppe beim Bergfried.' : 'Zu Fuß · Folge dem schmalen Weg durch Tor 10.';
    }
    if (notice !== previousNotice) {
      status.textContent = notice;
      previousNotice = notice;
    }
    renderer.render(scene,camera);
  }
  requestAnimationFrame(frame);
})();
