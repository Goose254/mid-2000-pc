// On vole dans un tunnel de rondelles posées comme des tuiles.
const float ROUND = 13., ROW = .34;

vec2 path(float z) { return vec2(sin(z * .17) * 1.3 + sin(z * .05) * .8, cos(z * .13) * 1.1); }
float ahead() { return time * 4.6 + kick * .25 + 3.; }

// Une rondelle : chair, anneau plus clair, bord. `p` va de -1 à 1.
vec3 slice(vec2 p, float id, float cooked) {
  float r = length(p), a = atan(p.y, p.x);
  float veins = soft(vec2(a * 5. + id * 7., r * 3.)) * .5 + soft(p * 6. + id) * .5;
  vec3 raw = mix(vec3(1, .84, .4), vec3(.97, .66, .17), smoothstep(.3, 1., r) * .7 + veins * .3);
  raw = mix(raw, vec3(1, .93, .62), smoothstep(.05, 0., abs(r - .8 - .03 * veins)) * .55);
  vec3 gold = mix(vec3(.95, .52, .08), vec3(.42, .14, .02), smoothstep(.45, 1.05, r + veins * .35 - .1));
  return mix(raw, gold, cooked);
}
float radius(float a, float id) { return 1. + .05 * sin(a * 2. + id * 5.) + .03 * sin(a * 3. + id * 11.); }

// Rondelles qui flottent : des lentilles, pour le bord arrondi.
float lens(vec3 ro, vec3 rd, vec3 s) {
  vec3 o = ro / s, d = rd / s;
  float a = dot(d, d), b = dot(o, d), c = dot(o, o) - 1., h = b * b - a * c;
  return h < 0. ? -1. : (-b - sqrt(h)) / a;
}

void main() {
  vec2 uv = screen();
  uv *= spin(.35 * sin(time * .45) + .12 * sin(beat * PI * .5));
  float z = ahead();
  vec3 ro = vec3(path(z), z), to = vec3(path(z + 3.2), z + 3.2);
  vec3 rd = ray(uv, ro, to, 1.05 - .1 * kick);
  float t = 0.;
  vec3 p;
  for (int i = 0; i < 70; i++) {
    p = ro + rd * t;
    float d = 2.05 - length(p.xy - path(p.z));
    if (d < .004 || t > 40.) break;
    t += d * .8 + .003;
  }
  vec2 c = p.xy - path(p.z);
  float a = atan(c.y, c.x), wave = exp(-3. * abs(fract((p.z - z) * .07 - beat * .25) - .5));
  // Chaque rang recouvre le suivant : le premier disque touché est le bon.
  float shade = 1., row = floor(p.z / ROW);
  vec3 color = vec3(.12, .06, .02), n = vec3(-c / 2.05, 0);
  for (float j = -1.; j < 5.; j++) {
    float line = row - 1. + j, turnBy = mod(line, 2.) * .5 + .15 * sin(line * 1.7);
    float cell = floor(a / 2. / PI * ROUND + turnBy + .5);
    vec2 q = vec2((a / 2. / PI * ROUND + turnBy - cell) * 2. * PI * 2.05 / ROUND, p.z - (line + .5) * ROW);
    float id = rnd(vec2(mod(cell, ROUND), line)), size0 = .68 + .07 * wave * (1. + snare);
    q *= spin(id * 6.) / size0;
    float r = length(q), edge = radius(atan(q.y, q.x), id);
    if (r < edge) {
      float cooked = smoothstep(.72, .95, id + .5 * wave * step(16., beat));
      color = slice(q, id, cooked) * (.86 + .3 * id);
      float bevel = smoothstep(edge - .13, edge, r);
      n = normalize(vec3(-c / 2.05, 0) + vec3(0, 0, -.34) + bevel * .5 * vec3(normalize(c).yx * vec2(-1, 1) * q.x, q.y));
      color *= 1. - .35 * smoothstep(edge - .05, edge, r);
      break;
    }
    shade *= .22 + .78 * smoothstep(0., .22, (r - edge) * size0);
  }
  vec3 lamp = vec3(path(z + 5.), z + 5.) - p;
  float near = 1. / (.5 + .11 * dot(lamp, lamp));
  float lit = max(dot(n, normalize(lamp)), 0.), shine = pow(max(dot(reflect(rd, n), normalize(lamp)), 0.), 18.);
  color = color * shade * (vec3(4.2, 3.3, 2.1) * lit * near + vec3(.24, .16, .08) + vec3(.9, .5, .15) * wave * .4) + vec3(1, .9, .7) * shine * near * shade;

  for (float i = 0.; i < 9.; i++) {
    float turnIn = 26., from = rnd(i + 2.) * turnIn, away = mod(from - time * 5.4, turnIn), id = i + 40. * floor((from - time * 5.4) / turnIn);
    float at = z + away + 1.2;
    vec3 o = ro - vec3(path(at) + .95 * vec2(cos(id * 2.4), sin(id * 2.4)) * (.45 + .55 * rnd(id)), at), d = rd;
    mat2 one = spin(time * (1. + rnd(id + 5.)) + id), two = spin(time * .8 + id * 2.);
    o.xz *= one; d.xz *= one; o.yz *= two; d.yz *= two;
    vec3 s = vec3(.42, .42, .055);
    float hit = lens(o, d, s);
    if (hit < .4 || hit > t) continue;
    t = hit;
    vec3 q = o + d * hit, m = normalize(q / s / s), from2 = ro + rd * t;
    m.yz *= spin(-(time * .8 + id * 2.)); m.xz *= spin(-(time * (1. + rnd(id + 5.)) + id));
    vec3 l = normalize(vec3(path(z + 5.), z + 5.) - from2);
    float wrap = .55 + .45 * dot(m, l);
    color = slice(q.xy / .42, id, 0.) * (vec3(1.7, 1.5, 1.15) * max(wrap, 0.) + .15) + vec3(1, .95, .8) * pow(max(dot(reflect(rd, m), l), 0.), 30.);
  }
  // La lumière au bout.
  float fog = 1. - exp(-.0032 * t * t);
  color = mix(color, vec3(2.1, 1.55, .7) * (.75 + .5 * kick), fog);
  show(color);
}
