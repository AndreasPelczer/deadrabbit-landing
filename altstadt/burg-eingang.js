// Shared geometry for the workbench and the playable Wertheim castle.
var BurgEingang = (() => {
  'use strict';
  function material(color) {
    return new THREE.MeshStandardMaterial({color,roughness:1});
  }
  function mesh(geometry,surface,position,group) {
    const object=new THREE.Mesh(geometry,surface);
    object.position.copy(position);
    group.add(object);
    return object;
  }
  function localBox(w,h,d,x,y,z,surface,group) {
    return mesh(new THREE.BoxGeometry(w,h,d),surface,new THREE.Vector3(x,y,z),group);
  }
  function beam(from,to,width,surface,group) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const vector = b.clone().sub(a);
    const object = mesh(new THREE.BoxGeometry(width,vector.length(),width),surface,a.lerp(b,.5),group);
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),vector.normalize());
  }
  function bauen(parent, options) {
    const {bridgeStart,entrance,deck,bottom,bridgeSpan,entranceAngle}=options;
    const approach=bridgeStart.distanceTo(entrance);
    const bridgeDirection=entrance.clone().sub(bridgeStart).normalize();
    const gateWidth=options.gateWidth || 3.35;
    const cap=material(0xa87a5e);
    const masonry = document.createElement('canvas');
    masonry.width = masonry.height = 256;
    const brush = masonry.getContext('2d');
    brush.fillStyle = '#786255';
    brush.fillRect(0,0,256,256);
    const masonryColors = ['#a77963','#9e7059','#855c4a','#b18570','#986e5e','#b88e78'];
    for (let row = 0; row < 20; row++) {
      for (let col = -1; col < 12; col++) {
        const key = row * 29 + col * 13;
        const x = col * 23 + (row % 2) * 11 + 2 * Math.sin(key);
        const y = row * 12.8;
        brush.fillStyle = masonryColors[Math.abs(key) % masonryColors.length];
        brush.fillRect(x,y+1,21.5,11.1);
        brush.fillStyle = '#ffffff22';
        brush.fillRect(x+1,y+1,19,1);
        brush.fillStyle = '#38251833';
        brush.fillRect(x+1,y+10,20,2);
      }
    }
    const sandstoneMap = new THREE.CanvasTexture(masonry);
    sandstoneMap.encoding = THREE.sRGBEncoding;
    sandstoneMap.anisotropy = 8;
    const redStone = new THREE.MeshStandardMaterial({map:sandstoneMap,roughness:.96});
    const oak = material(0x67503b);
    const woodDark = material(0x392c22);
    const wroughtIron = material(0x383634);
    const front=new THREE.Group();
    front.name='Burgtor 23';
    front.position.set(entrance.x,deck(approach/bridgeSpan),entrance.y);
    front.rotation.y=entranceAngle;
    parent.add(front);
    const group=front;
    const obstacles=[];
    const h=5.1, clearance=gateWidth, openingTop=h-.87, pier=.58;
    for (const sign of [-1,1]) {
      const x=sign*(clearance+pier)/2;
      localBox(pier,h+.55,1.35,x,h/2-.275,0,redStone,front);
      obstacles.push({x,z:0,radius:pier/2});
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
    mesh(archGeometry, redStone, new THREE.Vector3(), group);
    mesh(new THREE.BoxGeometry(clearance + 2 * pier + .12,.2,1.52), cap, new THREE.Vector3(0,h,0), group);
    const box=(w,height,d,x,y,z,surface) => localBox(w,height,d,x,y,z,surface,front);
    for (const sign of [-1,1]) {
      const x = sign * 3.38;
      const h = sign > 0 ? 8.3 : 7.65;
      const r = 1.64;
      const z = sign > 0 ? -.44 : .22;
      const towerHeight = h + 5.9;
      mesh(new THREE.CylinderGeometry(r,r+.19,towerHeight,32),redStone,new THREE.Vector3(x,h-towerHeight/2,z),front);
      mesh(new THREE.CylinderGeometry(r+.15,r+.15,.23,32),cap,new THREE.Vector3(x,h,z),front);
      for (let i=0;i<10;i++) {
        const a=i*Math.PI/5;
        const block=box(.47,.59,.44,x+Math.cos(a)*1.46,h+.35,z+Math.sin(a)*1.46,redStone);
        block.rotation.y=Math.PI/2-a;
      }
      for (const y of [2.4,5.25]) {
        box(.12,.63,.035,x,y,z+r+.012,woodDark);
        box(.13,.21,.036,x,y-.3,z+r+.012,woodDark);
      }
      obstacles.push({x,z,radius:r});
      // Open leaves sit along the passage, with iron hinge straps.
      const leafX = sign * 1.55;
      box(.12,2.52,1.30,leafX,1.29,-.77,oak);
      for (const y of [.57,1.9]) box(.15,.093,1.13,leafX,y,-.77,wroughtIron);
      box(.15,2.3,.04,sign*1.74,2.77,.68,woodDark);
    }
    for (let i = 0; i < 15; i++) {
      const a = (i+.5)*Math.PI/15;
      const half = gateWidth/2;
      const voussoir = box(.16,.28,.19,Math.cos(a)*(half+.115),5.1-.87-half+Math.sin(a)*(half+.115),.69,cap);
      voussoir.rotation.z = a-Math.PI/2;
    }
    for (const x of [-1.4,-.47,.47,1.4]) box(.46,.52,.65,x,5.31,0,redStone);
    const crossing=new THREE.Group();
    crossing.name='Hölzerne Zugbrücke';
    crossing.position.set(bridgeStart.x,0,bridgeStart.y);
    crossing.rotation.y=-bridgeDirection.angle();
    parent.add(crossing);
    const hinge = approach-.25;
    const movableStart = Math.max(hinge-3.1,hinge*.52);
    const bridgeDeck = x => deck(x / bridgeSpan);
    const plankMaterials = [oak,material(0x765741),material(0x8c6b50),material(0x795b43)];
    for (let x=.11, i=0; x<bridgeSpan; x+=.218,i++) {
      localBox(.211,.13,3.55,x,bridgeDeck(x)-.067,0,plankMaterials[i%4],crossing);
    }
    for (const z of [-1.29,1.29]) {
      for (const [a,b] of [[0,movableStart],[movableStart,hinge],[hinge,bridgeSpan]]) {
        beam([a,bridgeDeck(a)-.22,z],[b,bridgeDeck(b)-.22,z],.23,woodDark,crossing);
      }
    }
    for (const x of [0,movableStart,hinge,bridgeSpan]) {
      const top=bridgeDeck(x)-.24;
      if (x===0 || x>=hinge) {
        localBox(x===0 ? 1.3 : .85,top-bottom,4.0,x,(top+bottom)/2,0,redStone,crossing);
      } else {
        for (const z of [-1.25,1.25]) {
          beam([x,bottom+.9,z],[x,top,z],.34,woodDark,crossing);
          beam([x,bottom+2.2,-z],[x,top,z],.19,oak,crossing);
        }
      }
    }
    for (const z of [-1.76,1.76]) {
      for (const x of [.28,2.05,3.82,movableStart-.12]) {
        localBox(.14,.92,.16,x,bridgeDeck(x)+.43,z,woodDark,crossing);
      }
      beam([.22,bridgeDeck(.22)+.84,z],[movableStart-.08,bridgeDeck(movableStart-.08)+.84,z],.11,oak,crossing);
      beam([movableStart,bridgeDeck(movableStart)+.11,z*.92],[hinge,bridgeDeck(hinge)+3.6,z*.92],.035,wroughtIron,crossing);
      localBox(3.1,.12,.12,(movableStart+hinge)/2,bridgeDeck((movableStart+hinge)/2)+.04,z*.96,oak,crossing);
    }

    front.traverse(object => { if (object.isMesh) object.castShadow = object.receiveShadow = true; });
    crossing.traverse(object => { if (object.isMesh) object.castShadow = object.receiveShadow = true; });
    return {front,crossing,obstacles};
  }
  return {bauen};
})();
