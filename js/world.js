// The world map: land as dots, 80 columns from 128 west to 152 east, rows from 64 north to 14 south (Mercator).
// Made from the public domain map of Natural Earth.
(function (root) {
  const W = 80, H = 29, X0 = -128, ST = 3.5, rows = '5grp5utyr563o64f 5ghk6jp1twx5hibj 5goj8k7ddxk4odtr 5gok7lk79xfsepdc 5gtjs05liub30yy8 5gv2iuytl8g64j4w 5gun2n26phlbsjco 5gv0tjl7wzksfzzk 1d7qs227o29uh71s 2qfhx94fxrsuzh7k 2qffhnrm5v8q637o 2qfblie7qjiwhrig 1d7jwlszf03u92ko 1d7c4b12ln6gelfk ol0p96pv7947rb4 o8wohk7mcxxjg8w 5s281tsfrhn1on4 2bhfkzmab3ruosg 1arqr450egxe1hc c40rsqugi2x534 v57700c72outc 1a8a2uzylkao00 fieqn8qzqcgsg fieq3r72dcxz4 v4neqq7w8nmzk v526vfv7f7kt9 fkj3fpxlplt3a fkbpdd2ylrl0g 7s0xbayv7tnuc'.split(' ').map(t => { let n = 0n; for (const c of t) n = n * 36n + BigInt(parseInt(c, 36)); return n.toString(2).padStart(W, '0'); });
  const merc = l => Math.log(Math.tan(Math.PI / 4 + l * Math.PI / 360)) * 180 / Math.PI, top = merc(64), dots = []; rows.forEach((r, j) => { for (let i = 0; i < W; i++) if (r[i] === '1') dots.push([i + .5 + j % 2 * .5, j + .5]); });
  const at = [[38.7, -9.1], [52.5, 13.4], [25.8, -80.2], [35.7, 139.7], [40.7, -74]].map(([la, lo]) => [(lo - X0) / ST, (top - merc(la)) / ST]); // the five cities, in the order of D.CITIES
  const svg = () => `<path d="${dots.map(([x, y]) => `M${x} ${y}h0`).join('')}"/>`;
  // The same land on a ball: [latitude, longitude]
  const onBall = () => dots.map(([x, y]) => [(Math.atan(Math.exp((top - y * ST) * Math.PI / 180)) - Math.PI / 4) * 2, (X0 + x * ST) * Math.PI / 180]);
  root.World = { W, H, at, svg, onBall };
})(this);
