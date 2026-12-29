/* Kachelbare Detailfarben für 4 × 4 m Boden. Monate wie in Date.getMonth(). */
var Bodentexturen = (function () {
  'use strict';

  var TAU = 2 * Math.PI;
  var PROFILE = {
    acker: {
      boden: [[97, 81, 69], [105, 78, 54], [122, 91, 56], [112, 82, 54]],
      bewuchs: [[131, 118, 100], [106, 128, 62], [155, 151, 66], [154, 126, 74]]
    },
    erdweg: {
      boden: [[119, 108, 93], [127, 105, 78], [151, 127, 89], [128, 103, 76]],
      bewuchs: [[126, 123, 92], [102, 120, 55], [116, 127, 58], [127, 119, 67]]
    },
    wiese: {
      boden: [[116, 114, 88], [84, 108, 54], [91, 112, 53], [113, 109, 57]],
      bewuchs: [[150, 145, 108], [132, 155, 71], [145, 155, 68], [157, 141, 80]]
    },
    trittpfad: {
      boden: [[121, 112, 98], [136, 114, 81], [149, 124, 87], [130, 108, 80]],
      bewuchs: [[124, 121, 92], [86, 109, 53], [105, 121, 56], [123, 116, 62]]
    }
  };

  function jahreszeit(monat) {
    return monat <= 1 || monat === 11 ? 0 : monat <= 4 ? 1 : monat <= 8 ? 2 : 3;
  }

  function zufall(saat) {
    return function () {
      saat ^= saat << 13;
      saat ^= saat >>> 17;
      saat ^= saat << 5;
      return (saat >>> 0) / 4294967296;
    };
  }

  function raster(n, ziehen) {
    return Float32Array.from({ length: n * n }, ziehen);
  }

  function achse(px, n) {
    var i = new Int32Array(px), j = new Int32Array(px), t = new Float32Array(px);
    for (var k = 0; k < px; k++) {
      var u = (k + .5) * n / px, f = u % 1;
      i[k] = Math.floor(u);
      j[k] = (i[k] + 1) % n;
      t[k] = f * f * (3 - 2 * f);
    }
    return { i: i, j: j, t: t };
  }

  function misch(a, b, t) { return a + (b - a) * t; }

  function weich(a, b, wert) {
    var t = Math.max(0, Math.min(1, (wert - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  function farbe(rgb, d) {
    return 'rgb(' + rgb.map(function (wert) {
      return Math.max(0, Math.min(255, Math.round(wert + d)));
    }).join(',') + ')';
  }

  function kachel(art, px, monat) {
    var canvas = document.createElement('canvas');
    canvas.width = canvas.height = px;
    var ctx = canvas.getContext('2d'), bild = ctx.createImageData(px, px), daten = bild.data;
    var mpp = px / 4, saison = jahreszeit(monat);
    var profil = PROFILE[art], erde = profil.boden[saison], gruen = profil.bewuchs[saison];
    var acker = art === 'acker', wiese = art === 'wiese', karren = art === 'erdweg';
    var ziehen = zufall(acker ? 7129 : wiese ? 5923 : karren ? 2713 : 8167);
    var grob = raster(8, ziehen), fein = raster(64, ziehen);
    var g = achse(px, 8), f = achse(px, 64);
    function mittellinie(y) { return 2 + .12 * Math.sin(TAU * y / 4) + .035 * Math.sin(TAU * y / 2); }
    function furcheVersatz(y) { return .024 * Math.sin(TAU * y / 4) + .014 * Math.sin(TAU * y / 2); }
    for (var y = 0, pos = 0; y < px; y++) {
      var gy = g.i[y] * 8, gn = g.j[y] * 8, fy = f.i[y] * 64, fn = f.j[y] * 64;
      var meterY = (y + .5) / mpp, mitte = mittellinie(meterY), versatz = furcheVersatz(meterY);
      for (var x = 0; x < px; x++, pos += 4) {
        var meterX = (x + .5) / mpp;
        var fleck = misch(misch(grob[gy + g.i[x]], grob[gy + g.j[x]], g.t[x]),
          misch(grob[gn + g.i[x]], grob[gn + g.j[x]], g.t[x]), g.t[y]);
        var korn = misch(misch(fein[fy + f.i[x]], fein[fy + f.j[x]], f.t[x]),
          misch(fein[fn + f.i[x]], fein[fn + f.j[x]], f.t[x]), f.t[y]);
        var licht = (fleck - .5) * 24 + (korn - .5) * 22 + (ziehen() - .5) * 9;
        var pflanzen = 0;
        if (acker) {
          // 13 Furchen auf 4 m. Hangseite hell, Furchengrund dunkel.
          var phase = ((meterX - versatz) * 3.25 + 13) % 1;
          var hang = Math.abs(phase - .29);
          licht += 15 * (1 - Math.min(hang, 1 - hang) * 3) - 21 * weich(.57, .93, phase) * (1 - weich(.93, 1, phase));
          pflanzen = saison === 0 ? 0 : (1 - weich(.045, .18, Math.abs(phase - .33))) * (.14 + .26 * korn);
        } else if (wiese) {
          pflanzen = .12 + .5 * fleck;
        } else {
          var quer = Math.abs(meterX - mitte);
          if (karren) {
            var rille = Math.abs(quer - .65);
            licht += 8 * (1 - weich(.12, .24, rille)) - 20 * (1 - weich(.07, .16, rille));
            pflanzen = (1 - weich(.24, .45, quer) + weich(1.05, 1.53, quer)) * (.68 + .28 * fleck);
          } else {
            pflanzen = weich(.22 + fleck * .13, .68, quer) * (.8 + .17 * korn);
          }
        }
        daten[pos] = misch(erde[0], gruen[0], pflanzen) + licht;
        daten[pos + 1] = misch(erde[1], gruen[1], pflanzen) + licht;
        daten[pos + 2] = misch(erde[2], gruen[2], pflanzen) + licht;
        daten[pos + 3] = 255;
      }
    }
    ctx.putImageData(bild, 0, 0);

    // Alle aufgemalten Details werden an beiden Kachelachsen fortgesetzt.
    function oval(x, y, rx, ry, winkel, ton) {
      var rand = Math.max(rx, ry), xs = [x], ys = [y];
      if (x < rand) xs.push(x + 4);
      if (x > 4 - rand) xs.push(x - 4);
      if (y < rand) ys.push(y + 4);
      if (y > 4 - rand) ys.push(y - 4);
      ctx.fillStyle = ton;
      ctx.beginPath();
      for (var i = 0; i < xs.length; i++) for (var j = 0; j < ys.length; j++) {
        ctx.moveTo((xs[i] + rx * Math.cos(winkel)) * mpp, (ys[j] + rx * Math.sin(winkel)) * mpp);
        ctx.ellipse(xs[i] * mpp, ys[j] * mpp, rx * mpp, ry * mpp, winkel, 0, TAU);
      }
      ctx.fill();
    }
    var details = zufall(31879);
    if (karren) {
      for (var p = 0; p < 6; p++) {
        var py = details() * 4, ps = p % 2 ? 1 : -1;
        var pr = .10 + details() * .18, xx = mittellinie(py) + ps * (.59 + details() * .12);
        oval(xx, py, .105, pr, .13, farbe(erde, -31));
        oval(xx + .012, py - .021, .073, pr * .86, .13, saison === 2 ? '#827660' : '#797a70');
        oval(xx - .022, py - pr * .32, .012, pr * .37, .13, '#a3997f');
      }
    }
    var ton = [-32, -19, 13, 26].map(function (d) { return farbe(erde, d); });
    var blatt = [-20, -8, 8, 21].map(function (d) { return farbe(gruen, d); });
    for (var n = 0; n < 780; n++) {
      var xx = details() * 4, yy = details() * 4, r = details(), winkel = details() * TAU;
      var quer = Math.abs(xx - mittellinie(yy));
      var gras = wiese || (karren ? quer < .34 || quer > 1.34 : quer > .46);
      if (acker) {
        gras = saison !== 0 && n % 3 !== 0;
        if (gras) xx = (((n % 13 + .33) / 3.25 + furcheVersatz(yy)) + 4) % 4;
      }
      var laenge = gras ? (saison === 0 || saison === 3 ? .029 : .058) : .035;
      if (art === 'trittpfad' && quer < .90) winkel = Math.PI / 2 + (r - .5) * .6;
      oval(xx, yy, .008 + r * laenge, .005 + r * (gras ? .006 : .015),
        winkel, (gras ? blatt : ton)[n % 4]);
      if (wiese && (saison === 1 || saison === 2) && n % 23 === 0) {
        var gelb = n % 2 === 0;
        oval(xx, yy, .015, .014, 0, gelb ? '#d5b557' : '#dbd6bc');
        oval(xx - .007, yy + .008, .005, .005, 0, gelb ? '#ad8538' : '#b4a366');
      }
    }
    return canvas;
  }

  // Transparente Seitenansichten, unten mittig verankert für Billboards.
  function sprite(art, px, monat) {
    var canvas = document.createElement('canvas');
    canvas.width = canvas.height = px;
    var ctx = canvas.getContext('2d'), saison = jahreszeit(monat);
    var ziehen = zufall(41357), winter = saison === 0;
    ctx.scale(px, px);
    var farben = winter ? ['#696748', '#87815a', '#a0986a'] :
      saison === 3 ? ['#646335', '#8e843e', '#a3914e'] : ['#415832', '#647f42', '#889e54'];
    function strich(x, y, z, h, breit, ton) {
      ctx.strokeStyle = ton; ctx.lineWidth = breit;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + (z - x) * .28, (y + h) * .57, z, h);
      ctx.stroke();
    }
    function blatt(x, y, rx, ry, winkel, ton) {
      ctx.fillStyle = ton;
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, winkel, 0, TAU); ctx.fill();
    }
    if (art === 'heckenband') {
      // Das Billboard erhält im Spiel ein Seitenverhältnis von 2 : 1,6.
      for (var ast = 0; ast < 21; ast++) {
        var x = .02 + ziehen() * .96, z = x + (ziehen() - .5) * .18;
        var h = .07 + ziehen() * .43;
        strich(x, .99, z, h, .009 + ziehen() * .014, '#654d38');
        for (var zweig = 0; zweig < 4; zweig++) {
          var y = misch(h, .85, ziehen()), seite = zweig % 2 ? 1 : -1;
          strich(misch(z, x, y), y + .09, z + seite * .09, y - .11, .006, '#745d42');
        }
      }
      for (var i = 0; i < (winter ? 105 : 380); i++) {
        var x = .025 + ziehen() * .95, y = ziehen();
        var krone = .18 + .09 * Math.cos(x * 23) + .09 * Math.sin(x * 45);
        if (y > krone && y < .85 - .13 * ziehen()) {
          blatt(x, y, .016 + ziehen() * .078, .013 + ziehen() * .041,
            ziehen() * TAU, farben[i % 3]);
        }
      }
      return canvas;
    }
    var weizen = art === 'getreidebuschel', distel = art === 'distel';
    var n = weizen ? 13 : distel ? 7 : 44;
    for (var i = 0; i < n; i++) {
      var fuss = .5 + (ziehen() - .5) * .21, spitze = .5 + (ziehen() - .5) * .81;
      var h = .14 + ziehen() * .51, ton = farben[i % 3];
      if (weizen && winter) h = .72 + ziehen() * .16;
      var stiel = weizen && saison >= 2 ? '#9a894d' : ton;
      strich(fuss, .99 - ziehen() * .025, spitze, h, .008 + ziehen() * .013, stiel);
      if (weizen && saison !== 0) {
        var aehre = saison >= 2 ? '#b9a565' : '#89934e';
        for (var k = 0; k < 5; k++) {
          blatt(spitze - .012, h - k * .013, .010, .025, -.5, aehre);
          blatt(spitze + .012, h - k * .013, .010, .025, .5, aehre);
        }
      }
      if (distel) {
        var y = misch(h, .95, .63), x = misch(fuss, spitze, .35);
        blatt(x - .03, y, .026, .085, -1.02, ton);
        blatt(x + .03, y + .03, .025, .073, .93, ton);
        blatt(spitze, h, .025, .039, 0, farben[0]);
        if (saison === 2) blatt(spitze, h - .021, .034, .023, .2, '#9a618f');
      }
    }
    return canvas;
  }

  return {
    acker: function (px, monat) { return kachel('acker', px, monat); },
    erdweg: function (px, monat) { return kachel('erdweg', px, monat); },
    wiese: function (px, monat) { return kachel('wiese', px, monat); },
    trittpfad: function (px, monat) { return kachel('trittpfad', px, monat); },
    sprite: {
      getreidebuschel: function (px, monat) { return sprite('getreidebuschel', px, monat); },
      grasbuschel: function (px, monat) { return sprite('grasbuschel', px, monat); },
      distel: function (px, monat) { return sprite('distel', px, monat); },
      heckenband: function (px, monat) { return sprite('heckenband', px, monat); }
    }
  };
}());
if (typeof module !== 'undefined' && module.exports) module.exports = Bodentexturen;
