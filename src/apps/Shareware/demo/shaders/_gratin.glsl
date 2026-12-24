// Le dessus d'un gratin : rondelles en tuiles sous la crème, dorées sur les bosses.
// Rend la hauteur ; `kind` : x = cuisson (0 crème, 1 roussi), y = bulle.
float gratin(vec2 p, out vec2 kind) {
  float top = 0., row = floor(p.y / .5), cooked = 0.;
  for (float j = 1.; j > -3.; j--) {
    float line = row + j, x = p.x / .82 + mod(line, 2.) * .5 + .2 * sin(line * 2.3), cell = floor(x);
    float id = rnd(vec2(cell, line));
    vec2 q = vec2((x - cell - .5) * .82, p.y - (line + .5) * .5) + .06 * vec2(sin(id * 40.), cos(id * 31.));
    float r = length(q) - .56 - .06 * id;
    if (r < 0.) {
      // Chaque rondelle penche, et son bord dépasse de la crème.
      top = .13 + .2 * q.y + .1 * id + .05 * smoothstep(-.1, -.01, r) - .09 * smoothstep(-.05, 0., r);
      cooked = smoothstep(-.2, -.01, r) * .55 + .35 * id;
      break;
    }
  }
  float skin = layers(p * 2.1), fine = layers(p * 9.);
  float height = melt(-top, -(.03 + .22 * skin), .12);
  height = -height + .035 * fine;
  // Bulles de crème entre les rondelles.
  vec2 at = p * 1.7, cell = floor(at);
  float bubble = 0.;
  for (float i = 0.; i < 4.; i++) {
    vec2 c = cell + vec2(mod(i, 2.), floor(i / 2.)) - step(.5, 1. - fract(at));
    float seed = rnd(c + 5.), age = fract(time * (.35 + .4 * seed) + seed * 7.), big = .21 * sqrt(age) * step(.62, seed);
    vec2 q = at - c - .5 - .3 * vec2(sin(seed * 50.), cos(seed * 70.));
    float inside = big * big - dot(q, q);
    if (inside > 0.) bubble = max(bubble, sqrt(inside) * .5 * (1. - smoothstep(.93, 1., age)));
  }
  float dome = .1 + .1 * skin + bubble;
  kind = vec2(clamp(cooked * .8 + smoothstep(.42, .75, skin * .7 + fine * .4 + height * .35) * .75 - .12, 0., 1.), 0);
  if (dome > height && bubble > 0.) { height = dome; kind = vec2(.12, 1); }
  return height;
}
vec3 crust(vec2 kind, vec2 p) {
  float c = kind.x + .16 * (layers(p * 24.) - .5);
  vec3 color = mix(vec3(1, .8, .42), vec3(.98, .55, .1), smoothstep(.05, .4, c));
  color = mix(color, vec3(.55, .19, .025), smoothstep(.4, .75, c));
  return mix(color, vec3(.12, .035, .01), smoothstep(.78, 1.05, c));
}
