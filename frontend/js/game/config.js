export const PITCH = { L: 105, W: 68, GOAL_W: 7.32, GOAL_H: 2.44 };
export const HALF_REAL = 180; // 3 real minutes per half = 45 game minutes

// [role, depth (0 own goal .. 1 far attack), lateral (-1..1)]
const BACK4 = [["DEF", .22, -.75], ["DEF", .18, -.25], ["DEF", .18, .25], ["DEF", .22, .75]];
export const FORMATIONS = {
  "4-4-2": [["GK", 0, 0], ...BACK4, ["MID", .5, -.8], ["MID", .45, -.27], ["MID", .45, .27], ["MID", .5, .8], ["FWD", .8, -.25], ["FWD", .8, .25]],
  "4-3-3": [["GK", 0, 0], ...BACK4, ["MID", .5, -.5], ["MID", .4, 0], ["MID", .5, .5], ["FWD", .82, -.7], ["FWD", .9, 0], ["FWD", .82, .7]],
  "3-5-2": [["GK", 0, 0], ["DEF", .2, -.5], ["DEF", .17, 0], ["DEF", .2, .5], ["MID", .5, -.9], ["MID", .45, -.45], ["MID", .38, 0], ["MID", .45, .45], ["MID", .5, .9], ["FWD", .8, -.25], ["FWD", .8, .25]],
};

// Difficulty changes decisions/skill, NOT player speed.
export const DIFFICULTY = {
  easy:   { think: .45, passErr: .22, press: 1, tackle: .25, shootErr: .14, gkReact: .55, noise: 2.0 },
  medium: { think: .25, passErr: .10, press: 2, tackle: .42, shootErr: .07, gkReact: .75, noise: 1.0 },
  hard:   { think: .12, passErr: .04, press: 3, tackle: .60, shootErr: .035, gkReact: .92, noise: .3 },
};

// Replace/extend formations with the server's table (15 formations): {name: [{role, depth, lat}, ...11]}
export function loadFormations(table) {
  for (const [name, slots] of Object.entries(table)) FORMATIONS[name] = slots.map((x) => [x.role, x.depth, x.lat]);
}
