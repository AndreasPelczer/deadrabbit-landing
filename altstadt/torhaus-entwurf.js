var TorhausEntwurf = (() => {
  'use strict';
  const torHalb = 1.8, obergeschoss = 3.8, treppenEnde = -5.6, treppenStart = .6;
  function hoehe(x, z, vorher = 0) {
    if (z < -7.3 || z > .65) return 0;
    if (Math.abs(x) < torHalb + .23) return vorher > obergeschoss - .25 ? obergeschoss : 0;
    return obergeschoss * THREE.MathUtils.clamp((treppenStart-z)/(treppenStart-treppenEnde),0,1);
  }
  function bauen(schnitt, einbau) {
    const gruppe = new THREE.Group(), verdeck = new THREE.Group();
    gruppe.add(verdeck);
    verdeck.visible = !schnitt;
    const mat = color => new THREE.MeshStandardMaterial({ color, roughness: .92 });
    const steine = [0x9a634b,0xa87358,0xb37f64,0x95614c,0xa36d55].map(mat);
    const fuge = mat(0x7d5140), holz = mat(0x67503a), planken = mat(0x916a45);
    const eisen = mat(0x403730), boden = mat(0xb39c81), fels = mat(0x80766a);
    function box(w,h,d,x,y,z,m,parent=gruppe) {
      const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
      o.position.set(x,y,z);parent.add(o);return o;
    }
    function mauer(x1,z1,x2,z2,unten,oben,parent=gruppe) {
      const l=Math.hypot(x2-x1,z2-z1), h=oben-unten;
      const wand=new THREE.Group();
      wand.position.set((x1+x2)/2,unten,(z1+z2)/2);
      wand.rotation.y=-Math.atan2(z2-z1,x2-x1);parent.add(wand);
      box(l+.07,h,.46,0,h/2,0,fuge,wand);
      const n=Math.ceil(h/.39), hz=h/n;
      for(let zeile=0;zeile<n;zeile++) {
        for(let x=-l/2-(zeile%2)*.34;x<l/2;x+=.72) {
          const links=Math.max(x,-l/2),rechts=Math.min(l/2,x+.70);
          if(rechts>links+.04)box(rechts-links,hz-.023,.49,(links+rechts)/2,
            (zeile+.5)*hz,0,steine[Math.abs(zeile+Math.round((x+l)*17))%steine.length],wand);
        }
      }
    }
    const bruecke = einbau ? einbau.laenge : 6.5;
    const anstieg = einbau ? einbau.anstieg : 0;
    const anfahrt = z => -anstieg * THREE.MathUtils.clamp((z-3.5)/(bruecke-3.5),0,1);
    box(11,.55,6,0,-.275,-2.5,boden);
    box(11,.55,5.25,0,-.275,-8.125,boden);
    if(!einbau) {
      box(8,.55,4,0,-.275,8.5,boden);
      box(15,.5,14,0,-3.3,1,fels);
    }
    const drehpunkt=.5, klappenlaenge=3, brueckenende=drehpunkt+klappenlaenge;
    const klappe=new THREE.Group(), ketten=[];
    klappe.position.z=drehpunkt;
    gruppe.add(klappe);
    for(let i=0;i<10;i++)box(3.55,.18,.3,0,-.09,(i+.5)*.3,i%3 ? planken : holz,klappe);
    const nPlanken=Math.ceil((bruecke-brueckenende)/.30);
    const brett=(bruecke-brueckenende)/nPlanken;
    for(let i=0;i<nPlanken;i++) {
      const z=brueckenende+(i+.5)*brett;
      box(3.55,.18,brett+.018,0,anfahrt(z)-.09,z,i%3 ? planken : holz);
    }
    for(const x of [-1.65,1.65]) {
      box(.19,.28,klappenlaenge,x,-.16,klappenlaenge/2,holz,klappe);
      const mitte=(bruecke+brueckenende)/2, laenge=bruecke-brueckenende;
      const winkel=Math.atan2(anstieg,laenge);
      box(.19,.28,laenge,x,anfahrt(mitte)-.16,mitte,holz).rotation.x=winkel;
      box(.12,.12,laenge,x,anfahrt(mitte)+.92,mitte,holz).rotation.x=winkel;
      for(let z=brueckenende+.18;z<bruecke;z+=1.35)box(.13,1,.13,x,anfahrt(z)+.42,z,holz);
      const kette=new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x,3.55,.25),new THREE.Vector3(x,.07,brueckenende-.16)
      ]);
      gruppe.add(new THREE.Line(kette,new THREE.LineBasicMaterial({color:0x44362c})));
      ketten.push({x,punkte:kette.getAttribute('position')});
    }
    for(const seite of [-1,1]) {
      const x=seite*3.65, innen=seite*torHalb;
      const kontur=[];
      // Gerundete Stirn und Rückseite, mit gerader Innenwand an der Torfahrt.
      for(let i=0;i<=14;i++) {
        const a=Math.PI*(1-i/14);
        kontur.push([seite*(3.65+1.85*Math.cos(a)),.52+1.82*Math.sin(a)]);
      }
      for(let i=0;i<=14;i++) {
        const a=Math.PI*i/14;
        kontur.push([seite*(3.65+1.85*Math.cos(a)),-5.7-1.6*Math.sin(a)]);
      }
      for(let i=1;i<kontur.length;i++) {
        const [ax,az]=kontur[i-1],[bx,bz]=kontur[i];
        mauer(ax,az,bx,bz,-.3,2.25,i<18 ? verdeck : gruppe);
        // Die Rundung würde hier quer über die obere Tür zum Wachraum laufen.
        // Pfeiler und Sturz stehen, dazwischen bleibt das ganze Podest offen.
        const amWachraum=i>15 && Math.min(Math.abs(ax),Math.abs(bx))<2.82;
        if(amWachraum) {
          mauer(ax,az,bx,bz,2.25,obergeschoss,verdeck);
          mauer(ax,az,bx,bz,6.06,6.7,verdeck);
        } else {
          mauer(ax,az,bx,bz,2.25,6.7,verdeck);
        }
        if(i%2===0)box(.48,.52,.48,ax,6.96,az,steine[i%5],verdeck);
      }
      // Zwei Türöffnungen an jedem Turm verbinden Halle, Treppe und Wachraum.
      mauer(innen,-1.62,innen,-5.65,0,3.81);
      mauer(innen,.53,innen,-1.62,2.88,3.81,verdeck);
      for(const z of [-1.52,.40])box(.25,2.55,.18,innen,1.275,z,steine[2]);
      box(.33,.22,2.13,innen,2.76,-.55,steine[2]);
      box(.18,.36,.19,innen-seite*.25,1.95,-1.30,eisen);
      box(.13,.21,.13,innen-seite*.32,1.99,-1.30,mat(0xe4a754));
      mauer(innen,.55,innen,-4.55,3.81,6.7,verdeck);
      const stufen=22, tiefe=(treppenStart-treppenEnde)/stufen;
      for(let i=0;i<stufen;i++) {
        const oben=(i+1)*obergeschoss/stufen;
        box(2.95,.18,tiefe+.025,x,oben-.09,treppenStart-(i+.5)*tiefe,planken);
      }
      box(2.96,.21,1.66,x,obergeschoss-.105,-6.42,holz);
    }
    // Über der Fahrgasse verbindet ein Wachraum beide oberen Podeste.
    box(3.74,.25,1.52,0,obergeschoss-.125,-6.4,holz);
    for(const z of [-7.13,-5.66])box(3.75,.78,.15,0,obergeschoss+.39,z,holz);
    mauer(-1.83,-7.31,1.83,-7.31,obergeschoss,6.4,verdeck);
    mauer(-1.83,-5.52,1.83,-5.52,obergeschoss+1.25,6.4,verdeck);
    box(4.05,.22,2.15,0,6.45,-6.45,holz,verdeck);
    // Sandsteinbogen über der 3,60 m breiten, stützenfreien Durchfahrt.
    for(let i=0;i<15;i++) {
      const a=(i+.5)*Math.PI/15;
      const o=box(.44,.40,.66,Math.cos(a)*1.97,1.6+Math.sin(a)*1.97,.45,steine[i%5],verdeck);
      o.rotation.z=a-Math.PI/2;
    }
    for(const x of [-2,2])box(.45,1.62,.65,x,.81,.45,steine[1]);
    // Die Wachstube liegt hinter dem Westturm und öffnet sich zur Durchfahrt.
    mauer(-5.3,-7.3,-5.3,-10.65,0,2.75,verdeck);
    mauer(-5.3,-10.65,-1.8,-10.65,0,2.75);
    mauer(-1.8,-10.65,-1.8,-9.6,0,2.75);
    mauer(-1.8,-8,-1.8,-7.3,0,2.75);
    mauer(-1.8,-9.6,-1.8,-8,2.1,2.75,verdeck);
    box(3.76,.24,3.55,-3.55,2.79,-8.97,holz,verdeck);
    box(.65,.12,1.10,-4.41,.76,-9.65,planken);
    box(.43,.73,.75,-4.41,.36,-9.65,holz);
    box(1.19,.14,.36,-4.22,.45,-10.23,planken);
    box(.15,.26,.15,-4.41,.96,-9.65,eisen);
    box(.055,.11,.056,-4.41,.99,-9.55,mat(0xe4a754));
    // Winde mit Haspel und Kurbel im Wachraum über der Durchfahrt.
    const windenz=-6.66, wellenhoehe=obergeschoss+.96;
    for(const x of [-.67,.67])box(.16,.96,.58,x,obergeschoss+.48,windenz,holz);
    const welle=new THREE.Group();
    welle.position.set(0,wellenhoehe,windenz);
    gruppe.add(welle);
    const trommel=new THREE.Mesh(new THREE.CylinderGeometry(.21,.21,1.26,14),holz);
    trommel.rotation.z=Math.PI/2;
    welle.add(trommel);
    for(const x of [-.52,.52]) {
      const reif=new THREE.Mesh(new THREE.TorusGeometry(.23,.04,5,16),eisen);
      reif.rotation.y=Math.PI/2;
      reif.position.x=x;
      welle.add(reif);
    }
    box(.11,.42,.09,.75,.19,0,eisen,welle);
    box(.23,.10,.10,.83,.40,0,holz,welle);

    let ziel=0, hub=0;
    const kannBedienen=(x,z,y)=>y>3.55 && Math.abs(x)<1.20 && z> -7 && z< -5.8;
    const winde={
      istOffen:()=>hub===0 && ziel===0,
      hinweis(x,z,y) {
        if(!kannBedienen(x,z,y))return '';
        if(hub!==ziel)return ziel ? 'Winde · Zugbrücke hebt sich' : 'Winde · Zugbrücke senkt sich';
        return ziel ? 'E · Zugbrücke ablassen' : 'E · Zugbrücke hochziehen';
      },
      benutzen(x,z,y) {
        if(!kannBedienen(x,z,y) || hub!==ziel)return false;
        ziel=1-ziel;
        return true;
      },
      weiter(dt) {
        if(hub===ziel)return;
        hub=ziel ? Math.min(1,hub+dt/2.5) : Math.max(0,hub-dt/2.5);
        const winkel=hub*hub*(3-2*hub)*Math.PI*.48;
        klappe.rotation.x=-winkel;
        welle.rotation.x=hub*Math.PI*4;
        for(const {x,punkte} of ketten) {
          const laenge=klappenlaenge-.16;
          punkte.setXYZ(1,x,Math.sin(winkel)*laenge+.07,Math.cos(winkel)*laenge+drehpunkt);
          punkte.needsUpdate=true;
        }
      }
    };
    if(einbau) {
      // Fundamente unter den runden Turmfronten und Stützen des festen Brückenteils.
      for(const x of [-3.65,3.65]) {
        const sockel=new THREE.Mesh(new THREE.CylinderGeometry(1.86,2.03,4,36),fuge);
        sockel.position.set(x,-2,.52);
        gruppe.add(sockel);
      }
      for(let z=4.2;z<bruecke-.6;z+=2.6)for(const x of [-1.42,1.42]) {
        box(.23,6,.23,x,anfahrt(z)-3,z,holz);
      }
    }
    gruppe.userData.rundgang={
      start:[0,7.9], deckung:verdeck, hoehe, interaktion:winde,
      anfahrt, bruecke, windenblick:{x:-.65,z:-5.94,hoehe:obergeschoss,winkel:.55,neigung:-.43},
      laufbereiche:[[-1.62,1.62,-10.9,einbau ? bruecke+.9 : 8.5],[-5,5,-1.39,.62],
        [-5.0,-2.06,-7.02,.62],[2.06,5.0,-7.02,.62],[-2.2,2.2,-7,-5.8],[-5.02,-2.02,-10.36,-7.56],
        [-2.2,-1.45,-9.39,-8.22]],
      hindernisse:[[-4.74,-4.08,-10.02,-9.10]], personen:[],
      sperrt(x,z,y) {
        if(hub>0 && z>drehpunkt-.1 && z<brueckenende+.1)return true;
        if(Math.abs(x)<2.06 && y>3.55)return z<=-7 || z>=-5.8;
        return Math.abs(x)>=1.62 && Math.abs(x)<=2.06 && z< -1.39 &&
          !(x<0 && z>-9.39 && z< -8.22);
      },
      orte:[['Zugbrücke',-1.6,1.6,.6,6.5,'Holzbrücke über dem Graben'],
        ['Westturm',-5,-2.06,-7.02,.62,'Treppe zum oberen Wachraum'],
        ['Wachstube',-5,-2,-10.36,-7.56,'Bank, Tisch und Laterne'],
        ['Ostturm',2.06,5,-7.02,.62,'Treppe und Rückweg'],
        ['Torfahrt',-1.7,1.7,-10.9,.6,'Durchfahrt zur Vorburg']]
    };
    return gruppe;
  }
  return { bauen };
})();
