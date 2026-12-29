// The fleet. Dimensions in metres, speed in km/h.
// Speeds: jets use the certified maximum operating Mach number (MMO) at cruise altitude where it is published,
// everything else uses the published maximum or maximum-cruise speed.
import { LEGENDS } from './legends.js';
import { MILITARY, OUTLINE, plan } from './military.js';

const M = (mach) => Math.round(mach * 1062.25); // speed of sound above 11 km

// id, name, maker, country, first flight, length, span, body width, wing sweep, layout, speed, seats
// Layout: w=under wing, r=rear, t=under wing + tail, b=buried in wing root, o=over wing, h=high wing jets,
// lp/hp=low/high wing propellers, n1/n3=nose engine. Flags: T T-tail, C mid tail, X triple fin, V twin fin, W winglets,
// H 747 hump, 2 full double deck, G fixed gear, F fan engines, Q slim old jets, D contra-props, S S-duct
const J = [
['comet','de Havilland Comet 4','de Havilland','UK',1949,33.99,35,3.05,20,'b4Q',840,81],
['tu104','Tupolev Tu-104B','Tupolev','USSR',1955,40.06,34.54,3.4,35,'b2Q',950,100],
['caravelle','Caravelle III','Sud Aviation','France',1955,32.01,34.3,3.2,20,'r2QC',805,80],
['b707','Boeing 707-320B','Boeing','USA',1957,46.61,44.42,3.76,35,'w4Q',M(.887),189],
['dc8','Douglas DC-8-50','Douglas','USA',1958,45.87,43.41,3.73,30,'w4Q',M(.88),177],
['cv880','Convair 880','Convair','USA',1959,39.42,36.58,3.5,35,'w4Q',989,110],
['b720','Boeing 720','Boeing','USA',1959,41.25,39.88,3.76,35,'w4Q',M(.9),149],
['tu124','Tupolev Tu-124','Tupolev','USSR',1960,30.58,25.55,2.9,35,'b2Q',970,56],
['cv990','Convair 990 Coronado','Convair','USA',1961,42.6,36.58,3.5,39,'w4Q',1000,149],
['trident','Hawker Siddeley Trident 2E','Hawker Siddeley','UK',1962,34.98,29.87,3.7,35,'r3QT',974,115],
['vc10','Vickers VC10','Vickers','UK',1962,48.36,44.55,3.76,32.5,'r4QT',933,151],
['b727','Boeing 727-200','Boeing','USA',1963,46.69,32.92,3.76,32,'r3QT',M(.9),189],
['bac111','BAC One-Eleven 500','BAC','UK',1963,32.61,28.5,3.4,20,'r2QT',871,119],
['il62','Ilyushin Il-62','Ilyushin','USSR',1963,53.12,43.2,3.8,32.5,'r4QT',900,186],
['tu134','Tupolev Tu-134A','Tupolev','USSR',1963,37.05,29,2.9,35,'r2QT',900,76],
['dc9','Douglas DC-9-30','Douglas','USA',1965,36.37,28.44,3.35,24,'r2QT',M(.84),115],
['yak40','Yakovlev Yak-40','Yakovlev','USSR',1966,20.36,25,2.4,0,'r3QT',550,32],
['b732','Boeing 737-200','Boeing','USA',1967,30.53,28.35,3.76,25,'w2Q',M(.82),130],
['f28','Fokker F28 Fellowship','Fokker','Netherlands',1967,29.61,25.07,3.3,16,'r2QT',843,85],
['tu154','Tupolev Tu-154M','Tupolev','USSR',1968,48,37.55,3.8,35,'r3QT',935,180],
['b741','Boeing 747-100','Boeing','USA',1969,70.66,59.64,6.5,37.5,'w4FH',M(.92),366],
['dc10','McDonnell Douglas DC-10-30','McDonnell Douglas','USA',1970,55.5,50.4,6.02,35,'t3F',M(.88),270],
['l1011','Lockheed L-1011 TriStar','Lockheed','USA',1970,54.17,47.35,5.97,35,'t3FS',M(.9),256],
['mercure','Dassault Mercure 100','Dassault','France',1971,34.84,30.55,3.9,25,'w2Q',925,150],
['vfw614','VFW-Fokker 614','VFW-Fokker','Germany',1971,20.6,21.5,3.2,15,'o2F',704,44],
['a306','Airbus A300-600R','Airbus','Europe',1972,54.08,44.84,5.64,28,'w2F',M(.82),266],
['b74s','Boeing 747SP','Boeing','USA',1975,56.31,59.64,6.5,37.5,'w4FH',M(.92),276],
['yak42','Yakovlev Yak-42','Yakovlev','USSR',1975,36.38,34.88,3.8,23,'r3FT',810,120],
['il86','Ilyushin Il-86','Ilyushin','USSR',1976,60.22,48.06,6.08,35,'w4Q',871,350],
['md82','McDonnell Douglas MD-82','McDonnell Douglas','USA',1979,45.06,32.85,3.35,24,'r2QT',M(.84),155],
['b763','Boeing 767-300ER','Boeing','USA',1981,54.94,47.57,5.03,31.5,'w2F',M(.86),218],
['b146','BAe 146-200','British Aerospace','UK',1981,28.6,26.34,3.56,15,'h4FT',M(.73),100],
['b752','Boeing 757-200','Boeing','USA',1982,47.32,38.06,3.76,25,'w2F',M(.86),200],
['a310','Airbus A310-300','Airbus','Europe',1982,46.66,43.89,5.64,28,'w2FW',M(.84),220],
['f100','Fokker 100','Fokker','Netherlands',1986,35.53,28.08,3.3,17.5,'r2FT',M(.77),107],
['a320','Airbus A320','Airbus','Europe',1987,37.57,35.8,3.95,25,'w2FW',M(.82),180],
['il96','Ilyushin Il-96-300','Ilyushin','Russia',1988,55.35,60.12,6.08,30,'w4FW',870,262],
['b744','Boeing 747-400','Boeing','USA',1988,70.66,64.44,6.5,37.5,'w4FHW',M(.92),416],
['tu204','Tupolev Tu-204-100','Tupolev','Russia',1989,46.14,41.8,3.8,28,'w2FW',900,210],
['md11','McDonnell Douglas MD-11','McDonnell Douglas','USA',1990,61.21,51.66,6.02,35,'t3FW',M(.88),298],
['a343','Airbus A340-300','Airbus','Europe',1991,63.69,60.3,5.64,30,'w4FW',M(.86),290],
['crj200','Bombardier CRJ200','Bombardier','Canada',1991,26.77,21.21,2.69,24,'r2FTW',M(.85),50],
['a333','Airbus A330-300','Airbus','Europe',1992,63.67,60.3,5.64,30,'w2FW',M(.86),300],
['a321','Airbus A321','Airbus','Europe',1993,44.51,35.8,3.95,25,'w2FW',M(.82),220],
['f70','Fokker 70','Fokker','Netherlands',1993,30.91,28.08,3.3,17.5,'r2FT',M(.77),79],
['md90','McDonnell Douglas MD-90','McDonnell Douglas','USA',1993,46.51,32.87,3.35,24,'r2FT',M(.84),153],
['b772','Boeing 777-200ER','Boeing','USA',1994,63.73,60.93,6.2,31.6,'w2F',M(.89),314],
['a319','Airbus A319','Airbus','Europe',1995,33.84,35.8,3.95,25,'w2FW',M(.82),156],
['e145','Embraer ERJ 145','Embraer','Brazil',1995,29.87,20.04,2.28,23,'r2FT',M(.78),50],
['b738','Boeing 737-800','Boeing','USA',1997,39.47,34.32,3.76,25,'w2FW',M(.82),189],
['b712','Boeing 717','Boeing','USA',1998,37.81,28.4,3.35,24,'r2FT',M(.82),117],
['b753','Boeing 757-300','Boeing','USA',1998,54.43,38.06,3.76,25,'w2F',M(.86),243],
['d328j','Fairchild Dornier 328JET','Fairchild Dornier','Germany',1998,21.28,20.98,2.42,0,'h2FT',750,32],
['crj900','Bombardier CRJ900','Bombardier','Canada',2001,36.24,24.85,2.69,26,'r2FTW',M(.85),90],
['a346','Airbus A340-600','Airbus','Europe',2001,75.36,63.45,5.64,31,'w4FW',M(.86),380],
['a318','Airbus A318','Airbus','Europe',2002,31.44,34.1,3.95,25,'w2FW',M(.82),136],
['e175','Embraer E175','Embraer','Brazil',2003,31.68,26,3.01,23,'w2FW',M(.82),88],
['b77w','Boeing 777-300ER','Boeing','USA',2003,73.86,64.8,6.2,31.6,'w2F',M(.89),396],
['e190','Embraer E190','Embraer','Brazil',2004,36.24,28.72,3.01,23,'w2FW',M(.82),114],
['an148','Antonov An-148','Antonov','Ukraine',2004,29.13,28.91,3.35,25,'h2FTW',870,75],
['a388','Airbus A380-800','Airbus','Europe',2005,72.72,79.75,7.14,33.5,'w4F2W',M(.89),853],
['ssj','Sukhoi Superjet 100','Sukhoi','Russia',2008,29.94,27.8,3.46,25,'w2F',M(.81),98],
['c909','Comac C909','Comac','China',2008,33.46,27.29,3.34,25,'r2FTW',M(.82),90],
['b788','Boeing 787-8 Dreamliner','Boeing','USA',2009,56.72,60.12,5.77,32.2,'w2F',M(.9),242],
['b748','Boeing 747-8','Boeing','USA',2010,76.25,68.4,6.5,37.5,'w4FH',M(.9),467],
['b789','Boeing 787-9 Dreamliner','Boeing','USA',2013,62.81,60.12,5.77,32.2,'w2F',M(.9),290],
['a359','Airbus A350-900','Airbus','Europe',2013,66.8,64.75,5.96,31.9,'w2FW',M(.89),350],
['a20n','Airbus A320neo','Airbus','Europe',2014,37.57,35.8,3.95,25,'w2FW',M(.82),194],
['a223','Airbus A220-300','Airbus','Canada',2015,38.7,35.1,3.5,25,'w2FW',M(.82),160],
['b38m','Boeing 737 MAX 8','Boeing','USA',2016,39.47,35.9,3.76,25,'w2FW',M(.82),210],
['a21n','Airbus A321neo','Airbus','Europe',2016,44.51,35.8,3.95,25,'w2FW',M(.82),244],
['e290','Embraer E190-E2','Embraer','Brazil',2016,36.24,33.72,3.01,24,'w2FW',M(.82),114],
['a35k','Airbus A350-1000','Airbus','Europe',2016,73.79,64.75,5.96,31.9,'w2FW',M(.89),410],
['e295','Embraer E195-E2','Embraer','Brazil',2017,41.5,35.12,3.01,24,'w2FW',M(.82),146],
['c919','Comac C919','Comac','China',2017,38.9,35.8,3.96,25,'w2FW',M(.82),174],
['b78x','Boeing 787-10 Dreamliner','Boeing','USA',2017,68.28,60.12,5.77,32.2,'w2F',M(.9),330],
['a339','Airbus A330-900neo','Airbus','Europe',2017,63.66,64,5.64,30,'w2FW',M(.86),310],
['mc21','Yakovlev MC-21-300 (in testing)','Yakovlev','Russia',2017,42.2,35.9,4.06,25,'w2F',M(.82),163],
['b779','Boeing 777-9 (in testing)','Boeing','USA',2020,76.72,71.75,6.2,31.6,'w2F',M(.89),426],
];
const T = [
['viscount','Vickers Viscount 800','Vickers','UK',1948,26.11,28.56,3.25,0,'lp4',565,75],
['britannia','Bristol Britannia 310','Bristol','UK',1952,37.88,43.36,3.66,0,'lp4',639,139],
['f27','Fokker F27 Friendship','Fokker','Netherlands',1955,23.56,29,2.7,0,'hp2',480,48],
['electra','Lockheed L-188 Electra','Lockheed','USA',1957,31.85,30.18,3.5,0,'lp4',721,98],
['il18','Ilyushin Il-18D','Ilyushin','USSR',1957,35.9,37.4,3.5,0,'lp4',675,120],
['tu114','Tupolev Tu-114','Tupolev','USSR',1957,54.1,51.1,4.2,35,'lp4D',870,220],
['herald','Handley Page Dart Herald','Handley Page','UK',1958,23.01,28.88,2.8,0,'hp2',443,56],
['vanguard','Vickers Vanguard','Vickers','UK',1959,37.45,35.97,3.6,0,'lp4',679,139],
['an24','Antonov An-24','Antonov','USSR',1959,23.53,29.2,2.9,0,'hp2',500,50],
['hs748','Hawker Siddeley HS 748','Hawker Siddeley','UK',1960,20.42,30.02,2.67,0,'lp2',452,58],
['ys11','NAMC YS-11','NAMC','Japan',1962,26.3,32,2.88,0,'lp2',469,64],
['skyvan','Short Skyvan','Short','UK',1963,12.21,19.79,2.1,0,'hp2VG',325,19],
['twotter','DHC-6 Twin Otter 400','de Havilland Canada','Canada',1965,15.77,19.81,1.75,0,'hp2G',337,19],
['jet31','BAe Jetstream 31','British Aerospace','UK',1967,14.37,15.85,1.98,0,'lp2C',488,19],
['bandit','Embraer EMB 110 Bandeirante','Embraer','Brazil',1968,15.1,15.33,1.72,0,'lp2',460,19],
['l410','Let L-410 Turbolet','Let','Czechoslovakia',1969,14.42,19.98,2,0,'hp2',405,19],
['s330','Short 330','Short','UK',1974,17.69,22.76,2.2,0,'hp2V',352,30],
['dash7','de Havilland Canada Dash 7','de Havilland Canada','Canada',1975,24.54,28.35,2.8,0,'hp4T',428,50],
['do228','Dornier 228','Dornier','Germany',1981,16.56,16.97,1.7,0,'hp2',433,19],
['s360','Short 360','Short','UK',1981,21.58,22.8,2.2,0,'hp2',400,36],
['caravan','Cessna 208B Grand Caravan','Cessna','USA',1982,12.68,15.88,1.6,0,'n1hG',344,13],
['b1900','Beechcraft 1900D','Beechcraft','USA',1982,17.63,17.64,1.6,0,'lp2T',518,19],
['emb120','Embraer EMB 120 Brasilia','Embraer','Brazil',1983,20.07,19.78,2.28,0,'lp2T',552,30],
['s340','Saab 340','Saab','Sweden',1983,19.73,21.44,2.31,0,'lp2',524,34],
['atr42','ATR 42-600','ATR','France and Italy',1984,22.67,24.57,2.87,0,'hp2T',535,50],
['f50','Fokker 50','Fokker','Netherlands',1985,25.25,29,2.7,0,'hp2',530,58],
['atp','BAe ATP','British Aerospace','UK',1986,26,30.63,2.46,0,'lp2',496,64],
['atr72','ATR 72-600','ATR','France and Italy',1988,27.17,27.05,2.87,0,'hp2T',500,78],
['il114','Ilyushin Il-114','Ilyushin','Russia',1990,26.88,30,2.86,0,'lp2',500,64],
['j41','BAe Jetstream 41','British Aerospace','UK',1991,19.25,18.29,1.98,0,'lp2C',546,29],
['d328','Dornier 328','Dornier','Germany',1991,21.22,20.98,2.42,0,'hp2T',620,33],
['s2000','Saab 2000','Saab','Sweden',1992,27.28,24.76,2.31,0,'lp2',685,58],
['q400','De Havilland Dash 8-400','De Havilland Canada','Canada',1998,32.8,28.4,2.69,0,'hp2T',667,90],
['skycourier','Cessna 408 SkyCourier','Cessna','USA',2020,16.79,22.05,2.1,0,'hp2TG',389,19],
];
const R = [
['trimotor','Ford Trimotor 5-AT','Ford','USA',1926,15.32,23.72,1.7,0,'n3hG',241,15],
['ju52','Junkers Ju 52/3m','Junkers','Germany',1932,18.9,29.25,1.9,8,'n3G',265,17],
['b247','Boeing 247D','Boeing','USA',1933,15.72,22.56,1.8,0,'lp2',322,10],
['dc2','Douglas DC-2','Douglas','USA',1934,18.9,25.9,2.2,8,'lp2',338,14],
['b307','Boeing 307 Stratoliner','Boeing','USA',1938,22.66,32.61,3.6,0,'lp4',388,33],
['dc4','Douglas DC-4','Douglas','USA',1942,28.6,35.81,3.18,0,'lp4',451,80],
['connie','Lockheed L-049 Constellation','Lockheed','USA',1943,29,37.49,3.53,0,'lp4X',531,60],
['dc6','Douglas DC-6B','Douglas','USA',1946,32.18,35.81,3.18,0,'lp4',507,82],
['b377','Boeing 377 Stratocruiser','Boeing','USA',1947,33.63,43.05,3.6,0,'lp4B',604,100],
['cv440','Convair 440 Metropolitan','Convair','USA',1947,24.84,32.1,2.9,0,'lp2',483,52],
['il14','Ilyushin Il-14','Ilyushin','USSR',1950,22.31,31.7,2.5,0,'lp2',417,28],
['dc7','Douglas DC-7C','Douglas','USA',1953,34.21,38.86,3.18,0,'lp4',653,105],
['islander','Britten-Norman Islander','Britten-Norman','UK',1965,10.86,14.94,1.3,0,'hp2G',273,9],
['trislander','Britten-Norman Trislander','Britten-Norman','UK',1970,15.01,16.15,1.3,0,'hp3G',290,17],
];
// Types whose figures were checked against a reference while building this (see README)
const CHECKED = new Set('comet tu104 caravelle b707 dc8 cv880 b720 tu124 vc10 bac111 il62 tu134 yak40 f28 tu154 dc10 l1011 mercure vfw614 b146 md11 crj200 md90 d328j an148 a223 c919 mc21 viscount britannia electra herald ys11 skyvan jet31 s330 dash7 s360 b1900 emb120 s340 atp il114 j41 d328 trimotor b247 dc2 b307 dc4 connie cv440 il14 islander trislander cv990 tu114 tu204 il96 il86 yak42 vanguard s2000 l410 tu144 dc7 trident a306 a310 a318 a319 a320 a321 a333 a339 a343 a346 a359 a35k a388 b38m b712 b727 b732 b738 b744 b748 b752 b753 b763 b772 b77w b788 b789 b78x crj900 dc9 e145 e175 e190 e290 e295 a20n a21n md82 b741 b74s q400 atr72 atr42 dc3 conc wright cub cessna spit f16 sr71 x15'.split(' '));

const GLOW = ['#7fd4ff','#ff7a5c','#a98bff','#62f0c0','#ffd36b','#ff6fa8','#8fa8ff','#c8f26a','#ff9e4a','#6ee7ff'];
const ENG = (l) => { const n = l.match(/\d/)[0], w = { 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four' }[n]; const where = l[0]==='w'?'under the wings':l[0]==='r'?'at the tail':l[0]==='b'?'inside the wing roots':l[0]==='t'?'two under the wings, one at the tail':l[0]==='o'?'on top of the wings':l[0]==='h'&&l[1]!=='p'?'under a high wing':''; return { n, w, where }; };
let gi = 0;
const row = (kind) => (r) => { const [id,name,maker,country,year,L,span,D,sweep,layout,kmh,seats] = r, e = ENG(layout);
  const type = kind==='Jet' ? (layout.includes('F') ? (e.n==='1'?'turbofan':'turbofans') : (e.n==='1'?'jet':'jets')) : kind==='Turboprop' ? (e.n==='1'?'turboprop':'turboprops') : 'piston engines';
  return { id,name,maker,country,year,L,span,D,sweep,layout,kmh,seats,kind, mph:Math.round(kmh*.621371), eng:`${e.w} ${type}${e.where?', '+e.where:''}`, glow:GLOW[gi++%GLOW.length], checked:CHECKED.has(id) }; };
const leg = LEGENDS.map((l) => ({ ...l, checked: true }));
export const FLEET = [
  ...J.map(row('Jet')),
  { id:'tu144', name:'Tupolev Tu-144', maker:'Tupolev', country:'USSR', year:1968, L:65.7, span:28.8, D:3.3, sweep:57, layout:'delta', kmh:2500, mph:1553, seats:150, kind:'Supersonic', eng:'Four afterburning turbofans', glow:'#ff5a6e', checked:true },
  ...leg.filter((l) => l.kind !== 'Legend' && l.kind !== 'Military'),
  ...T.map(row('Turboprop')), ...R.map(row('Propliner')),
  ...leg.filter((l) => l.kind === 'Legend'), ...leg.filter((l) => l.kind === 'Military'), ...MILITARY,
];
// What each holds or held, for the Record breakers tab
const REC = { conc: 'Fastest passenger plane on a regular route', tu144: 'First supersonic airliner to fly, 31 December 1968', tu114: 'Fastest propeller airliner, 877 km/h in 1960', sr71: 'World speed record, 28 July 1976. Still stands', x15: 'Fastest crewed aeroplane, 3 October 1967' };
for (const p of FLEET) if (REC[p.id]) p.rec = REC[p.id];
export const byId = (id) => FLEET.find((p) => p.id === id);
export const KINDS = ['Jet','Turboprop','Propliner','Supersonic','Military','Legend'];
// Tabs in the hangar and the picker. A plane can sit in more than one
export const TABS = [['all','All',() => true],['rec','Record breakers',(p) => p.rec],['sonic','Supersonic',(p) => p.kmh > 1235],['mil','Military',(p) => p.kind === 'Military'],['jet','Airliners',(p) => p.kind === 'Jet' || p.kind === 'Supersonic'],['prop','Propellers',(p) => p.kind === 'Turboprop' || p.kind === 'Propliner' || ['wright','cub','cessna','spit'].includes(p.id)],['leg','Legends',(p) => p.kind === 'Legend']];

// Plan-view outline drawn from the same numbers as the 3D model. Nose up, metres, centred on 0
const pt = (a) => a.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('') + 'Z';
const both = (a) => pt(a) + pt(a.map(([x, y]) => [-x, y]).reverse());
export function planform(d) { const o = d.shape || OUTLINE[d.like || d.id]; if (o) return plan({ ...d, shape: o }).map(both).join(''); const { L, span, D } = d, h = span/2, r = D/2, y0 = -L/2; let s = '';
  const nose = Math.min(D*1.7, L*.2), tail = Math.min(D*3, L*.3);
  s += `M0 ${y0}C${r*.75} ${y0+nose*.1} ${r} ${y0+nose*.6} ${r} ${y0+nose}L${r} ${L/2-tail}C${r} ${L/2-tail*.5} ${r*.3} ${L/2} 0 ${L/2}C${-r*.3} ${L/2} ${-r} ${L/2-tail*.5} ${-r} ${L/2-tail}L${-r} ${y0+nose}C${-r} ${y0+nose*.6} ${-r*.75} ${y0+nose*.1} 0 ${y0}Z`;
  if (d.layout === 'delta') return s + both([[r*.5,y0+L*.26],[h*.32,y0+L*.48],[h*.62,y0+L*.62],[h*.92,y0+L*.75],[h,y0+L*.82],[h*.9,y0+L*.84],[0,y0+L*.86]]);
  if (d.id === 'wright') return both([[0,-1],[h,-1],[h,1],[0,1]]) + both([[0,-3.2],[1.7,-3.2],[1.7,-2.5],[0,-2.5]]);
  const g = wingGeo(d); s += both(g.pts.map(([x, z]) => [x, z + y0])); const t = tailGeo(d); s += both(t.pts.map(([x, z]) => [x, z + y0]));
  for (const e of engines(d, g)) { const w = e.r, a = e.s + y0, b = a + e.len; if (e.x) s += both([[e.x-w,a+w*.4],[e.x-w*.6,a],[e.x+w*.6,a],[e.x+w,a+w*.4],[e.x+w*.8,b],[e.x-w*.8,b]]); if (e.prop) s += both([[e.x-e.prop,a-.15],[e.x+e.prop,a-.15],[e.x+e.prop,a+.1],[e.x-e.prop,a+.1]]); }
  return s; }
export function wingGeo(d) { const l = d.layout, h = d.span/2, prop = /p|n/.test(l), AR = prop ? (d.span/d.L > 1.1 ? 11 : 9.6) : d.year < 1980 ? 7.3 : d.year < 2005 ? 9 : 10; const mean = d.span/AR;
  const tan = Math.tan((d.sweep + (d.sweep > 8 ? 3 : 1.5)) * Math.PI/180); const rear = l[0]==='r'; const ac = d.L * (rear ? .555 : prop ? .43 : .485); let root, tip, kx, kc;
  if (d.sweep > 12) { root = mean*1.72; tip = mean*.42; kx = h*.36; kc = Math.max(mean*1.0, root - (kx)*tan*.95); } else { root = mean*1.32; tip = mean*.56; kx = h*.36; kc = mean*1.2; }
  const mac = mean*1.08, ym = h*.41, s0 = ac - ym*tan - mac*.25; const le = (x) => s0 + x*tan; const c = (x) => x < kx ? root + (kc-root)*x/kx : kc + (tip-kc)*(x-kx)/(h-kx);
  return { le, c, h, kx, tan, mean, pts: [[0,le(0)],[h*.97,le(h*.97)],[h,le(h)+tip*.35],[h,le(h)+tip],[kx,le(kx)+kc],[0,le(0)+root]] }; }
export function tailGeo(d) { const l = d.layout, T = l.includes('T'), h = d.span*(T ? .165 : .19) + (d.sweep > 12 ? 0 : d.span*.02), sw = d.sweep > 12 ? .72 : .18, root = h*(d.sweep > 12 ? .78 : .62), tip = root*.42; const H = d.D*.5 + d.span*.105; const fin = { H, root: H*1.18, tip: H*.5, tan: d.sweep > 12 ? .95 : .5 }; fin.s0 = d.L*.985 - Math.min(d.D*.3, d.L*.03) - fin.root - (T ? H*.12 : 0);
  let s0 = T ? fin.s0 + fin.H*fin.tan - fin.tip*.1 : d.L*.985 - root - h*sw*.35; if (T && s0 + h*sw + tip > d.L*1.0) s0 = d.L*1.0 - h*sw - tip*.95; return { h, sw, root, tip, s0, T, fin, pts: [[0,s0],[h,s0+h*sw],[h,s0+h*sw+tip],[0,s0+root]] }; }
export function engines(d, g = wingGeo(d)) { const l = d.layout, n = +l.match(/\d/)[0], out = [], fan = l.includes('F'), D = d.D; const jr = fan ? Math.min(D*(d.year > 2008 ? .32 : d.year > 1984 ? .27 : .235), n === 4 && l[0] === 'w' ? D*.23 : 9) : Math.min(D*.155, .85), jl = jr * (fan ? 3.1 : 6.2); const mir = (e) => out.push(e);
  if (l[0]==='w' || l[0]==='t') { const xs = n === 4 ? [.36,.66] : [.33]; xs.forEach((f) => { const x = g.h*f; mir({ x, s: g.le(x) - jl*(fan ? .62 : .5), r: jr, len: jl, kind: 'pod' }); }); if (l[0]==='t') out.push({ x: 0, r: jr, len: jl*1.15, kind: l.includes('S') ? 'sduct' : 'tail' }); }
  else if (l[0]==='r') { const s = d.L - Math.max(D*3.1, d.L*.235); if (n === 4) { mir({ x: D*.5+jr*1.15, s, r: jr, len: jl, kind: 'rear' }); mir({ x: D*.5+jr*3.2, s, r: jr, len: jl, kind: 'rear2' }); } else mir({ x: D*.5+jr*1.2, s, r: jr, len: jl, kind: 'rear' }); if (n === 3) out.push({ x: 0, r: jr, len: jl, kind: 'sduct' }); }
  else if (l[0]==='b') { const xs = n === 4 ? [D*.5+jr*1.1, D*.5+jr*3.2] : [D*.5+jr*1.4]; xs.forEach((x) => mir({ x, s: g.le(0)+g.c(0)*.02, r: jr*(n===2?1.5:1.05), len: g.c(0)*1.06, kind: 'root' })); }
  else if (l[0]==='o') { const x = g.h*.36; mir({ x, s: g.le(x)+g.c(x)*.35, r: jr, len: jl, kind: 'over' }); }
  else if (/^h\d/.test(l)) { (n === 4 ? [.27,.52] : [.3]).forEach((f) => { const x = g.h*f; mir({ x, s: g.le(x) - jl*.55, r: jr*(n===4?.85:1), len: jl, kind: 'high' }); }); }
  else { const pr = Math.min(d.span*(n >= 4 ? .056 : .066), 2.8) * (d.id==='tu114' ? 1 : 1), r = Math.min(Math.max(D*.17, .34), .72), xs = l[0]==='n' ? [] : n === 4 ? [.29,.53] : [.29]; xs.forEach((f) => { const x = Math.max(g.h*f, D*.5+pr*1.12); mir({ x, s: g.le(x) - r*3.4, r, len: g.c(x)*.75 + r*3.4, prop: pr, kind: 'prop' }); });
    if (l[0]==='n' ) { out.push({ x: 0, s: 0, r: D*.34, len: D, prop: pr*1.05, kind: 'nose' }); if (n === 3) mir({ x: g.h*.3, s: g.le(g.h*.3) - r*3.2, r, len: r*6, prop: pr, kind: l.includes('h') ? 'hang' : 'prop' }); } if (l.startsWith('hp3')) out.push({ x: 0, s: d.L*.84, r, len: r*7, prop: pr, kind: 'fin' }); }
  return out; }
