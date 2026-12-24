//#include gratin
// Survol du gratin pendant qu'il cuit. En haut, la résistance.
const float ROOF = 3.1;

float land(vec2 p) { vec2 k; return gratin(p, k) * 1.25 + .55 * soft(p * .33 + 3.) + .2 * soft(p * .8); }
float rough(vec2 p) { return .3 + .55 * soft(p * .33 + 3.) + .2 * soft(p * .8); }
float element(vec2 p) { return abs(mod(p.y + .45 * sin(p.x * .9), 2.6) - 1.3); }
float power(float z) { return .75 + .8 * kick + .35 * sin(z * .4 - beat * PI); }

vec3 heat(vec3 ro, vec3 rd) {
  vec3 color = vec3(.05, .012, .004) + vec3(1.5, .4, .06) * exp(-7. * abs(rd.y - .02));
  if (rd.y > .01) {
    float t = (ROOF - ro.y) / rd.y;
    vec2 p = ro.xz + rd.xz * t;
    // Au loin, les tubes se confondent.
    float d = element(p), blur = smoothstep(7., 20., t), dim = exp(-.05 * t);
    color += mix(vec3(4, 1.25, .22) * smoothstep(.13, .1, d) + vec3(1.5, .3, .03) * exp(-4.5 * d), vec3(.62, .17, .025), blur) * power(p.y) * dim;
  }
  return color;
}

void main() {
  vec2 uv = screen();
  // L'air chaud fait trembler le lointain.
  uv += .006 * (vec2(soft(vec2(uv.x * 9., uv.y * 22. - time * 5.)), soft(vec2(uv.x * 11. + 40., uv.y * 19. - time * 4.))) - .5) * smoothstep(-.7, .3, uv.y);
  float z = time * 1.9, x = 1.6 * sin(time * .3);
  uv *= spin(.2 * cos(time * .3));
  vec3 ro = vec3(x, 0, z), rd;
  ro.y = 1.32 + .5 * (rough(ro.xz) + rough(ro.xz + vec2(0, 1.2))) * .8 + .12 * sin(time * .8);
  rd = ray(uv, ro, ro + vec3(.45 * cos(time * .3), -.42 + .1 * sin(time * .5), 1), 1.3);
  float t = .3, last = 0.;
  bool isHit = false;
  for (int i = 0; i < 90; i++) {
    vec3 p = ro + rd * t;
    float d = p.y - land(p.xz);
    if (d < .002 * t) { isHit = true; break; }
    if (t > 22. || p.y > ROOF) break;
    last = t;
    t += max(d * .5, .012 * t);
  }
  vec3 color = heat(ro, rd);
  if (isHit) {
    for (int i = 0; i < 5; i++) { float m = .5 * (last + t); vec3 p = ro + rd * m; if (p.y < land(p.xz)) t = m; else last = m; }
    vec3 p = ro + rd * t;
    float e = .006 + .002 * t;
    vec2 kind;
    float h = gratin(p.xz, kind);
    vec3 n = normalize(vec3(land(p.xz - vec2(e, 0)) - land(p.xz + vec2(e, 0)), 2. * e, land(p.xz - vec2(0, e)) - land(p.xz + vec2(0, e))));
    vec3 base = crust(kind, p.xz);
    // Lumière des tubes au-dessus, et celle du fond.
    float under = exp(-1.2 * element(p.xz)), low = clamp((h - .02) * 3.4, .25, 1.);
    vec3 lamp = vec3(2.5, 1.25, .5) * (.35 + .9 * under * power(p.z)) * max(n.y, 0.) * low;
    vec3 side = vec3(1.7, .55, .12) * max(dot(n, normalize(vec3(.1, .25, 1))), 0.) * .8;
    color = base * (lamp + side + vec3(.12, .05, .03));
    vec3 r = reflect(rd, n);
    float wet = kind.y > .5 ? .75 : .32 * (1. - kind.x) + .1;
    color += heat(p, r) * wet * (.12 + .5 * pow(1. - max(dot(-rd, n), 0.), 4.));
    if (r.y > .05) { vec2 q = p.xz + r.xz * (ROOF - p.y) / r.y; color += vec3(2.4, 1.2, .5) * exp(-9. * element(q)) * wet * .5 * power(q.y); }
    color = mix(color, vec3(1.5, .42, .07) * (.8 + .4 * kick), 1. - exp(-.0055 * t * t));
  }
  show(color);
}
