#!/usr/bin/env python3
"""Baut pelczer.de/uebersicht/ – Andreas' Liste von allem, was auf pelczer.de hängt.

Aufruf (nach jeder neuen Seite):  python3 uebersicht/bauen.py
Liest alle .html aus git, holt Titel + letztes Änderungsdatum, sortiert nach Thema.
Die Übersicht selbst ist nirgends verlinkt und für Google gesperrt (noindex) – geheim ist sie nicht.
"""
import html, re, subprocess
from pathlib import Path

WURZEL = Path(__file__).resolve().parent.parent
os_ = lambda *a: subprocess.run(a, cwd=WURZEL, capture_output=True, text=True).stdout

# Thema je Pfadanfang – das erste passende gewinnt. Neue Ordner landen unter „Sonstiges“.
THEMEN = [
    ('Kunden: RENT US Glanzgarage', ('rentus/', 'glanzgarage/', '3d-check/', '3d-test/', 'schaden/', 'politur/', 'spiel/')),
    ('Kunden: Ambiente con Cuore (Stefania)', ('cuore/',)),
    ('Kunden: Containerdienst Funk', ('funk/',)),
    ('Kunden: Pizza-Schmiede', ('pizza/',)),
    ('Kunden: weitere', ('ronny/', 'tattoo-opening', 'goldschmitt-bau', 'weetech/')),
    ('Spiele & Arcade', ('arcade/', 'huette/', 'altstadt/', 'dorf/')),
    ('Wertheim & Geschichte', ('wertheim/',)),
    ('Mopsinho (Pflege-App, eigene Domains)', ('mopsinho/',)),
    ('Mops / iMOPS / baumops', ('imops', 'gastro-grid', 'baumops-logikplan/', 'construction-grid-logikplan/', 'scrummops')),
    ('Bücher & Leseproben', ('books/', 'leseprobe-')),
    ('Apps (App Store)', ('apps/', 'fuer-schulen', 'wattwandern')),
    ('Werkstatt & Basteln', ('werkstatt/',)),
    ('Selbstständigkeit', ('selbststaendig/',)),
    ('Rechtliches', ('legal/',)),
    ('Startseite', ('index.html',)),
]
# Nur Technik, gehört nicht in die Liste
WEG = re.compile(r'^(uebersicht/|rentus/google[0-9a-f]+\.html$)')
# Kurze Merkzettel, wo der Titel nicht reicht
NOTIZ = {
    'cuore/mandala.html': 'für Geschenke: …/mandala.html?fuer=dich',
    'arcade/index.html': 'Kurzadresse pelczer.de/arcade → Sumpf-Automat',
}
# PDFs auf pelczer.de: Titel von Hand (PDFs haben kein <title>, und noindex geht bei PDFs nicht)
PDF_TITEL = {
    'mopsinho/Mopsinho-Bem-vindo.pdf': ('Mopsinho – Bem-vindo (PDF, 11 Folien, PT)',
                                        'für den Kontakt in Brasilien · Stand November 2026 · deutsche Fassung in den Folien-Notizen'),
}
# Aus der Werkschau (claude.ai/artifact/PDtoEe2ZU3ibSsVwcJSQ5b, Stand 09.11.): private Artefakte, öffnen nur mit Andreas' Login.
# 🔴 Repo ist öffentlich: nichts mit Kundendaten oder Privatem (weggelassen: LV-Skelett eines Bauherrn, Aura-125-Modell,
# Gründungs-Weiche, Konten absichern, Morgenbriefing, die doppelte „Blatt“-Fassung).
ARTEFAKTE = [  # (Thema-Pfad, Datum, Titel, Artefakt-Id)
    ('werkstatt/', '2026-10-28', 'Pi-Werkbank – Steckpläne, Pico, Kühlschrank-Wächter', 'EvCULEV8xkJQKi1jV3nNeg'),
    ('mopsinho/', '2026-10-25', 'Medi-Mops Bauplan', 'KAuzxpgbHpUaFHZCHijwrM'),
    ('mopsinho/', '2026-10-19', 'Medi-Mops – Willkommen (Deutsch)', 'Hz5JwL5LUqJuWXkSCLMAqJ'),
    ('mopsinho/', '2026-11-15', 'Mopsinho – Bem-vindo (Folien, PT)', 'DXpHHfb4JkkdQdEhyF5djD'),
    ('mopsinho/', '2026-10-19', 'Medi-Mops Brasil – Plan mit Recherche', 'TSQEALWZAdXvh5mgyRFiLA'),
    ('imops', '2026-09-21', 'Wo der Mops steht', 'P7ybAevpUML9699mwDSNcZ'),
    ('imops', '2026-10-19', 'Mops – Werbekonzepte · D + BR', 'LQGteKVmHh9ShSutapkrVi'),
    ('imops', '2026-10-10', 'Mops-Bautafel 10.10.', 'RAz4sMVL1YNUrfXgBHsSLU'),
    ('imops', '2026-10-01', 'Vom Global zum Mopskernel', 'BY7tQsmA2LF7eQHfMg91RP'),
    ('imops', '2026-09-25', 'Was der Mops kann', 'MFMoZ9Whxno8AcRNzxxyHE'),
    ('imops', '2026-09-24', 'Wie weit ist der Mops', 'TNvudgmoMQc3vFrJv2JKD1'),
    ('imops', '2026-09-23', 'iMOPS Kernel-Umbau', 'A7CyywQu6pR1TYWtdEKgkT'),
    ('imops', '2026-09-21', 'Kontrolle ohne Überwachung', 'HA4pWXtnRawLkTDg1ebZxe'),
    ('imops', '2026-09-21', 'Nachunternehmer im Mops', '1ubCzix3UtVMVJ6G5sKXNB'),
    ('imops', '2026-09-21', 'Was morgen dran wäre', 'Cgmy5rmmVQBin5zeX3vRen'),
    ('imops', '2026-09-20', 'Ablaufplan-Skizze', 'Uc6mpQ6X9bgqHXNvLWgsve'),
    ('imops', '2026-09-20', 'Material & Bestellung', 'KbixfHH6j86Nv6jYGF8BLQ'),
    ('imops', '2026-09-20', 'Preis-Wächter', 'WHWfgMuEXYXzgwDcLi1TKW'),
    ('imops', '2026-09-20', 'Klickplan – heute gebaut', 'RX1vKVDMW5YFZ9C4y2Hf8j'),
    ('imops', '2026-09-20', 'Klickplan – Zeit & Dienstplan', 'AAHhPGDa192V4PW4szpGpY'),
    ('imops', '2026-09-20', 'Zeit im Canvas', '1s4gvVDu8QgQi8rToUSN8T'),
    ('imops', '2026-09-20', 'Paolo · Übergabe-Fluss', '5u9MNAxaGCQ4ZY949avApK'),
    ('imops', '2026-09-19', 'Mops-Klickplan', 'Hm5FHrShM6LMtCgGYihn5n'),
    ('imops', '2026-09-19', 'iMOPS Feature-Tracker', 'Q2d1e8DBXsRVm7AujeMKuJ'),
    ('imops', '2026-09-19', 'iMOPS vs. PlanCraft vs. BauSU', 'EsN5Mghv4nxQb1pSbDkaQa'),
    ('imops', '2026-09-18', 'Raphis LV-Tisch', 'XeZmbzKVwFhCsxpmZVbayE'),
    ('imops', '2026-09-18', 'Raphis Bon', 'EnXCgsCoZkcLfwGddpW7Uz'),
    ('imops', '2026-09-17', 'iMOPS Testliste', '7GUPBuLxGzirzSufmGQpgK'),
    ('imops', '2026-09-16', 'Dezimalstunden-Rechner', 'E7NcgeEM5JY3n2fKcTuKqo'),
    ('imops', '2026-09-16', 'Mops Engine – Kalkulationspipeline', '6QQhBMALh6ej9M9CvRxQbN'),
    ('imops', '2026-09-14', 'Wie der Mops jede Zahl rechnet', 'BXeGnrLQhRVyDxyubZy9wV'),
    ('imops', '2026-09-14', 'Was bleibt dem Chef? (Rechner)', 'D3CBcpZJ3ZF3CHekF4BDAu'),
    ('imops', '2026-09-14', 'Bagger – Zeit für 1 m³ (Rechner)', '5a2yHXWroAAUXvinXPmLJR'),
    ('imops', '2026-09-14', 'Pläne & Leistungsverzeichnis', 'Q9427n7D95MZeWVVLjjzvY'),
    ('imops', '2026-09-14', 'Gesellenstück Hofeinfahrt', 'Tq2DLVmfeGFEbnXUu7VGns'),
    ('imops', '2026-09-13', 'Hofeinfahrt · Auftrag bis Rechnung', '7AwxPNj3ME1nkCjCiXs6f2'),
    ('imops', '2026-08-26', 'Wie der Mops Bauteilnamen liest', 'BakwpM3d62yCWkKvsRf2r2'),
    ('cuore/', '2026-10-23', 'Cuore Textabgleich', 'SH5T2WrPrJkgnKjS4E4RWL'),
    ('pizza/', '2026-10-16', 'Pizza-Schmiede – was wir noch brauchen', 'WWsydmvc4wnXJfwb8G7qVb'),
    ('funk/', '2026-09-25', 'Samstag bei Romina (Funk)', 'JHQ1m1VxUVYGLzzwPnPqN5'),
    ('funk/', '2026-09-23', 'Termin wählen – Containerdienst Funk', 'J5ZmH7JrdKB7v67LW5yzCp'),
    ('funk/', '2026-08-31', 'Funk Altdaten-Putzliste', 'HRwPEtS8qpbk8y81DWhxeK'),
    ('ronny/', '2026-09-24', 'Dienstag bei Ronny', 'HMPpoj3PCv2vnRabrZJeA8'),
    ('rentus/', '2026-07-27', 'RENT US Glanzgarage – Leistungsübersicht', 'MAemD11PDGVeVAvAsirGaA'),
    ('selbststaendig/', '2026-09-14', 'Was muss deine Stunde kosten? (Rechner)', 'WwGTpo6gNW3hgmHpHc2ew8'),
    ('wertheim/', '2026-10-13', 'Wertheim zu Fuß', '7aZWY52ahnMNBXTGyQEE3o'),
    ('wertheim/', '2026-10-13', 'Wertheimer Zeitstrahl', 'VDC8cx5if7zPzDyT5NCAVV'),
    ('wertheim/', '2026-10-08', 'Wertheimer Häuserbuch', 'Auj19wMt9wqurcEsBhvSyW'),
    ('wertheim/', '2026-10-07', 'Wertheimer Fotoliste', 'HG5TheL3rw6Qgo6VQSnQDN'),
    ('dorf/', '2026-10-02', 'URPHAED – Das Dorf', 'GQJpk5xmSJkzeb88DSG9RW'),
    ('sonstiges/', '2026-09-18', 'Das Blatt, das Wurzeln schlug', 'SnxqddQrAeedzCoKtrzv9E'),
    ('sonstiges/', '2026-11-09', 'Werkschau – alle Artefakte auf einen Blick', 'PDtoEe2ZU3ibSsVwcJSQ5b'),
]
# Kundenseiten mit eigener Domain (eigenes Repo, nicht auf pelczer.de) – Pfad = Thema-Schlüssel, Datum aus deren git
EXTERN = [
    dict(pfad='cuore/', adresse='ambiente-con-cuore.de', titel='Ambiente con Cuore – die echte Seite (eigene Domain)',
         repo=Path.home() / 'XcodeProjects/ambiente-con-cuore-seite', notiz='live seit 22.10. · gebaut aus portal/bauen.py --oeffentlich'),
    dict(pfad='mopsinho/', adresse='mopsinho.de', titel='Mopsinho – die Seite zur App (PT/DE)',
         repo=Path.home() / 'AndroidStudioProjects/mopsinho-site',
         notiz='gekauft 23.10. bei Strato · noch nicht online (Parkseite) · Seite liegt lokal in mopsinho-site'),
    dict(pfad='mopsinho/', adresse='mopsinho.com', titel='Mopsinho – .com, für später nach Brasilien',
         repo=Path.home() / 'AndroidStudioProjects/mopsinho-site',
         notiz='gekauft 23.10. bei Strato · noch nicht online (Parkseite) · .com.br noch offen'),
]


def seiten():
    startseite = (WURZEL / 'index.html').read_text(errors='ignore')
    verlinkt = set(re.findall(r'href="(?:https://pelczer\.de)?/?([^"#?:]+)"', startseite))
    for pfad in os_('git', 'ls-files', '*.html').split():
        if WEG.match(pfad):
            continue
        text = (WURZEL / pfad).read_text(errors='ignore')
        t = re.search(r'<title>(.*?)</title>', text, re.S)
        titel = html.unescape(re.sub(r'\s+', ' ', t.group(1)).strip()) if t else pfad
        titel = re.sub(r'\s*[|—–-]\s*pelczer\.de\s*$', '', titel)
        datum = os_('git', 'log', '-1', '--format=%cs', '--', pfad).strip()
        url = pfad[:-len('index.html')] if pfad.endswith('index.html') else pfad
        yield dict(pfad=pfad, url=url, titel=titel, datum=datum,
                   versteckt='noindex' in text.lower(),
                   start=pfad in verlinkt or url in verlinkt or url.rstrip('/') in verlinkt)
    for pfad in os_('git', 'ls-files', '*.pdf').split():
        titel, notiz = PDF_TITEL.get(pfad, (Path(pfad).name, ''))
        datum = os_('git', 'log', '-1', '--format=%cs', '--', pfad).strip()
        yield dict(pfad=pfad, url=pfad, titel=titel, datum=datum, versteckt=False, start=False, notiz=notiz)
    for thema_pfad, datum, titel, aid in ARTEFAKTE:
        yield dict(pfad=thema_pfad + '!claude:' + aid, url='https://claude.ai/artifact/' + aid, titel=titel, datum=datum,
                   versteckt=True, start=False, privat=True, anzeige='claude.ai · Artefakt')
    for x in EXTERN:
        index = (x['repo'] / 'index.html').read_text(errors='ignore') if (x['repo'] / 'index.html').exists() else ''
        datum = subprocess.run(['git', 'log', '-1', '--format=%cs'], cwd=x['repo'], capture_output=True, text=True).stdout.strip()
        yield dict(pfad=x['pfad'] + '!' + x['adresse'], url='https://' + x['adresse'] + '/', titel=x['titel'], datum=datum,
                   versteckt='noindex' in index.lower(), start=False, notiz=x['notiz'], anzeige=x['adresse'])


def thema(pfad):
    for name, anfaenge in THEMEN:
        if pfad.startswith(anfaenge):
            return name
    return 'Sonstiges'


def bauen():
    alle = list(seiten())
    gruppen = {}
    for s in alle:
        gruppen.setdefault(thema(s['pfad']), []).append(s)
    reihenfolge = [n for n, _ in THEMEN] + ['Sonstiges']
    e = html.escape
    abschnitte = []
    for name in reihenfolge:
        liste = sorted(gruppen.get(name, []), key=lambda s: s['pfad'])
        if not liste:
            continue
        zeilen = []
        for s in liste:
            marken = []
            if s['start']:
                marken.append('<span class="m start">auf Startseite</span>')
            if s.get('privat'):
                marken.append('<span class="m priv">nur mit Login</span>')
            else:
                marken.append('<span class="m vers">nicht bei Google</span>' if s['versteckt'] else '<span class="m oeff">bei Google</span>')
            n = s.get('notiz') or NOTIZ.get(s['pfad'])
            notiz = f'<div class="notiz">{e(n)}</div>' if n else ''
            href = s['url'] if s['url'].startswith('https://') else '/' + s['url']
            zeilen.append(
                f'<li data-such="{e((s["titel"] + " " + s["pfad"]).lower())}">'
                f'<a href="{e(href)}" target="_blank" rel="noopener"><span class="t">{e(s["titel"])}</span>'
                f'<span class="p">{e(s.get("anzeige") or "pelczer.de/" + s["url"])}</span></a>'
                f'<div class="r"><span class="d">{e(s["datum"])}</span>{"".join(marken)}</div>{notiz}</li>')
        abschnitte.append(f'<section><h2>{e(name)} <small>{len(liste)}</small></h2><ul>{"".join(zeilen)}</ul></section>')

    neu = sorted(alle, key=lambda s: s['datum'], reverse=True)[:8]
    neu_html = ''.join(f'<li><a href="{e(s["url"] if s["url"].startswith("https://") else "/" + s["url"])}" target="_blank" rel="noopener">{e(s["titel"])}</a> <span class="d">{e(s["datum"])}</span></li>' for s in neu)
    stand = os_('git', 'log', '-1', '--format=%cs').strip()

    seite = VORLAGE.replace('{{ANZAHL}}', str(len(alle))).replace('{{STAND}}', stand) \
                   .replace('{{NEU}}', neu_html).replace('{{ABSCHNITTE}}', ''.join(abschnitte))
    (WURZEL / 'uebersicht' / 'index.html').write_text(seite)
    print(f'{len(alle)} Seiten in {len(abschnitte)} Themen → uebersicht/index.html')


VORLAGE = '''<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Was hängt an pelczer.de</title>
<style>
:root{--bg:#0b0d0f;--panel:#13171b;--ink:#e9edf1;--soft:#c2cad3;--muted:#828d99;--green:#36d07a;--amber:#e0a83a;--line:#222a31;
--mono:"SF Mono",ui-monospace,Menlo,Consolas,monospace;--sans:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--sans);line-height:1.45}
main{max-width:860px;margin:0 auto;padding:28px 16px 60px}
h1{font-family:var(--mono);font-size:1.35rem;margin:0 0 4px}
.unter{color:var(--muted);font-size:.9rem;margin:0 0 20px}
input{width:100%;padding:11px 14px;border-radius:10px;border:1px solid var(--line);background:var(--panel);color:var(--ink);font-size:1rem;margin-bottom:22px}
input:focus{outline:2px solid var(--green-dim,#1f7d4c);border-color:transparent}
.kasten{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin-bottom:26px}
.kasten h2{margin-top:0}
.kasten ul{margin:0;padding-left:18px}.kasten li{margin:3px 0}
.kasten a{color:var(--ink)}
h2{font-family:var(--mono);font-size:.95rem;color:var(--green);margin:26px 0 8px;letter-spacing:.02em}
h2 small{color:var(--muted);font-weight:normal}
section ul{list-style:none;margin:0;padding:0}
section li{border-bottom:1px solid var(--line);padding:9px 2px;display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;justify-content:space-between}
section li a{text-decoration:none;color:var(--ink);display:flex;flex-direction:column;min-width:0;flex:1 1 300px}
section li a:hover .t{color:var(--green)}
.t{font-size:.98rem}
.p{font-family:var(--mono);font-size:.75rem;color:var(--muted);overflow-wrap:anywhere}
.r{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.d{font-family:var(--mono);font-size:.75rem;color:var(--muted)}
.m{font-size:.7rem;padding:2px 7px;border-radius:99px;border:1px solid var(--line);white-space:nowrap}
.m.start{color:var(--green);border-color:#1f7d4c}
.m.vers{color:var(--muted)}
.m.priv{color:#8a7fd0;border-color:#4b4380}
.m.oeff{color:var(--amber);border-color:#6b5220}
.notiz{flex-basis:100%;font-size:.8rem;color:var(--soft)}
.leer{color:var(--muted);display:none}
footer{margin-top:36px;color:var(--muted);font-size:.8rem}
code{font-family:var(--mono)}
</style>
</head>
<body>
<main>
  <h1>Was hängt an pelczer.de</h1>
  <p class="unter">{{ANZAHL}} Seiten · Stand {{STAND}} · nur für dich, nirgends verlinkt, Google sieht sie nicht</p>
  <input id="such" type="search" placeholder="Suchen … (z. B. mandala, funk, datenschutz)" autocomplete="off">
  <div class="kasten" id="neu"><h2>Zuletzt geändert</h2><ul>{{NEU}}</ul></div>
  {{ABSCHNITTE}}
  <p class="leer" id="leer">Nichts gefunden.</p>
  <footer>„bei Google“ = Suchmaschinen dürfen die Seite finden. „nicht bei Google“ = nur wer den Link hat.<br>
  Neu bauen nach einer neuen Seite: <code>python3 uebersicht/bauen.py</code></footer>
</main>
<script>
const such = document.getElementById('such');
such.addEventListener('input', () => {
  const q = such.value.trim().toLowerCase(); let treffer = 0;
  document.querySelectorAll('section').forEach(sec => {
    let n = 0;
    sec.querySelectorAll('li').forEach(li => { const ja = !q || li.dataset.such.includes(q); li.style.display = ja ? '' : 'none'; n += ja; });
    sec.style.display = n ? '' : 'none'; treffer += n;
  });
  document.getElementById('neu').style.display = q ? 'none' : '';
  document.getElementById('leer').style.display = treffer ? 'none' : 'block';
});
</script>
</body>
</html>
'''

if __name__ == '__main__':
    bauen()
