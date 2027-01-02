import defaults from "../../vector/theme.json" with { type: "json" };
import { polar } from "../mesh.js";
import { repeat, turn } from "../helpers.js";
import { openFrame } from "../glass.js";

const pitch = turn / 8;

// Sweep a colored radial cross-section through the requested angle.
// Each stop describes radius, depth, palette color and brightness.
function band(mesh, center, span, steps, profile, bow = 0) {
  steps = mesh.curveSteps(Math.max(...profile.map(row => row[0])),span,steps);
  mesh.strip(Array.from({ length: steps + 1 }, (_,i) => {
    const angle = center + span * (.5 - i / steps);
    const offset = bow * Math.sin(Math.PI * i / steps);
    return profile.map(([r,z,color,alpha]) => [polar(r,angle,z+offset),color,alpha]);
  }));
}

function collar(mesh, marks, rim, glow) {
  band(mesh,0,turn,48,[
    [46,15,"amber",.08*rim*glow], [49,18,"gold",rim], [51,19,"white",rim],
    [53,18,"amber",.21*rim], [56,19,"cyan",.59*rim],
    [58,20,"ice",rim], [60,17,"blue",.48*rim], [69,14,"cyan",0],
  ]);
  repeat(48,(a,i) => marks.arc(64,a,.082,i%3 ? 2 : 4,18,"ice",.62*rim));
}

function glassCell(mesh, a, light) {
  band(mesh,a,pitch-.29,4,[
    [70,16,"cyan",.18*light], [73,21,"cyan",.9*light],
    [85,23,"blue",.38*light], [97,21,"cyan",.78*light],
    [101,16,"blue",.38*light],
  ]);
  mesh.arc(77,a,.46,2.4,24,"ice",.64*light);
  mesh.arc(94,a,.42,1.9,24,"cyan",.76*light);
  mesh.arc(87,a,.39,10,24,"cyan",.13*light);
  for (const side of [-1,1]) {
    mesh.arc(86,a+side*.165,.009,30,24,"ice",.36*light);
    mesh.arc(82,a+side*.205,.06,1.3,24,"gold",.8*light);
  }
}

function winding(mesh,a,light) {
  // Fold each copper turn over the two shoulders of the glass channel.
  for (let i=-3;i<=3;i++) {
    band(mesh,a+i*.03,.021,1,[
      [67,21,"copper",.7*light],
      [72,27,"gold",.8*light], [98,27,"copper",.96*light],
      [104,21,"gold",light],
    ]);
  }
  for (const side of [-1,1]) {
    const angle = a+side*.126;
    mesh.arc(86,angle,.038,36,26,"steel",.74);
    for (const r of [69,103]) {
      mesh.dot(polar(r,angle,27),2.7,"steel",.94,false,5);
      mesh.dot(polar(r-1,angle,28),1.1,"ice",.82,false,4);
    }
  }
}

function perimeter(mesh, rim, glow) {
  band(mesh,0,turn,40,[
    [101,12,"blue",0], [108,15,"cyan",.34*glow*rim],
    [113,12,"blue",0],
  ]);
  repeat(8,(a,i) => {
    mesh.arc(108,a,.735,3.8,16,"cyan",.86*rim);
    mesh.arc(108,a+.08,.51,1.4,17,"ice",.78*rim);
    mesh.arc(116,a,.75,1,12,"steel",.9);
    mesh.arc(124,a,.69,8,10,"blue",.28);
    mesh.arc(123,a+.13,.29,2.7,11,i%2 ? "gold" : "ice",.88*rim);
  });
  repeat(64,(a,i) => mesh.arc(114,a,.012,i%4 ? 1.8 : 4,14,"ice",.51*rim));
}

// These walls span both caps. Reverse the inner wall to face the aperture.
function walls(mesh, a, copper, glass) {
  const cell = a + pitch/2;
  band(mesh,cell,pitch-.29,4,[
    [101,16,"cyan",.44*glass], [101,0,"blue",.31*glass], [101,-16,"cyan",.44*glass],
  ]);
  band(mesh,cell,pitch-.29,4,[
    [70,-16,"blue",.24*glass], [70,16,"blue",.24*glass],
  ]);
  for (let i=-3;i<=3;i++) {
    const angle = a+i*.03;
    band(mesh,angle,.021,1,[[104,21,"copper",.76*copper],[104,-21,"copper",.76*copper]]);
    band(mesh,angle,.021,1,[[67,-21,"copper",.24*copper],[67,21,"copper",.24*copper]]);
  }
  for (const sign of [-1,1]) {
    band(mesh,a+sign*.126,.038,1,[[104,26,"steel",.74],[104,-26,"steel",.74]]);
  }
}

// Three interrupted tracks step out toward the first dial of level 03.
// Their inclination is independent of the thickness of the rotor.
function tiltedTracks(batch, rim, period) {
  const inner = batch("innerRings",period*1.6,.49,-.55,{part:"track",frontOnly:true,dragSpin:1});
  const outer = batch("innerRings",-period*2.2,-.64,.52,{part:"guide",frontOnly:true,dragSpin:-.75});
  const accent = batch("innerRings",period*1.2,.24,.8,{part:"accent",frontOnly:true,dragSpin:.55});
  // Echo the moving highlights of the energy trails on a solid, fading rail.
  function trail(mesh,r,a,span,color,width,offset) {
    const head = a + span * offset;
    const highlight = color === "amber" ? "gold" : "ice";
    mesh.solidArc(r,a,span,width,0,color,.43*rim,true);
    mesh.arc(r,head,.36,width*1.12,0,color,.46*rim,10,true);
    mesh.solidArc(r,head,.13,width*.72,0,highlight,.48*rim);
    mesh.dot(polar(r,head,0),2,"white",.46*rim);
  }

  // Short, paired marks close to the housing, longer sweeps farther out.
  repeat(4,(a,i) => {
    accent.solidArc(139,a+.18,i%2 ? 1.16 : .86,2.2,0,"cyan",.31*rim,true);
    accent.solidArc(139,a-.07,.14,3,0,i%2 ? "gold" : "ice",.44*rim);
  });
  repeat(3,(a,i) => {
    trail(inner,154,a,1.48+i*.14,"cyan",2.5,-.28);
    band(inner,a-.24,.72,7,[
      [157,-4,"blue",.04*rim],[166,3,"cyan",.12*rim],[167,4,"ice",.32*rim],
    ]);
    for (let k=0;k<4;k++) inner.solidArc(161,a+.28+k*.055,.022,4,0,"cyan",.33*rim);
  });
  trail(outer,188,.64,2.26,"cyan",2.55,.29);
  trail(outer,188,3.54,1.81,"amber",2.55,.29);
  outer.solidArc(181,3.26,.68,1.9,0,"gold",.26*rim,true);
  // Follow the existing tracks so the windows keep their spacing during drag.
  for (const sign of [-1,1]) {
    openFrame(outer,178,sign>0 ? 2.2 : 5.28,.32,7,sign*9,"cyan","ice",.68*rim);
    openFrame(accent,144,sign>0 ? .98 : 4.12,.28,5,-sign*7,"cyan","gold",.54*rim);
  }
  repeat(3,a => inner.arc(173,a+.94,.46,1.9,8,"cyan",.36*rim,0,true));
}

// Two tiers of segmented glass follow the curvature above and below the rim.
function sideFins(batch, period, rim) {
  const mesh = batch("innerRings",period*2.8,0,0,{part:"fins"});
  for (const sign of [-1,1]) {
    repeat(4,(a,i) => {
      const t = a + sign*.32;
      band(mesh,t,1.08,4,[
        [121,sign*36,"blue",.025*rim],
        [116,sign*47,"cyan",.18*rim],
        [114,sign*51,"ice",.47*rim],
      ],sign*12);
      band(mesh,t+.44,.66,3,[
        [100,sign*77,"blue",.05*rim],
        [94,sign*84,i%2 ? "cyan" : "gold",.45*rim],
      ],sign*8);
      for (let k=0;k<3;k++) {
        band(mesh,t-.42+k*.065,.039,1,[
          [113,sign*62,"cyan",.35*rim],[108,sign*69,"ice",.48*rim],
        ]);
      }
    });
  }
}

export function innerRings(batch, settings) {
  const { copper, glass, rim, depth, rotation } = { ...defaults.rings, ...settings.rings };
  const period = rotation ? turn / rotation : 0;
  const part = (name,seconds = 0,mirror = true) => batch("innerRings",seconds,0,0,
    {part:name, frontOnly:true, mirror, depth});
  // Keep the collar, its ticks and the bore aligned through the slow tilt.
  const inner = (name,seconds = 0,mirror = true) => batch("innerRings",seconds,0,0,
    {part:name, frontOnly:true, mirror, depth, sway:rotation/4});
  collar(inner("collar"),inner("marks",-period*8),rim,settings.glow);
  const bore = inner("bore",0,false);
  band(bore,0,turn,56,[[46,-15,"amber",.17*rim],[46,15,"amber",.17*rim]]);
  const rotor = part("rotor",period);
  const sides = part("windings",period,false);
  repeat(8,a => {
    glassCell(rotor,a+pitch/2,glass);
    winding(rotor,a,copper);
    walls(sides,a,copper,glass);
  });
  const edge = part("edge",-period*.65,false);
  band(edge,0,turn,56,[[108,15,"cyan",.13*rim],[108,-15,"cyan",.13*rim]]);
  repeat(8,a => band(edge,a,.69,6,[
    [128,10,"steel",.55], [128,0,"blue",.15], [128,-10,"steel",.55],
  ]));
  sideFins(batch,period,rim);
  tiltedTracks(batch,rim,period);
  perimeter(part("rim",-period*.65),rim,settings.glow);
}
