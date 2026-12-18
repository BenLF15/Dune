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

// Vereine: Land, Stärke (1–4), Trikot [Hemd, Hose, Stutzen, Akzent]
const K = (s, h, st, t) => [s, h, st, t];
const RAW = {
  de: [['FC Bavaria München', 4, K('#d4002a', '#d4002a', '#d4002a', '#ffffff')], ['Borussia Dortmünd', 3, K('#fde100', '#111111', '#fde100', '#111111')], ['SV Leverhausen 04', 3, K('#e32221', '#111111', '#111111', '#ffffff')],
    ['Rasen Leipzach', 3, K('#ffffff', '#ffffff', '#ffffff', '#dd0741')], ['VfB Stuttburg', 2, K('#ffffff', '#ffffff', '#ffffff', '#e32219')], ['Eintracht Frankenfurt', 2, K('#111111', '#111111', '#111111', '#e1000f')],
    ['Werder Bremhaven', 2, K('#1d9053', '#ffffff', '#1d9053', '#ffffff')], ['VfL Wolfsberg', 2, K('#65b32e', '#ffffff', '#65b32e', '#ffffff')], ['Borussia Mönchenbach', 2, K('#ffffff', '#111111', '#ffffff', '#1d9053')],
    ['Union Köpenick', 1, K('#d4011d', '#ffffff', '#d4011d', '#ffffff')], ['SC Breisgau', 1, K('#e2001a', '#ffffff', '#e2001a', '#111111')], ['FSV Meenz 05', 1, K('#c3141e', '#ffffff', '#c3141e', '#ffffff')], ['FC St. Paulsburg', 1, K('#5b3a29', '#5b3a29', '#ffffff', '#ffffff')]],
  at: [['FC Salzach', 2, K('#ffffff', '#ffffff', '#ffffff', '#d0103a')], ['SK Rapide Wien', 2, K('#00843d', '#ffffff', '#00843d', '#ffffff')], ['SK Sturm Grätz', 2, K('#111111', '#ffffff', '#111111', '#ffffff')],
    ['FK Austria Vindobona', 1, K('#5e2b8a', '#ffffff', '#5e2b8a', '#ffffff')], ['Linzer AK', 1, K('#111111', '#111111', '#ffffff', '#ffffff')], ['Lavanttal AC', 1, K('#111111', '#ffffff', '#111111', '#f07a1a')]],
  ch: [['BSC Young Bears Bern', 2, K('#ffd200', '#111111', '#ffd200', '#111111')], ['FC Basilea', 2, K('#c8102e', '#1d3b8f', '#1d3b8f', '#ffffff')], ['FC Zürisee', 1, K('#ffffff', '#ffffff', '#ffffff', '#1d4fa0')],
    ['FC Servetta', 1, K('#8a1538', '#ffffff', '#8a1538', '#ffffff')], ['FC Luganese', 1, K('#111111', '#111111', '#ffffff', '#ffffff')]],
  fr: [['Paris Saint-Gervais', 4, K('#0f1e45', '#0f1e45', '#0f1e45', '#da291c')], ['Olympique Massilia', 3, K('#ffffff', '#ffffff', '#ffffff', '#2faee0')], ['Olympique Lugdunum', 3, K('#ffffff', '#ffffff', '#ffffff', '#1d3b8f')],
    ['AS Monégasque', 3, K('#e51b22', '#ffffff', '#e51b22', '#ffffff')], ['LOSC Lillois', 2, K('#d71920', '#0f1e45', '#d71920', '#ffffff')], ['Racing Lensois', 2, K('#ffd100', '#e0001b', '#ffd100', '#e0001b')],
    ['OGC Nissart', 2, K('#d71920', '#111111', '#111111', '#111111')], ['Stade Rennois', 1, K('#e0001b', '#111111', '#e0001b', '#111111')]],
  it: [['Juventina Torino', 4, K('#ffffff', '#111111', '#111111', '#111111')], ['Inter Meneghina', 4, K('#0a4ea3', '#111111', '#111111', '#111111')], ['AC Milanello', 4, K('#c8102e', '#ffffff', '#111111', '#111111')],
    ['SSC Partenope', 3, K('#12a0d7', '#ffffff', '#12a0d7', '#ffffff')], ['AS Romulea', 3, K('#8e1f2f', '#ffffff', '#111111', '#f0bc42')], ['Orobica Bergamo', 3, K('#1e71b8', '#111111', '#111111', '#111111')],
    ['SS Laziale', 2, K('#87d8f7', '#ffffff', '#87d8f7', '#ffffff')], ['AC Fiorentia', 2, K('#5b2b82', '#ffffff', '#5b2b82', '#ffffff')], ['Bologna Felsinea', 1, K('#a21c26', '#ffffff', '#1a2f5a', '#1a2f5a')]],
  es: [['Real Madrileño', 4, K('#ffffff', '#ffffff', '#ffffff', '#c9a227')], ['FC Barcino', 4, K('#a50044', '#004d98', '#004d98', '#edbb00')], ['Atlético Manzanares', 3, K('#cb3524', '#1c2c5b', '#cb3524', '#ffffff')],
    ['Athletic Bilbaíno', 3, K('#ee2523', '#111111', '#111111', '#ffffff')], ['Real Donostiarra', 2, K('#0067b1', '#ffffff', '#0067b1', '#ffffff')], ['FC Hispalense', 2, K('#ffffff', '#ffffff', '#ffffff', '#d4021d')],
    ['Real Bética', 2, K('#0bb363', '#ffffff', '#0bb363', '#ffffff')], ['Groguets CF', 2, K('#ffe667', '#ffe667', '#ffe667', '#005187')], ['Valencia Turia', 1, K('#ffffff', '#111111', '#111111', '#f18e00')]],
  nl: [['AFC Amstelstad', 3, K('#ffffff', '#ffffff', '#ffffff', '#d2122e')], ['PSV Lichtstad', 3, K('#ed1c24', '#111111', '#ed1c24', '#ffffff')], ['SC Maasstad', 3, K('#ed1c24', '#111111', '#111111', '#ffffff')],
    ['AZ Alkmaarder', 2, K('#d4001f', '#ffffff', '#d4001f', '#ffffff')], ['FC Tukkers', 2, K('#e60026', '#ffffff', '#e60026', '#ffffff')], ['FC Domstad', 1, K('#e30613', '#ffffff', '#e30613', '#ffffff')]],
  be: [['Club Brugensis', 3, K('#0b4fa1', '#111111', '#0b4fa1', '#111111')], ['RSC Paars-Wit', 2, K('#4b2a84', '#ffffff', '#4b2a84', '#ffffff')], ['Union Brabant', 2, K('#ffd700', '#1c3f94', '#ffd700', '#1c3f94')],
    ['Standard Mosan', 2, K('#d7132d', '#ffffff', '#d7132d', '#ffffff')], ['Racing Limburg', 1, K('#1d57a6', '#ffffff', '#1d57a6', '#ffffff')], ['Royal Scheldestad', 1, K('#d7132d', '#ffffff', '#d7132d', '#ffffff')]],
  pt: [['SL Benfiquense', 3, K('#e2001a', '#ffffff', '#e2001a', '#ffffff')], ['FC Portucale', 3, K('#0a3d91', '#ffffff', '#0a3d91', '#ffffff')], ['Sporting Lisboeta', 3, K('#00804a', '#111111', '#00804a', '#ffffff')],
    ['SC Bracarense', 2, K('#d71920', '#ffffff', '#d71920', '#ffffff')], ['Vitória Vimaranense', 1, K('#ffffff', '#111111', '#ffffff', '#111111')]],
  en: [['Manchester Citizens', 4, K('#6cabdd', '#ffffff', '#6cabdd', '#1c2c5b')], ['Merseyside Reds', 4, K('#c8102e', '#c8102e', '#c8102e', '#f6eb61')], ['North London Gunners', 4, K('#ef0107', '#ffffff', '#ffffff', '#ffffff')],
    ['Manchester Devils', 3, K('#da291c', '#ffffff', '#111111', '#fbe122')], ['Stamford Blues', 3, K('#034694', '#034694', '#ffffff', '#ffffff')], ['Tottenham Cockerels', 3, K('#ffffff', '#132257', '#ffffff', '#132257')],
    ['Tyneside Magpies', 3, K('#111111', '#111111', '#111111', '#ffffff')], ['Aston Villans', 3, K('#670e36', '#ffffff', '#95bfe5', '#95bfe5')], ['Merseyside Toffees', 2, K('#003399', '#ffffff', '#ffffff', '#ffffff')],
    ['East London Irons', 2, K('#7a263a', '#ffffff', '#ffffff', '#1bb1e7')], ['Brighton Seagulls', 2, K('#0057b8', '#0057b8', '#ffffff', '#ffffff')]],
  pl: [['Legion Warszawa', 2, K('#ffffff', '#111111', '#111111', '#0b8a3b')], ['Kolejorz Poznań', 2, K('#0a4ea3', '#ffffff', '#0a4ea3', '#ffffff')], ['Rakowia Częstochowa', 1, K('#c8102e', '#1d4fa0', '#c8102e', '#ffffff')],
    ['Biała Gwiazda Kraków', 1, K('#ffffff', '#c8102e', '#ffffff', '#c8102e')], ['Jagiellonka Białystok', 1, K('#ffd200', '#e30613', '#ffd200', '#e30613')]],
  hr: [['Dinamo Zagrebački', 2, K('#0a3d91', '#0a3d91', '#0a3d91', '#ffffff')], ['Hajduk Spalato', 2, K('#ffffff', '#1d3b8f', '#1d3b8f', '#e30613')], ['HNK Fiumana', 1, K('#ffffff', '#ffffff', '#ffffff', '#1d4fa0')], ['NK Osječki', 1, K('#1d4fa0', '#ffffff', '#1d4fa0', '#ffffff')]],
  tr: [['Galata Aslanları', 3, K('#a90432', '#fdb912', '#a90432', '#fdb912')], ['Fener Kanaryalar', 3, K('#ffed00', '#0a2c7a', '#0a2c7a', '#0a2c7a')], ['Beşiktaşlı Kartallar', 3, K('#ffffff', '#111111', '#111111', '#111111')],
    ['Trabzon Fırtına', 2, K('#8e1b3a', '#1aa3dc', '#8e1b3a', '#1aa3dc')], ['İstanbul Başak', 1, K('#f37321', '#0a2c5a', '#f37321', '#0a2c5a')]],
  br: [['Flamenguista Rio', 3, K('#c8102e', '#ffffff', '#111111', '#111111')], ['Palmeirense SP', 3, K('#006437', '#ffffff', '#006437', '#ffffff')], ['Corinthiano Paulista', 2, K('#ffffff', '#111111', '#111111', '#111111')],
    ['Tricolor Paulista', 2, K('#ffffff', '#ffffff', '#ffffff', '#e30613')], ['Santista FC', 2, K('#ffffff', '#ffffff', '#ffffff', '#111111')], ['Gremista Porto Alegre', 2, K('#0d80bf', '#111111', '#ffffff', '#111111')],
    ['Tricolor Carioca', 2, K('#8a1538', '#ffffff', '#ffffff', '#00613c')], ['Galo Mineiro', 2, K('#111111', '#111111', '#ffffff', '#ffffff')]],
  ar: [['Boca Xeneize', 3, K('#103f79', '#103f79', '#103f79', '#f3b229')], ['River Millonario', 3, K('#ffffff', '#111111', '#ffffff', '#e30613')], ['Racing Académico', 2, K('#6cb4e4', '#111111', '#ffffff', '#ffffff')],
    ['Independiente Rojo', 2, K('#e30613', '#111111', '#e30613', '#ffffff')], ['San Lorenzo Ciclón', 2, K('#1d3b8f', '#ffffff', '#1d3b8f', '#d7132d')], ['Estudiantes Pincharrata', 1, K('#e30613', '#111111', '#e30613', '#ffffff')]],
  us: [['Los Angeles Galaxia', 2, K('#ffffff', '#ffffff', '#ffffff', '#00245d')], ['LA Black & Gold', 2, K('#111111', '#111111', '#111111', '#c39e6d')], ['Miami Flamingos', 2, K('#f7b5cd', '#111111', '#f7b5cd', '#111111')],
    ['Seattle Sound', 2, K('#5d9741', '#236192', '#5d9741', '#236192')], ['Atlanta Union', 1, K('#80000a', '#111111', '#80000a', '#a29061')], ['New York Skyline', 1, K('#6cace4', '#ffffff', '#6cace4', '#f15524')]],
  jp: [['Kashima Deer', 2, K('#b0002b', '#ffffff', '#b0002b', '#ffffff')], ['Saitama Reds', 2, K('#e60012', '#ffffff', '#111111', '#111111')], ['Yokohama Mariners', 2, K('#0a3f94', '#ffffff', '#e60012', '#ffffff')],
    ['Kawasaki Frontier', 2, K('#4ca7e6', '#111111', '#4ca7e6', '#111111')], ['Kobe Vessels', 1, K('#a1002a', '#a1002a', '#a1002a', '#ffffff')], ['Osaka Gambare', 1, K('#0a3f94', '#111111', '#0a3f94', '#111111')]],
  ng: [['Aba Elephants', 1, K('#6cb4e4', '#ffffff', '#6cb4e4', '#ffffff')], ['Rivers Union', 1, K('#1d3b8f', '#ffffff', '#1d3b8f', '#ffffff')], ['Remo Starlets', 1, K('#0a4ea3', '#ffffff', '#ffffff', '#0a4ea3')],
    ['Kano Columns', 1, K('#1d4fa0', '#ffd200', '#1d4fa0', '#ffd200')], ['Enugu Antelopes', 1, K('#e30613', '#ffffff', '#e30613', '#ffffff')]],
};
export const CLUBS = Object.entries(RAW).flatMap(([n, list]) => list.map(([name, t, c]) => ({ name, n, t, c })));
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
export function academies(cid) {
  const list = CLUBS.filter((c) => c.n === cid).sort((a, b) => a.t - b.t).slice(0, 3);
  return list.map((c, i) => ({ id: c.name, club: c.name, name: 'Akademie ' + c.name, ...PERKS[i] }));
}
export const academy = (pro) => academies(pro.country).find((a) => a.id === pro.academy) || { id: pro.academy, club: pro.club, name: 'Akademie', ...(PERKS.find((p) => p.perk === pro.perk) || PERKS[0]) };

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
