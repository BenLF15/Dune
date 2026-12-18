// Länder (mit originalgetreuen Flaggen), Erstliga-Vereine je Land, Akademien und Saisonplan.
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${body}</svg>`;
const hs = (cols) => cols.map((c, i) => `<rect y="${(i * 20) / cols.length}" width="30" height="${20 / cols.length + 0.05}" fill="${c}"/>`).join('');
const vs = (cols) => cols.map((c, i) => `<rect x="${(i * 30) / cols.length}" width="${30 / cols.length + 0.05}" height="20" fill="${c}"/>`).join('');
const star = (cx, cy, r, fill, rot = -90) => { let p = ''; for (let i = 0; i < 10; i++) { const a = ((rot + i * 36) * Math.PI) / 180, rr = i % 2 ? r * 0.382 : r; p += `${(cx + Math.cos(a) * rr).toFixed(2)},${(cy + Math.sin(a) * rr).toFixed(2)} `; } return `<polygon points="${p}" fill="${fill}"/>`; };

const FLAGS = {
  de: svg(30, 20, hs(['#000000', '#dd0000', '#ffce00'])),
  at: svg(30, 20, hs(['#c8102e', '#ffffff', '#c8102e'])),
  ch: svg(30, 20, '<rect width="30" height="20" fill="#da291c"/><rect x="13.2" y="4" width="3.6" height="12" fill="#fff"/><rect x="9" y="8.2" width="12" height="3.6" fill="#fff"/>'),
  fr: svg(30, 20, vs(['#002654', '#ffffff', '#ce1126'])),
  it: svg(30, 20, vs(['#009246', '#ffffff', '#ce2b37'])),
  es: svg(30, 20, '<rect width="30" height="20" fill="#aa151b"/><rect y="5" width="30" height="10" fill="#f1bf00"/>' +
    '<g transform="translate(9.5 10)"><rect x="-4" y="-2.6" width="1.1" height="5.4" fill="#c8b100"/><rect x="2.9" y="-2.6" width="1.1" height="5.4" fill="#c8b100"/>' +
    '<path d="M-2.3-2.4h4.6v3.2a2.3 2.3 0 0 1-4.6 0z" fill="#ad1519" stroke="#c8b100" stroke-width=".35"/><path d="M0-2.4v5.5M-2.3 0.4h4.6" stroke="#f1bf00" stroke-width=".5"/>' +
    '<path d="M-2-3.1h4l.4-1.2-1 .5L0-4.6l-1.4.8-1-.5z" fill="#c8b100"/></g>'),
  nl: svg(30, 20, hs(['#ae1c28', '#ffffff', '#21468b'])),
  be: svg(30, 20, vs(['#000000', '#fdda24', '#ef3340'])),
  pt: svg(30, 20, '<rect width="30" height="20" fill="#ff0000"/><rect width="12" height="20" fill="#006600"/>' +
    '<circle cx="12" cy="10" r="4.4" fill="none" stroke="#ffcc00" stroke-width="1"/><path d="M7.6 10h8.8M12 5.6v8.8" stroke="#ffcc00" stroke-width=".5"/>' +
    '<path d="M10.1 7.8h3.8v3.4a1.9 1.9 0 0 1-3.8 0z" fill="#ff0000" stroke="#fff" stroke-width=".3"/><path d="M10.9 8.6h2.2v2.4a1.1 1.1 0 0 1-2.2 0z" fill="#fff"/>' +
    '<g fill="#003399"><circle cx="12" cy="9.2" r=".35"/><circle cx="11.4" cy="10" r=".35"/><circle cx="12.6" cy="10" r=".35"/><circle cx="12" cy="10.8" r=".35"/><circle cx="12" cy="10" r=".35"/></g>'),
  en: svg(30, 20, '<rect width="30" height="20" fill="#fff"/><rect x="13" width="4" height="20" fill="#ce1124"/><rect y="8" width="30" height="4" fill="#ce1124"/>'),
  pl: svg(30, 20, hs(['#ffffff', '#dc143c'])),
  hr: svg(30, 20, hs(['#ff0000', '#ffffff', '#171796']) + (() => {
    let g = '<path d="M11.5 6.2h7v5.6a3.5 3.5 0 0 1-7 0z" fill="#fff"/>';
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if ((r + c) % 2 === 0) g += `<rect x="${11.5 + c * 1.4}" y="${6.2 + r * 1.4}" width="1.4" height="${r === 4 ? 0.9 : 1.4}" fill="#ff0000"/>`;
    g += '<path d="M11.5 6.2h7v5.6a3.5 3.5 0 0 1-7 0z" fill="none" stroke="#ff0000" stroke-width=".3"/>';
    for (let i = 0; i < 5; i++) g += `<path d="M${11.5 + i * 1.4} 6l.7-1.5.7 1.5z" fill="${i % 2 ? '#0093dd' : '#171796'}"/>`;
    return g;
  })()),
  tr: svg(30, 20, '<rect width="30" height="20" fill="#e30a17"/><circle cx="11.25" cy="10" r="5" fill="#fff"/><circle cx="12.5" cy="10" r="4" fill="#e30a17"/>' + star(17.2, 10, 2.1, '#fff', 0)),
  br: svg(30, 20, '<rect width="30" height="20" fill="#009c3b"/><path d="M15 2.2L27.6 10 15 17.8 2.4 10z" fill="#ffdf00"/><circle cx="15" cy="10" r="4.6" fill="#002776"/>' +
    '<path d="M10.6 9a9 9 0 0 1 8.9 2.6" fill="none" stroke="#fff" stroke-width=".9"/><g fill="#fff"><circle cx="13" cy="11.8" r=".3"/><circle cx="15.6" cy="12.6" r=".3"/><circle cx="17" cy="13.3" r=".25"/><circle cx="14.2" cy="13.4" r=".25"/><circle cx="16.4" cy="11" r=".25"/><circle cx="12.6" cy="13" r=".22"/></g>'),
  ar: svg(30, 20, hs(['#74acdf', '#ffffff', '#74acdf']) + (() => { let r = ''; for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8; r += `<line x1="${(15 + Math.cos(a) * 1.4).toFixed(2)}" y1="${(10 + Math.sin(a) * 1.4).toFixed(2)}" x2="${(15 + Math.cos(a) * 2.6).toFixed(2)}" y2="${(10 + Math.sin(a) * 2.6).toFixed(2)}" stroke="#f6b40e" stroke-width=".45"/>`; } return r + '<circle cx="15" cy="10" r="1.5" fill="#f6b40e" stroke="#85340a" stroke-width=".15"/>'; })()),
  us: svg(30, 20, (() => {
    let s = ''; for (let i = 0; i < 13; i++) s += `<rect y="${((i * 20) / 13).toFixed(3)}" width="30" height="${(20 / 13 + 0.05).toFixed(3)}" fill="${i % 2 ? '#fff' : '#b22234'}"/>`;
    s += `<rect width="12" height="${((20 / 13) * 7).toFixed(3)}" fill="#3c3b6e"/>`;
    for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) s += `<circle cx="${1 + c * 2 + (r % 2 ? 1 : 0)}" cy="${(0.75 + r * 1.15).toFixed(2)}" r=".33" fill="#fff"/>`;
    return s;
  })()),
  jp: svg(30, 20, '<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>'),
  ng: svg(30, 20, vs(['#008751', '#ffffff', '#008751'])),
};

export const COUNTRIES = [
  { id: 'de', name: 'Deutschland', league: 'Erste Bundesliga', kit: ['#f4f5f7', '#111111', '#f4f5f7', '#111111'] },
  { id: 'at', name: 'Österreich', league: 'Österreichische Liga', kit: ['#e41b2a', '#ffffff', '#e41b2a', '#ffffff'] },
  { id: 'ch', name: 'Schweiz', league: 'Schweizer Superliga', kit: ['#d52b1e', '#ffffff', '#d52b1e', '#ffffff'] },
  { id: 'fr', name: 'Frankreich', league: 'Ligue Une', kit: ['#1e3c8c', '#ffffff', '#e4222b', '#ffffff'] },
  { id: 'it', name: 'Italien', league: 'Serie Prima', kit: ['#2a6bd6', '#ffffff', '#2a6bd6', '#ffffff'] },
  { id: 'es', name: 'Spanien', league: 'Primera Liga', kit: ['#c8102e', '#1d2b5e', '#1d2b5e', '#f1bf00'] },
  { id: 'nl', name: 'Niederlande', league: 'Ere-Liga', kit: ['#f36c21', '#ffffff', '#f36c21', '#ffffff'] },
  { id: 'be', name: 'Belgien', league: 'Pro Liga', kit: ['#c8102e', '#c8102e', '#c8102e', '#fdda24'] },
  { id: 'pt', name: 'Portugal', league: 'Primeira Divisão', kit: ['#c8102e', '#0f6b2f', '#c8102e', '#f5d130'] },
  { id: 'en', name: 'England', league: 'Premier Division', kit: ['#ffffff', '#1d2b5e', '#ffffff', '#1d2b5e'] },
  { id: 'pl', name: 'Polen', league: 'Ekstraliga', kit: ['#ffffff', '#dc143c', '#ffffff', '#dc143c'] },
  { id: 'hr', name: 'Kroatien', league: 'Prva Liga', kit: ['#e8202a', '#ffffff', '#171796', '#ffffff'] },
  { id: 'tr', name: 'Türkei', league: 'Süper Liga', kit: ['#e30a17', '#ffffff', '#e30a17', '#ffffff'] },
  { id: 'br', name: 'Brasilien', league: 'Série Primeira', kit: ['#f7d417', '#1b48b5', '#ffffff', '#0b8a3b'] },
  { id: 'ar', name: 'Argentinien', league: 'Primera División', kit: ['#8cc6ef', '#111111', '#ffffff', '#ffffff'] },
  { id: 'us', name: 'USA', league: 'Major League', kit: ['#ffffff', '#1d2b5e', '#ffffff', '#c8102e'] },
  { id: 'jp', name: 'Japan', league: 'J-Liga', kit: ['#1b3c9c', '#ffffff', '#1b3c9c', '#ffffff'] },
  { id: 'ng', name: 'Nigeria', league: 'Pro League NG', kit: ['#0b8a4e', '#ffffff', '#0b8a4e', '#ffffff'] },
];
export const country = (id) => COUNTRIES.find((c) => c.id === id) || COUNTRIES[0];
export const flagCSS = (c) => `url('data:image/svg+xml,${encodeURIComponent(FLAGS[c.id] || FLAGS.de)}') center/100% 100% no-repeat`;

// Vereine je Land: Name|Stärke 1–4|Hemd|Hose|Stutzen|Akzent
const RAW = {
  de: `FC Bavaria München|4|#d4002a|#d4002a|#d4002a|#ffffff
Borussia Dortmünd|3|#fde100|#111111|#fde100|#111111
SV Leverhausen 04|3|#e32221|#111111|#111111|#ffffff
Rasen Leipzach|3|#ffffff|#ffffff|#ffffff|#dd0741
VfB Stuttburg|2|#ffffff|#ffffff|#ffffff|#e32219
Eintracht Frankenfurt|2|#111111|#111111|#111111|#e1000f
Werder Bremhaven|2|#1d9053|#ffffff|#1d9053|#ffffff
VfL Wolfsberg|2|#65b32e|#ffffff|#65b32e|#ffffff
Borussia Mönchenbach|2|#ffffff|#111111|#ffffff|#1d9053
SV Hammaburg|2|#ffffff|#e2001a|#1c3f94|#1c3f94
1. FC Kölle|2|#ffffff|#ffffff|#ffffff|#ed1c24
TSG Hoffendorf 1899|2|#1961b5|#1961b5|#1961b5|#ffffff
Union Köpenick|1|#d4011d|#ffffff|#d4011d|#ffffff
SC Breisgau|1|#e2001a|#ffffff|#e2001a|#111111
FSV Meenz 05|1|#c3141e|#ffffff|#c3141e|#ffffff
FC St. Paulsburg|1|#5b3a29|#5b3a29|#ffffff|#ffffff
FC Augustana|1|#ffffff|#ffffff|#ffffff|#ba3733
FC Heidenstein 1846|1|#e30613|#003c7e|#e30613|#003c7e`,
  en: `Manchester Citizens|4|#6cabdd|#ffffff|#6cabdd|#1c2c5b
Merseyside Reds|4|#c8102e|#c8102e|#c8102e|#f6eb61
North London Gunners|4|#ef0107|#ffffff|#ffffff|#ffffff
Manchester Devils|3|#da291c|#ffffff|#111111|#fbe122
Stamford Blues|3|#034694|#034694|#ffffff|#ffffff
Tottenham Cockerels|3|#ffffff|#132257|#ffffff|#132257
Tyneside Magpies|3|#111111|#111111|#111111|#ffffff
Aston Villans|3|#670e36|#ffffff|#95bfe5|#95bfe5
Nottingham Woods|2|#dd0000|#ffffff|#dd0000|#ffffff
Merseyside Toffees|2|#003399|#ffffff|#ffffff|#ffffff
East London Irons|2|#7a263a|#ffffff|#ffffff|#1bb1e7
Brighton Seagulls|2|#0057b8|#0057b8|#ffffff|#ffffff
Craven Cottagers|2|#ffffff|#111111|#ffffff|#111111
Selhurst Eagles|2|#1b458f|#1b458f|#1b458f|#c4122e
West London Bees|2|#e30613|#111111|#e30613|#ffffff
Black Country Wolves|2|#fdb913|#231f20|#fdb913|#231f20
Dean Court Cherries|2|#da291c|#111111|#111111|#111111
Yorkshire Whites|2|#ffffff|#ffffff|#ffffff|#1d428a
Wearside Black Cats|1|#eb172b|#111111|#eb172b|#ffffff
Turf Moor Clarets|1|#6c1d45|#ffffff|#6c1d45|#99d6ea`,
  es: `Real Madrileño|4|#ffffff|#ffffff|#ffffff|#c9a227
FC Barcino|4|#a50044|#004d98|#004d98|#edbb00
Atlético Manzanares|3|#cb3524|#1c2c5b|#cb3524|#ffffff
Athletic Bilbaíno|3|#ee2523|#111111|#111111|#ffffff
Real Donostiarra|2|#0067b1|#ffffff|#0067b1|#ffffff
FC Hispalense|2|#ffffff|#ffffff|#ffffff|#d4021d
Real Bética|2|#0bb363|#ffffff|#0bb363|#ffffff
Groguets CF|2|#ffe667|#ffe667|#ffe667|#005187
Valencia Turia|2|#ffffff|#111111|#111111|#f18e00
Girona Gironí|2|#e4002b|#ffffff|#e4002b|#ffffff
Celta Olívica|2|#8ac3ee|#ffffff|#8ac3ee|#e30613
CA Pamplonica|1|#d91a21|#0a2240|#0a2240|#ffffff
Getafense CF|1|#005999|#005999|#005999|#ffffff
Rayo Vallekas|1|#ffffff|#ffffff|#ffffff|#e53027
RCD Balear|1|#e20613|#111111|#111111|#f5d130
RCD Periquito|1|#007fc8|#ffffff|#007fc8|#ffffff
Deportivo Babazorro|1|#0761af|#ffffff|#0761af|#ffffff
Levante Granota|1|#b4053f|#004d98|#004d98|#004d98
Real Ovetense|1|#0047ab|#ffffff|#0047ab|#ffffff
Elche Ilicitano|1|#ffffff|#ffffff|#ffffff|#05642c`,
  it: `Juventina Torino|4|#ffffff|#111111|#111111|#111111
Inter Meneghina|4|#0a4ea3|#111111|#111111|#111111
AC Milanello|4|#c8102e|#ffffff|#111111|#111111
SSC Partenope|3|#12a0d7|#ffffff|#12a0d7|#ffffff
AS Romulea|3|#8e1f2f|#ffffff|#111111|#f0bc42
Orobica Bergamo|3|#1e71b8|#111111|#111111|#111111
SS Laziale|2|#87d8f7|#ffffff|#87d8f7|#ffffff
AC Fiorentia|2|#5b2b82|#ffffff|#5b2b82|#ffffff
Bologna Felsinea|2|#a21c26|#ffffff|#1a2f5a|#1a2f5a
Como Lariana|2|#0a3d91|#ffffff|#0a3d91|#ffffff
Torino Granata|2|#8a1e03|#ffffff|#8a1e03|#ffffff
Genova Grifone|1|#a6192e|#002f6c|#002f6c|#002f6c
Udinese Friulana|1|#ffffff|#111111|#ffffff|#111111
Cagliari Isolana|1|#a6192e|#002f6c|#002f6c|#ffffff
US Salentina|1|#ffd200|#e30613|#ffd200|#e30613
Parma Crociata|1|#ffffff|#111111|#ffffff|#111111
Neroverdi Sassolesi|1|#00a752|#111111|#111111|#111111
Hellas Scaligera|1|#0a2c7a|#ffd200|#0a2c7a|#ffd200
Cremona Grigiorossa|1|#8a8d8f|#ffffff|#8a8d8f|#c8102e
AC Pisana|1|#111111|#111111|#111111|#1d4fa0`,
  fr: `Paris Saint-Gervais|4|#0f1e45|#0f1e45|#0f1e45|#da291c
Olympique Massilia|3|#ffffff|#ffffff|#ffffff|#2faee0
Olympique Lugdunum|3|#ffffff|#ffffff|#ffffff|#1d3b8f
AS Monégasque|3|#e51b22|#ffffff|#e51b22|#ffffff
LOSC Lillois|2|#d71920|#0f1e45|#d71920|#ffffff
Racing Lensois|2|#ffd100|#e0001b|#ffd100|#e0001b
OGC Nissart|2|#d71920|#111111|#111111|#111111
Stade Rennois|2|#e0001b|#111111|#e0001b|#111111
Racing Alsacien|2|#009fe3|#ffffff|#009fe3|#ffffff
FC Nantais|1|#fcd405|#00843d|#fcd405|#00843d
Toulouse Violette|1|#5e2a84|#ffffff|#5e2a84|#ffffff
Stade Finistère|1|#e30613|#ffffff|#e30613|#ffffff
Havre Athletic|1|#86c3ec|#0a2240|#0a2240|#0a2240
AJ Bourgogne|1|#ffffff|#ffffff|#ffffff|#0a3d91
SCO Angevin|1|#111111|#ffffff|#111111|#ffffff
FC Merlus|1|#f47920|#111111|#f47920|#111111
FC Messin|1|#7d0a2c|#ffffff|#7d0a2c|#ffffff
Paris Club 1969|1|#0a2240|#ffffff|#0a2240|#ffffff`,
  nl: `AFC Amstelstad|3|#ffffff|#ffffff|#ffffff|#d2122e
PSV Lichtstad|3|#ed1c24|#111111|#ed1c24|#ffffff
SC Maasstad|3|#ed1c24|#111111|#111111|#ffffff
AZ Alkmaarder|2|#d4001f|#ffffff|#d4001f|#ffffff
FC Tukkers|2|#e60026|#ffffff|#e60026|#ffffff
FC Domstad|2|#e30613|#ffffff|#e30613|#ffffff
SC Friesland|1|#0a3d91|#ffffff|#ffffff|#ffffff
Sparta Spangen|1|#e30613|#111111|#111111|#ffffff
NEC Nijmeegs|1|#e30613|#111111|#111111|#009846
Deventer Eagles|1|#e30613|#ffd200|#e30613|#ffd200
FC Stad en Ommeland|1|#00843d|#ffffff|#00843d|#ffffff
Heracles Almelose|1|#ffffff|#111111|#111111|#111111
Fortuna Limburgia|1|#ffd200|#00843d|#ffd200|#00843d
PEC Blauvingers|1|#0a3d91|#ffffff|#0a3d91|#ffffff
NAC Bredase|1|#ffd200|#111111|#ffd200|#111111
FC Volendammer|1|#f47920|#ffffff|#f47920|#ffffff
SBV Kralingen|1|#e30613|#111111|#111111|#ffffff
Telstar Velsen|1|#ffffff|#ffffff|#ffffff|#e30613`,
  pt: `SL Benfiquense|3|#e2001a|#ffffff|#e2001a|#ffffff
FC Portucale|3|#0a3d91|#ffffff|#0a3d91|#ffffff
Sporting Lisboeta|3|#00804a|#111111|#00804a|#ffffff
SC Bracarense|2|#d71920|#ffffff|#d71920|#ffffff
Vitória Vimaranense|2|#ffffff|#111111|#ffffff|#111111
FC Famalicense|1|#0a3d91|#ffffff|#ffffff|#ffffff
Gil Vicentino|1|#e30613|#0a3d91|#e30613|#0a3d91
Moreira Cónegos|1|#00843d|#ffffff|#00843d|#ffffff
Rio Ave Vilacondense|1|#00843d|#ffffff|#ffffff|#ffffff
Casapiano AC|1|#111111|#111111|#111111|#ffffff
Estoril Canarinho|1|#ffd200|#0a3d91|#ffd200|#0a3d91
FC Arouquense|1|#ffd200|#0a3d91|#ffd200|#0a3d91
Santa Clara Açoriana|1|#e30613|#ffffff|#e30613|#ffffff
Nacional Madeirense|1|#111111|#ffffff|#111111|#ffffff
Estrela Amadorense|1|#e30613|#00843d|#e30613|#00843d
AVS Vila das Aves|1|#e30613|#ffffff|#e30613|#ffffff
FC Alverquense|1|#e30613|#ffffff|#e30613|#ffffff
CD Tondelense|1|#00843d|#ffd200|#00843d|#ffd200`,
  be: `Club Brugensis|3|#0b4fa1|#111111|#0b4fa1|#111111
RSC Paars-Wit|2|#4b2a84|#ffffff|#4b2a84|#ffffff
Union Brabant|2|#ffd700|#1c3f94|#ffd700|#1c3f94
Standard Mosan|2|#d7132d|#ffffff|#d7132d|#ffffff
Racing Limburg|2|#1d57a6|#ffffff|#1d57a6|#ffffff
KAA Buffalo Gent|2|#0a3d91|#ffffff|#0a3d91|#ffffff
Royal Scheldestad|1|#d7132d|#ffffff|#d7132d|#ffffff
KV Malinwa|1|#e30613|#ffd200|#e30613|#ffd200
KVC Kempen|1|#ffd200|#0a3d91|#ffd200|#0a3d91
Cercle Groenzwart|1|#00843d|#111111|#111111|#111111
OH Lovanium|1|#ffffff|#00843d|#ffffff|#00843d
Sporting Zèbres|1|#111111|#ffffff|#111111|#ffffff
Truiense VV|1|#ffd200|#0a3d91|#ffd200|#0a3d91
FCV Denderstreek|1|#e30613|#ffffff|#e30613|#ffffff
Essevee Waregem|1|#e30613|#ffffff|#e30613|#ffffff
RAAL Louvièroise|1|#00843d|#ffffff|#00843d|#ffffff`,
  tr: `Galata Aslanları|3|#a90432|#fdb912|#a90432|#fdb912
Fener Kanaryalar|3|#ffed00|#0a2c7a|#0a2c7a|#0a2c7a
Beşiktaşlı Kartallar|3|#ffffff|#111111|#111111|#111111
Trabzon Fırtına|2|#8e1b3a|#1aa3dc|#8e1b3a|#1aa3dc
İstanbul Başak|2|#f37321|#0a2c5a|#f37321|#0a2c5a
Göz İzmir|1|#ffd200|#e30613|#ffd200|#e30613
Samsun Karadeniz|1|#e30613|#ffffff|#e30613|#ffffff
Kasım Haliç|1|#0a2c5a|#ffffff|#0a2c5a|#ffffff
Konya Kartalları|1|#00843d|#ffffff|#00843d|#ffffff
Antalya Akrep|1|#e30613|#ffffff|#e30613|#ffffff
Alanya Turuncu|1|#f47920|#00843d|#f47920|#00843d
Rize Atmacalar|1|#00843d|#0a3d91|#00843d|#0a3d91
Kayseri Yiğidolar|1|#ffd200|#e30613|#ffd200|#e30613
Gazi Antep FK|1|#e30613|#111111|#e30613|#111111
Eyüp Sultanlar|1|#5e2b8a|#ffd200|#5e2b8a|#ffd200
Kocaeli Körfez|1|#00843d|#111111|#00843d|#111111
Ankara Gençler|1|#e30613|#111111|#e30613|#111111
Karagümrük Fatih|1|#e30613|#111111|#111111|#111111`,
  br: `Flamenguista Rio|3|#c8102e|#ffffff|#111111|#111111
Palmeirense SP|3|#006437|#ffffff|#006437|#ffffff
Corinthiano Paulista|2|#ffffff|#111111|#111111|#111111
Tricolor Paulista|2|#ffffff|#ffffff|#ffffff|#e30613
Santista FC|2|#ffffff|#ffffff|#ffffff|#111111
Gremista Porto Alegre|2|#0d80bf|#111111|#ffffff|#111111
Tricolor Carioca|2|#8a1538|#ffffff|#ffffff|#00613c
Galo Mineiro|2|#111111|#111111|#ffffff|#ffffff
Inter Colorado|2|#e30613|#ffffff|#e30613|#ffffff
Cruzeirense MG|2|#0a3d91|#ffffff|#ffffff|#ffffff
Glorioso Botafoguense|2|#111111|#111111|#111111|#ffffff
Vascaíno Rio|2|#ffffff|#111111|#ffffff|#111111
Esquadrão Bahiano|1|#ffffff|#0a3d91|#ffffff|#e30613
Leão Fortalezense|1|#0a3d91|#e30613|#0a3d91|#e30613
Massa Bruta Bragança|1|#ffffff|#ffffff|#ffffff|#e30613
Vozão Cearense|1|#111111|#ffffff|#111111|#ffffff
Juventude Caxiense|1|#00843d|#ffffff|#00843d|#ffffff
Leão Baiano|1|#e30613|#111111|#e30613|#111111
Mirassolense FC|1|#ffd200|#00843d|#ffd200|#00843d
Sport Recifense|1|#e30613|#111111|#111111|#ffd200`,
  ar: `Boca Xeneize|3|#103f79|#103f79|#103f79|#f3b229
River Millonario|3|#ffffff|#111111|#ffffff|#e30613
Racing Académico|2|#6cb4e4|#111111|#ffffff|#ffffff
Independiente Rojo|2|#e30613|#111111|#e30613|#ffffff
San Lorenzo Ciclón|2|#1d3b8f|#ffffff|#1d3b8f|#d7132d
Vélez Fortín|2|#ffffff|#ffffff|#ffffff|#0a3d91
Talleres Cordobés|2|#0a2c5a|#0a2c5a|#0a2c5a|#ffffff
Canalla Rosario|2|#0a3d91|#ffd200|#0a3d91|#ffd200
Leprosos Rosario|2|#e30613|#111111|#111111|#111111
Estudiantes Pincharrata|1|#e30613|#111111|#e30613|#ffffff
Granate Lanús|1|#7d0a2c|#ffffff|#7d0a2c|#ffffff
Globo Huracanense|1|#ffffff|#ffffff|#ffffff|#e30613
Bichos Colorados|1|#e30613|#ffffff|#e30613|#ffffff
Pirata Belgrano|1|#6cb4e4|#111111|#6cb4e4|#111111
Aldosivi Tiburón|1|#ffd200|#00843d|#ffd200|#00843d
Decano Tucumano|1|#6cb4e4|#ffffff|#6cb4e4|#ffffff
Banfield Taladro|1|#00843d|#ffffff|#00843d|#ffffff
Barracas Guapo|1|#e30613|#ffffff|#e30613|#ffffff
Central Ferroviario|1|#111111|#ffffff|#111111|#ffffff
Defensa Halcón|1|#ffd200|#00843d|#00843d|#00843d
Gimnasia Lobo|1|#ffffff|#0a2c5a|#0a2c5a|#0a2c5a
Godoy Tomba|1|#0a3d91|#ffffff|#0a3d91|#ffffff
Independiente Lepra Mendoza|1|#0a3d91|#111111|#0a3d91|#111111
Instituto Gloria|1|#e30613|#ffffff|#e30613|#ffffff
Platense Calamar|1|#ffffff|#5b3a29|#5b3a29|#5b3a29
Riestra Malevo|1|#111111|#ffffff|#111111|#ffffff
San Martín Verdinegro|1|#00843d|#111111|#111111|#111111
Sarmiento Junín|1|#00843d|#ffffff|#00843d|#ffffff
Tigre Matador|1|#0a3d91|#e30613|#0a3d91|#e30613
Unión Tatengue|1|#e30613|#ffffff|#e30613|#ffffff`,
  at: `FC Salzach|2|#ffffff|#ffffff|#ffffff|#d0103a
SK Rapide Wien|2|#00843d|#ffffff|#00843d|#ffffff
SK Sturm Grätz|2|#111111|#ffffff|#111111|#ffffff
FK Austria Vindobona|2|#5e2b8a|#ffffff|#5e2b8a|#ffffff
Linzer AK|1|#111111|#111111|#ffffff|#ffffff
Lavanttal AC|1|#111111|#ffffff|#111111|#f07a1a
Hartberg Oststeiermark|1|#0a3d91|#ffffff|#0a3d91|#ffffff
Blauweiß Donau|1|#0a3d91|#ffffff|#ffffff|#ffffff
WSG Inntal|1|#00843d|#ffffff|#00843d|#ffffff
Grazer Athletik|1|#e30613|#ffffff|#e30613|#ffffff
SV Innviertel|1|#00843d|#111111|#00843d|#111111
SCR Rheindorf|1|#ffd200|#111111|#ffd200|#111111`,
  ch: `BSC Young Bears Bern|2|#ffd200|#111111|#ffd200|#111111
FC Basilea|2|#c8102e|#1d3b8f|#1d3b8f|#ffffff
FC Servetta|2|#8a1538|#ffffff|#8a1538|#ffffff
FC Zürisee|1|#ffffff|#ffffff|#ffffff|#1d4fa0
FC Luganese|1|#111111|#111111|#ffffff|#ffffff
FC St. Gallus|1|#00843d|#ffffff|#00843d|#ffffff
FC Leuchtenstadt|1|#0a3d91|#ffffff|#0a3d91|#ffffff
Lausanne Léman|1|#0a3d91|#ffffff|#ffffff|#ffffff
Grashüpfer Zürich|1|#0a3d91|#ffffff|#0a3d91|#ffffff
FC Sittensis|1|#ffffff|#ffffff|#ffffff|#e30613
FC Eulachstadt|1|#e30613|#ffffff|#e30613|#ffffff
FC Thunersee|1|#e30613|#ffffff|#e30613|#ffffff`,
  pl: `Legion Warszawa|2|#ffffff|#111111|#111111|#0b8a3b
Kolejorz Poznań|2|#0a4ea3|#ffffff|#0a4ea3|#ffffff
Rakowia Częstochowa|2|#c8102e|#1d4fa0|#c8102e|#ffffff
Jagiellonka Białystok|1|#ffd200|#e30613|#ffd200|#e30613
Pogoń Pomorska|1|#7d0a2c|#0a2c5a|#7d0a2c|#0a2c5a
Górnik Śląski|1|#ffffff|#0a3d91|#e30613|#0a3d91
Pasy Kraków|1|#e30613|#ffffff|#e30613|#ffffff
Biało-Zieloni Gdańsk|1|#00843d|#ffffff|#00843d|#ffffff
Widzew Łódzki|1|#e30613|#ffffff|#e30613|#ffffff
Miedziowi Lubin|1|#f47920|#00843d|#f47920|#00843d
Piastunki Gliwice|1|#0a3d91|#e30613|#0a3d91|#e30613
GieKSa Katowice|1|#ffd200|#00843d|#ffd200|#e30613
Korona Kielecka|1|#ffd200|#e30613|#ffd200|#e30613
Radomiak Radomski|1|#00843d|#ffffff|#00843d|#ffffff
Motor Lubelski|1|#ffd200|#0a3d91|#ffd200|#0a3d91
Arka Gdyńska|1|#ffd200|#0a3d91|#ffd200|#0a3d91
Termalica Niecieczka|1|#f47920|#111111|#f47920|#111111
Wisła Płocczanka|1|#0a3d91|#ffffff|#0a3d91|#ffffff`,
  hr: `Dinamo Zagrebački|2|#0a3d91|#0a3d91|#0a3d91|#ffffff
Hajduk Spalato|2|#ffffff|#1d3b8f|#1d3b8f|#e30613
HNK Fiumana|1|#ffffff|#ffffff|#ffffff|#1d4fa0
NK Osječki|1|#1d4fa0|#ffffff|#1d4fa0|#ffffff
Lokomotiva Zagrebačka|1|#0a3d91|#ffffff|#0a3d91|#ffffff
NK Varaždinac|1|#0a3d91|#ffffff|#ffffff|#ffffff
NK Istarski|1|#ffd200|#00843d|#ffd200|#00843d
NK Podravac|1|#0a3d91|#ffffff|#0a3d91|#ffffff
HNK Turopolje|1|#ffffff|#0a3d91|#ffffff|#0a3d91
HNK Vukovarski 1991|1|#0a3d91|#ffffff|#0a3d91|#ffffff`,
  us: `Los Angeles Galaxia|2|#ffffff|#ffffff|#ffffff|#00245d
LA Black & Gold|2|#111111|#111111|#111111|#c39e6d
Miami Flamingos|2|#f7b5cd|#111111|#f7b5cd|#111111
Seattle Sound|2|#5d9741|#236192|#5d9741|#236192
Columbus Gang|2|#fedd00|#111111|#fedd00|#111111
Atlanta Union|1|#80000a|#111111|#80000a|#a29061
New York Skyline|1|#6cace4|#ffffff|#6cace4|#f15524
Philly Unity|1|#0a2240|#0a2240|#0a2240|#b19b69
Orlando Lions|1|#633492|#ffffff|#633492|#ffffff
Cincy Queen City|1|#f05323|#263b80|#f05323|#263b80
Music City SC|1|#ece83a|#1f1646|#ece83a|#1f1646
Jersey Red Stags|1|#ffffff|#ffffff|#ffffff|#ed1e36
Portland Lumber|1|#00482b|#ffffff|#00482b|#d69a00
Austin Verde|1|#00b140|#111111|#00b140|#111111
Charlotte Crown|1|#1a85c8|#111111|#1a85c8|#111111
Chicago Flame|1|#ff0000|#ffffff|#ff0000|#141946
Colorado Rapidos|1|#960a2c|#ffffff|#960a2c|#9cc2ea
DC Unity|1|#111111|#111111|#111111|#ef3e42
Dallas Hoops|1|#e81f3e|#ffffff|#e81f3e|#1f3a8c
Houston Dynamite|1|#ff6b00|#ffffff|#ff6b00|#101820
Minnesota Loons|1|#8cd2f4|#231f20|#8cd2f4|#231f20
Montréal Bleu|1|#000000|#000000|#000000|#0033a1
New England Revolt|1|#022166|#ffffff|#022166|#ce0e2d
Salt Lake Royals|1|#b30838|#013a81|#b30838|#013a81
San Diego Waves|1|#000000|#000000|#000000|#f5b6cd
San José Quakes|1|#0067b1|#111111|#0067b1|#111111
Kansas City Sporting|1|#91b0d5|#002f65|#91b0d5|#002f65
St. Louis Town|1|#dd004a|#0a1e4b|#dd004a|#0a1e4b
Toronto Reds|1|#b81137|#b81137|#b81137|#ffffff
Vancouver Whitecap|1|#ffffff|#ffffff|#ffffff|#00245e`,
  jp: `Kashima Deer|2|#b0002b|#ffffff|#b0002b|#ffffff
Saitama Reds|2|#e60012|#ffffff|#111111|#111111
Yokohama Mariners|2|#0a3f94|#ffffff|#e60012|#ffffff
Kawasaki Frontier|2|#4ca7e6|#111111|#4ca7e6|#111111
Hiroshima Sanfrecci|2|#50318f|#ffffff|#50318f|#ffffff
Kobe Vessels|1|#a1002a|#a1002a|#a1002a|#ffffff
Osaka Gambare|1|#0a3f94|#111111|#0a3f94|#111111
Nagoya Grampos|1|#e60012|#e60012|#e60012|#f5b400
Tokyo Blue-Red|1|#0a3d91|#0a3d91|#0a3d91|#e30613
Cerezo Sakura Osaka|1|#e5007e|#0a2240|#e5007e|#0a2240
Kashiwa Sun|1|#ffd200|#111111|#ffd200|#111111
Machida Zelva|1|#0a2240|#0a2240|#0a2240|#c9a227
Niigata Albireo|1|#f47920|#0a3d91|#f47920|#0a3d91
Fukuoka Avispas|1|#0a2c5a|#0a2c5a|#0a2c5a|#c0c0c0
Kyoto Sanga Purple|1|#5e2b8a|#ffffff|#5e2b8a|#ffffff
Shonan Bellmarine|1|#7ac143|#0a3d91|#7ac143|#0a3d91
Tokyo Verdi|1|#00843d|#ffffff|#00843d|#ffffff
Okayama Fagiano|1|#a1002a|#a1002a|#a1002a|#0a2240
Shimizu S-Pulsar|1|#f47920|#ffffff|#f47920|#0a3d91
Yokohama FC Blau|1|#6cb4e4|#ffffff|#6cb4e4|#ffffff`,
  ng: `Aba Elephants|1|#6cb4e4|#ffffff|#6cb4e4|#ffffff
Rivers Union|1|#1d3b8f|#ffffff|#1d3b8f|#ffffff
Remo Starlets|1|#0a4ea3|#ffffff|#ffffff|#0a4ea3
Kano Columns|1|#1d4fa0|#ffd200|#1d4fa0|#ffd200
Enugu Antelopes|1|#e30613|#ffffff|#e30613|#ffffff
Ibadan Shooting Sky|1|#0a3d91|#ffffff|#0a3d91|#ffffff
Plateau Unity|1|#ffffff|#0a3d91|#ffffff|#0a3d91
Kwara Harmony|1|#e30613|#0a3d91|#e30613|#0a3d91
Abia Warriors FC|1|#ffd200|#00843d|#ffd200|#00843d
Bayelsa United FC|1|#0a3d91|#ffffff|#0a3d91|#ffffff
Bendel Insurers|1|#00843d|#ffffff|#00843d|#ffffff
El-Kanemi Warriors FC|1|#0a3d91|#ffffff|#0a3d91|#ffffff
Ikorodu City FC|1|#f47920|#111111|#f47920|#111111
Katsina United FC|1|#0a3d91|#ffd200|#0a3d91|#ffd200
Kun Khalifat FC|1|#00843d|#ffffff|#00843d|#ffffff
Nasarawa Solid Miners|1|#ffd200|#0a3d91|#ffd200|#0a3d91
Niger Tornadoes FC|1|#e30613|#ffffff|#e30613|#ffffff
Wikki Tourists FC|1|#00843d|#ffffff|#00843d|#ffffff
Barau Kano FC|1|#0a3d91|#ffffff|#0a3d91|#ffffff
Warri Wolves FC|1|#00843d|#ffd200|#00843d|#ffd200`,
};
export const CLUBS = Object.entries(RAW).flatMap(([n, txt]) => txt.split('\n').map((l) => { const [name, t, ...c] = l.split('|'); return { name, n, t: +t, c }; }));
export const hasClub = (name) => CLUBS.some((c) => c.name === name);
export const club = (name) => CLUBS.find((c) => c.name === name) || CLUBS[0];
export const leagueOf = (c) => country(c.n).league;
export const TIERS = ['', 'Außenseiter', 'Mittelfeld', 'Spitzenteam', 'Topklub'];

// Akademien: Nachwuchsabteilungen der drei kleinsten Erstligisten des Landes
const PERKS = [
  { perk: 'shot', perkName: 'Schuss', text: 'Härtere, genauere Schüsse' },
  { perk: 'pass', perkName: 'Passspiel', text: 'Schnellere Pässe, seltener abgefangen' },
  { perk: 'head', perkName: 'Kopfball', text: 'Höher springen, präziser köpfen' },
];
// Drei Akademien gemischt: ein großer, ein mittlerer und ein kleiner Verein des Landes, Stärken zufällig verteilt
export function academies(cid, rnd = Math.random) {
  const all = CLUBS.filter((c) => c.n === cid).sort((a, b) => b.t - a.t), n = all.length, pick = (from, to) => all[from + Math.floor(rnd() * Math.max(1, to - from))];
  const big = pick(0, Math.max(1, Math.ceil(n * 0.25))), mid = pick(Math.ceil(n * 0.3), Math.ceil(n * 0.65)), small = pick(Math.ceil(n * 0.65), n);
  const list = [...new Set([big, mid, small])]; while (list.length < 3) { const c = all[Math.floor(rnd() * n)]; if (!list.includes(c)) list.push(c); }
  const perks = PERKS.slice().sort(() => rnd() - 0.5);
  // danach jeder weitere Erstligist des Landes, damit jeder Verein wählbar ist
  const rest = all.filter((c) => !list.includes(c)).sort((a, b) => b.t - a.t || a.name.localeCompare(b.name));
  return [...list.map((c, i) => ({ id: c.name, club: c.name, name: 'Akademie ' + c.name, tip: true, ...perks[i] })),
    ...rest.map((c) => ({ id: c.name, club: c.name, name: 'Akademie ' + c.name, ...PERKS[Math.floor(rnd() * 3)] }))];
}
export const academy = (pro) => ({ id: pro.academy, club: pro.academy, name: 'Akademie ' + pro.academy, ...(PERKS.find((p) => p.perk === pro.perk) || PERKS[0]) });

export const SEASON_LEN = 15;
export const seasonOf = (n) => Math.floor((n - 1) / SEASON_LEN) + 1;
export const idxOf = (n) => ((n - 1) % SEASON_LEN) + 1;
// Art eines Levels: normal, liga (Spieltag), land (Länderspiel), finale
export function typeOf(n) {
  const i = idxOf(n), s = seasonOf(n);
  if (i === SEASON_LEN) return 'finale';
  if (i === 8 && s >= 2) return 'land';
  if (i === 5 || i === 11) return 'liga';
  return 'normal';
}

// Drei Angebote: möglichst eins aus dem eigenen Land, der Rest aus dem Ausland, gleich stark oder besser
export function offers(cur, tierUp, rnd = Math.random) {
  const me = club(cur), t = Math.min(4, me.t + (tierUp ? 1 : 0));
  const ok = (c) => c.name !== cur && c.t >= me.t && c.t <= t;
  const home = CLUBS.filter((c) => ok(c) && c.n === me.n), away = CLUBS.filter((c) => ok(c) && c.n !== me.n);
  const pick = (arr) => arr.splice((rnd() * arr.length) | 0, 1)[0];
  const out = [];
  if (home.length) out.push(pick(home));
  while (out.length < 3 && away.length) out.push(pick(away));
  while (out.length < 3 && home.length) out.push(pick(home));
  return out;
}

/* ---------- Wappen: eigene Entwürfe im Stil des jeweiligen Vereins (Form, Farben, Muster, Sterne) ---------- */
// Form: r rund, s Schild, o oval, d Raute, b Kreis mit Ring, w Wappenschild breit · Muster: p uni, v Längsstreifen, h Hälften, x Schärpe, q quer, c Kreuz, k Ring
const STYLE = {
  'FC Bavaria München': 'b:v:4', 'Borussia Dortmünd': 'r:p:0', 'SV Leverhausen 04': 'b:h:0', 'Rasen Leipzach': 'b:p:0', 'VfB Stuttburg': 's:q:0', 'Eintracht Frankenfurt': 'r:p:0', 'Werder Bremhaven': 'd:p:0',
  'Borussia Mönchenbach': 'd:p:5', 'Schalker Knappen 04': 'r:k:0', 'SV Hammaburg': 'd:h:0', '1. FC Kölle': 's:p:0', 'Union Köpenick': 's:x:0', 'FC St. Paulsburg': 's:p:0',
  'Manchester Citizens': 'r:k:0', 'Merseyside Reds': 's:p:0', 'North London Gunners': 's:p:0', 'Manchester Devils': 's:h:0', 'Stamford Blues': 'r:p:0', 'Tottenham Cockerels': 's:p:0', 'Tyneside Magpies': 'r:v:0', 'Aston Villans': 's:v:0',
  'Real Madrileño': 'r:x:0', 'FC Barcino': 'w:v:0', 'Atlético Manzanares': 's:v:0', 'Athletic Bilbaíno': 's:v:0', 'Valencia Turia': 's:p:0', 'FC Hispalense': 's:h:0', 'Real Bética': 'r:v:0',
  'Juventina Torino': 'o:v:3', 'Inter Meneghina': 'r:k:2', 'AC Milanello': 'o:v:1', 'SSC Partenope': 'r:p:0', 'AS Romulea': 's:h:0', 'SS Laziale': 's:p:0', 'AC Fiorentia': 'd:p:0', 'Parma Crociata': 's:c:0',
  'Paris Saint-Gervais': 'r:v:0', 'Olympique Massilia': 's:p:1', 'Olympique Lugdunum': 'w:x:0', 'AS Monégasque': 'r:x:0', 'Racing Lensois': 's:h:0',
  'AFC Amstelstad': 'r:p:4', 'PSV Lichtstad': 's:v:0', 'SC Maasstad': 'r:h:0', 'SL Benfiquense': 'r:k:0', 'FC Portucale': 's:h:0', 'Sporting Lisboeta': 'r:q:0',
  'Galata Aslanları': 'r:h:4', 'Fener Kanaryalar': 'r:v:5', 'Beşiktaşlı Kartallar': 'r:v:3', 'Club Brugensis': 's:v:0', 'RSC Paars-Wit': 'r:p:0',
  'Flamenguista Rio': 'r:q:1', 'Palmeirense SP': 'r:p:4', 'Corinthiano Paulista': 'r:k:2', 'Tricolor Paulista': 's:q:5', 'Santista FC': 's:v:3', 'Boca Xeneize': 'o:q:4', 'River Millonario': 's:x:4',
  'Legion Warszawa': 's:h:0', 'Dinamo Zagrebački': 'r:k:0', 'Hajduk Spalato': 's:c:0', 'BSC Young Bears Bern': 'r:p:0', 'FC Basilea': 'w:h:0', 'FC Salzach': 'r:p:0', 'SK Rapide Wien': 'r:k:0',
};
const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const lum = (c) => { const n = parseInt(c.slice(1), 16); return (0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; };
const SKIP = /^(FC|SC|SV|AC|AS|SS|SSC|US|CA|CF|RCD|RSC|KAA|KV|KVC|OH|OGC|LOSC|AFC|AZ|PSV|NEC|PEC|SL|AJ|SCO|SK|FK|FSV|TSG|VfB|VfL|BSC|HNK|NK|LA|\d+\.?)$/;
export function crestSVG(c) {
  const h = hash(c.name), st = (STYLE[c.name] || `${'rsodbw'[h % 6]}:${'pvhxqp'[(h >> 3) % 6]}:${c.t >= 3 && h % 3 === 0 ? (h >> 5) % 4 + 1 : 0}`).split(':');
  const [shape, pat, starsS] = st, stars = +starsS;
  let a = c.c[0], b = c.c[3]; if (Math.abs(lum(a) - lum(b)) < 0.25) b = lum(a) > 0.5 ? '#111111' : '#ffffff';
  const gold = c.t >= 4 ? '#e5b53a' : '#ffffff';
  const P = { r: 'M50 8a42 42 0 1 1 0 84a42 42 0 1 1 0-84z', b: 'M50 8a42 42 0 1 1 0 84a42 42 0 1 1 0-84z', o: 'M50 6c24 0 38 20 38 44s-14 44-38 44-38-20-38-44 14-44 38-44z',
    s: 'M14 12h72v38c0 24-18 38-36 44-18-6-36-20-36-44z', w: 'M10 14h80v30c0 28-22 42-40 48-18-6-40-20-40-48z', d: 'M50 6l42 44-42 44-42-44z' }[shape] || '';
  const words = c.name.replace(/[&.]/g, ' ').split(/\s+/).filter((w) => w && !SKIP.test(w) && !/^\d+$/.test(w));
  const mono = (words.length > 1 ? words.slice(0, 3).map((w) => w[0]).join('') : (words[0] || c.name).slice(0, 3)).toUpperCase();
  let fill = `<rect width="100" height="100" fill="${a}"/>`;
  if (pat === 'v') for (let i = 0; i < 7; i++) if (i % 2) fill += `<rect x="${i * 100 / 7}" width="${100 / 7}" height="100" fill="${b}"/>`;
  if (pat === 'h') fill += `<rect x="50" width="50" height="100" fill="${b}"/>`;
  if (pat === 'x') fill += `<path d="M-10 20L20-10 110 80 80 110z" fill="${b}"/>`;
  if (pat === 'q') fill += `<rect y="40" width="100" height="20" fill="${b}"/>`;
  if (pat === 'c') fill += `<rect x="42" width="16" height="100" fill="${b}"/><rect y="38" width="100" height="16" fill="${b}"/>`;
  const ring = shape === 'b' || pat === 'k';
  const disc = ring ? `<circle cx="50" cy="50" r="27" fill="${b}"/><circle cx="50" cy="50" r="23" fill="${a}"/>` : '';
  const dark = lum(a) < lum(b) ? a : b, light = dark === a ? b : a, fs = mono.length > 2 ? 22 : 28, ty = shape === 's' || shape === 'w' ? 56 : 59;
  let band = '', txtCol;
  if (ring) txtCol = b;
  else if (pat === 'p') txtCol = lum(a) > 0.55 ? (lum(b) < 0.5 ? b : '#111111') : (lum(b) > 0.5 ? b : '#ffffff');
  else if (pat === 'q') txtCol = lum(b) > 0.55 ? '#111111' : '#ffffff';
  else { band = `<rect x="12" y="${ty - fs * 0.85}" width="76" height="${fs * 1.15}" rx="4" fill="${lum(dark) < 0.55 ? dark : '#111111'}" stroke="${light}" stroke-width="1.5"/>`; txtCol = '#ffffff'; }
  const label = `${band}<text x="50" y="${ty}" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="${fs}" fill="${txtCol}">${mono.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
  let starG = ''; for (let i = 0; i < stars; i++) { const x = 50 + (i - (stars - 1) / 2) * 11; starG += star(x, 4.5, 4.2, '#f5c518'); }
  const year = (c.name.match(/\d{2,4}/) || [''])[0];
  const yr = year ? `<text x="50" y="${shape === 'd' ? 80 : 84}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="9" fill="${txtCol}">${year}</text>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${stars ? -6 : 0} 100 ${stars ? 106 : 100}"><defs><clipPath id="k"><path d="${P}"/></clipPath></defs>` +
    `<path d="${P}" fill="${gold}" transform="translate(50 50) scale(1.1) translate(-50 -50)"/><g clip-path="url(#k)">${fill}${disc}</g>` +
    `<path d="${P}" fill="none" stroke="${b}" stroke-width="3"/>${label}${yr}${starG}</svg>`;
}
export const crestCSS = (c) => `url('data:image/svg+xml,${encodeURIComponent(crestSVG(c))}') center/contain no-repeat`;
