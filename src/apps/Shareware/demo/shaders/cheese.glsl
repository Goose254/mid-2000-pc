// Un cube, comme dans toute démo. Celui-ci est en fromage, et on ne le laisse pas finir.
uniform float letters;
const float HIT = 16.;

float holes(vec3 p) {
  float d = length(p - vec3(.55, .5, .62)) - .3;
  d = min(d, length(p - vec3(-.45, .72, .3)) - .24);
  d = min(d, length(p - vec3(-.62, -.35, .7)) - .27);
  d = min(d, length(p - vec3(.2, -.55, .78)) - .17);
  d = min(d, length(p - vec3(.8, -.3, .1)) - .26);
  d = min(d, length(p - vec3(.72, .15, -.6)) - .2);
  d = min(d, length(p - vec3(-.8, .2, -.2)) - .3);
  d = min(d, length(p - vec3(-.3, -.3, -.8)) - .33);
  d = min(d, length(p - vec3(.35, .5, -.76)) - .22);
  d = min(d, length(p - vec3(.1, .82, -.35)) - .16);
  d = min(d, length(p - vec3(-.62, .5, .86)) - .15);
  d = min(d, length(p - vec3(-.1, .85, .72)) - .12);
  d = min(d, length(p - vec3(.9, .62, .1)) - .17);
  d = min(d, length(p - vec3(.86, -.6, -.55)) - .2);
  d = min(d, length(p - vec3(-.9, -.55, .1)) - .19);
  d = min(d, length(p - vec3(-.85, .7, -.6)) - .2);
  d = min(d, length(p - vec3(.1, -.88, .1)) - .3);
  d = min(d, length(p - vec3(.6, -.6, -.88)) - .14);
  return min(d, length(p - vec3(-.1, .1, .84)) - .13);
}
float blast() { return max(beat - HIT, 0.); }
float cheese(vec3 p) {
  float b = blast(), out0 = 0.;
  p.y -= .15 + .08 * sin(time * 1.6);
  if (b > 0.) {
    // Vingt-sept morceaux, chacun de son côté.
    float grow = 1. + 2.6 * (1. - exp(-1.6 * b)) + .5 * b;
    vec3 i = clamp(floor(p / (.6 * grow) + .5), -1., 1.), q = p - i * .6 * grow;
    q.xy *= spin(b * (rnd(dot(i, vec3(1, 7, 3))) - .5) * 5.);
    q.yz *= spin(b * (rnd(dot(i, vec3(5, 2, 9))) - .5) * 5.);
    float d = box(q, vec3(.27)) - .02;
    return max(d, -holes(q + i * .6)) * .6;
  }
  p.xz *= spin(time * .9);
  p.xy *= spin(.5 + time * .55);
  return -melt(-(box(p, vec3(.84)) - .05), holes(p), .05);
}
float bar(vec2 p, vec2 a, vec2 b, float w) { vec2 q = p - a, l = b - a; vec2 u = normalize(l); q = vec2(dot(q, u), dot(q, vec2(-u.y, u.x))); q.x -= clamp(q.x, 0., length(l)); return max(abs(q.x), abs(q.y)) - w; }
float letterN(vec2 p) { return min(min(max(abs(p.x + .34) - .12, abs(p.y) - .62), max(abs(p.x - .34) - .12, abs(p.y) - .62)), max(bar(p, vec2(-.36, .52), vec2(.36, -.52), .115), max(abs(p.x) - .46, abs(p.y) - .62))); }
float letterO(vec2 p) { p.y = abs(p.y); p.y = max(p.y - .2, 0.); return abs(length(p) - .32) - .12; }
float word3(vec3 p) {
  float b = blast();
  if (beat < HIT - .5) return 9.;
  // Le mot tombe de derrière la caméra et tape le sol de l'air.
  float fall = smoothstep(HIT - .5, HIT, beat);
  p.z -= mix(5., 1.5, fall * fall) + .05 * sin(b * 40.) * exp(-6. * b);
  p.y -= .2;
  p.xy *= spin(-.07);
  float d = letters > 2.5 ? min(min(letterN(p.xy + vec2(1.12, 0)), letterO(p.xy)), letterN(p.xy - vec2(1.12, 0))) : min(letterN(p.xy + vec2(.56, 0)), letterO(p.xy - vec2(.56, 0)));
  vec2 w = vec2(d, abs(p.z) - .2);
  return (min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .025) * .8;
}
vec2 map(vec3 p) { float a = cheese(p), b = word3(p); return a < b ? vec2(a, 1) : vec2(b, 2); }
vec3 normal(vec3 p) {
  vec2 e = vec2(.002, -.002);
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}
float shadow(vec3 p, vec3 l) {
  float s = 1., t = .08;
  for (int i = 0; i < 24; i++) { float d = map(p + l * t).x; s = min(s, 8. * d / t); t += clamp(d, .05, .35); if (s < .01 || t > 6.) break; }
  return clamp(s, 0., 1.);
}
vec2 march(vec3 ro, vec3 rd, float t, float far) {
  vec2 hit = vec2(0);
  for (int i = 0; i < 80; i++) { hit = map(ro + rd * t); if (hit.x < .0012 * t || t > far) break; t += hit.x * .85; }
  return vec2(t, hit.x < .02 ? hit.y : 0.);
}
const vec3 KEY = vec3(-.45, .8, .4);
vec3 sky(vec3 rd) { return mix(vec3(.02, .07, .3), vec3(.002, .006, .05), smoothstep(0., .55, rd.y)) + vec3(.62, .22, .05) * exp(-11. * abs(rd.y)); }
vec3 paint(vec3 p, vec3 rd, float kind) {
  vec3 n = normal(p), l = normalize(KEY);
  float lamp = max(dot(n, l), 0.) * shadow(p + n * .02, l), wrap = .5 + .5 * dot(n, l), shine = pow(max(dot(reflect(rd, n), l), 0.), kind > 1.5 ? 70. : 24.);
  if (kind > 1.5) return vec3(1, .012, .008) * (1.9 * lamp + .22 + .3 * wrap) + shine * 1.4 + sky(reflect(rd, n)) * .08;
  vec3 base = vec3(1, .66, .13) * (.93 + .12 * layers(p * 5.));
  return base * (vec3(1.35, 1.25, 1.1) * lamp + vec3(.35, .22, .08) * wrap + vec3(.06, .07, .12)) + shine * .3;
}

void main() {
  vec2 uv = screen();
  float b = blast(), quake = exp(-5. * b) * step(.001, b);
  uv += .05 * quake * vec2(sin(b * 90.), cos(b * 77.));
  vec3 ro = vec3(1.6 * sin(time * .35), .9, 5.2 - 1.1 * smoothstep(0., HIT, beat)), rd = ray(uv, ro, vec3(0, .1, 0), 1.9);
  float ground = -1.45, t = (ground - ro.y) / rd.y;
  vec2 hit = march(ro, rd, 1., 14.);
  vec3 color = sky(rd);
  if (hit.y > 0.) color = paint(ro + rd * hit.x, rd, hit.y);
  else if (rd.y < 0.) {
    // Le damier de la cuisine, et de tous les lancers de rayons.
    vec3 p = ro + rd * t, r = reflect(rd, vec3(0, 1, 0));
    vec2 cell = floor(p.xz * .8), f = abs(fract(p.xz * .8) - .5);
    float dark = mod(cell.x + cell.y, 2.), blur = clamp(fwidth(p.x * .8) * 1.5, 0., 1.), joint = smoothstep(.485, .495, max(f.x, f.y));
    vec3 tile = mix(mix(vec3(.75, .72, .66), vec3(.03), dark), vec3(.3), blur) * (1. - .6 * joint);
    float lamp = shadow(p + vec3(0, .01, 0), normalize(KEY));
    // Une poursuite de cirque sur le cube.
    float spot = smoothstep(3.4, 2.2, length(p.xz)) + .1;
    color = tile * (vec3(1.2, 1.1, .95) * lamp * spot + vec3(.03, .04, .08));
    vec2 up = march(p, r, .05, 7.);
    float fresnel = .12 + .55 * pow(1. - max(-rd.y, 0.), 5.);
    color = mix(color, up.y > 0. ? paint(p + r * up.x, r, up.y) : sky(r), fresnel);
    color = mix(color, sky(vec3(rd.x, 0, rd.z)), 1. - exp(-.004 * t * t));
  }
  show(color + vec3(1, .85, .6) * quake * .5);
}
