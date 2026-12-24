// Un brûleur dans le noir : clac, clac, clac, vouf.
const float LIT = 8.;

float map(vec3 p) {
  float r = length(p.xz);
  float base = max(r - .8 + .1 * p.y, abs(p.y - .09) - .09);
  base = max(base, -box(vec3(mod(atan(p.z, p.x) * 32. / 2. / PI, 1.) - .5, p.y - .17, r - .8), vec3(.2, .05, .06)));
  float cap = length(vec2(max(r - .52, 0.), p.y - .24)) - .055;
  vec3 q = abs(p);
  if (q.z > q.x) q.xz = q.zx;
  float arm = box(q - vec3(1.12, .56, 0), vec3(.6, .035, .028)) - .015;
  float leg = box(q - vec3(1.7, .28, 0), vec3(.035, .28, .028)) - .015;
  return min(min(base, cap), min(arm, leg));
}
vec3 normal(vec3 p) {
  vec2 e = vec2(.002, -.002);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}
// La flamme fait le tour du brûleur en une demi-seconde.
float lit(float a) { return smoothstep(0., .3, (beat - LIT) * 1.5 - abs(a) / PI); }
float power() { return smoothstep(LIT, LIT + .3, beat) * (.8 + .7 * kick + 2.2 * exp(-3. * max(beat - LIT, 0.))); }
float spark() { float b = fract(beat * 2.); return beat > 3.9 && beat < LIT ? exp(-9. * b) : 0.; }

vec3 flames(vec3 ro, vec3 rd, float far, float steps) {
  float tall = .34 + .16 * kick + .5 * exp(-2.5 * max(beat - LIT, 0.));
  float a = (.1 + tall * 1.4 - ro.y) / rd.y, b = (.08 - ro.y) / rd.y;
  float from = max(min(a, b), 0.), to = min(max(a, b), min(far, 9.));
  vec3 sum = vec3(0);
  if (to <= from || beat < LIT) return sum;
  float stride = (to - from) / steps;
  for (float i = rnd(gl_FragCoord.xy + time); i < steps; i++) {
    vec3 p = ro + rd * (from + stride * i);
    float r = length(p.xz), angle = atan(p.z, p.x), jet = angle / 2. / PI * 32.;
    float h = (p.y - .1) / tall / (.7 + .6 * soft(vec2(floor(jet) * 3.7, time * 8.)));
    if (h < 0. || h > 1. || r > 1.6) continue;
    float across = (fract(jet) - .5) * 2. * PI * r / 32. + .03 * h * sin(time * 13. + floor(jet) * 2.);
    float along = r - .8 - .26 * sqrt(h) + .1 * h * h;
    float w = .018 + .062 * sqrt(h) * (1. - h);
    float body = exp(-(across * across + along * along) / w / w) * lit(angle);
    vec3 color = mix(vec3(.12, .75, 1.5), vec3(.04, .16, 1.8), smoothstep(0., .5, h));
    color = mix(color, vec3(.3, .14, 1.3), smoothstep(.55, 1., h));
    color += vec3(3, 1.1, .1) * exp(-4. * max(beat - LIT, 0.));
    sum += color * body * stride * 13.;
  }
  return sum;
}
// Lumière de la couronne, vue comme trois points.
vec3 light(vec3 p, vec3 n) {
  float sum = 0.;
  for (float i = -1.; i < 2.; i++) {
    vec3 l = vec3(i * .8, .4, .3 - abs(i) * .3) - p;
    float d = dot(l, l);
    sum += max(dot(n, l) / sqrt(d), 0.) / (.2 + d);
  }
  return vec3(.1, .34, 1.2) * sum * power() + vec3(.9, .8, 1.6) * spark() * max(dot(n, normalize(vec3(.8, .25, .1) - p)), 0.) / (.04 + dot(p - vec3(.8, .25, .1), p - vec3(.8, .25, .1))) * .3;
}

void main() {
  vec2 uv = screen();
  float near = smoothstep(0., 16., beat);
  vec3 ro = vec3(sin(time * .22) * .7, mix(1.3, 1.05, near), mix(3.9, 3., near));
  vec3 rd = ray(uv, ro, vec3(0, .98, 0), 1.75);
  float t = 0., d = 1., far = 14., back = (-2.4 - ro.z) / rd.z, ground = -ro.y / rd.y;
  if (rd.z < 0.) far = back;
  if (rd.y < 0.) far = min(far, ground);
  for (int i = 0; i < 80; i++) { d = map(ro + rd * t); if (d < .001 * t || t > far) break; t += d * .9; }
  bool isIron = t < far && d < .01;
  if (!isIron) t = far;
  vec3 color, p;
  if (!isIron && far == back) {
    p = ro + rd * t;
    vec3 n, glaze = wall((p.xy - vec2(0, 1.92)) / .072, n);
    color = glaze * light(p, n) * 2.4;
    vec3 r = reflect(rd, n);
    color += flames(p, r, 9., 20.) * .2;
  } else {
    p = ro + rd * t;
    bool isHob = !isIron;
    vec3 n = isHob ? vec3(0, 1, 0) : normal(p);
    vec3 base = isHob ? vec3(.012, .013, .018) : p.y > .35 ? vec3(.03) : length(p.xz) < .6 && p.y > .19 ? vec3(.05) : vec3(.42, .4, .38);
    color = base * light(p, n) * 1.6;
    vec3 r = reflect(rd, n);
    float shine = .12 + .8 * pow(1. - max(dot(-rd, n), 0.), 4.);
    if (isIron) color += light(p, r) * .16;
    if (isHob) color += flames(p, r, 9., 26.) * shine;
    // Le mot du mur se reflète dans l'émail noir.
    float up = (-2.4 - p.z) / r.z;
    if (isHob && r.z < 0.) { vec3 q = p + r * up, m, glaze = wall((q.xy - vec2(0, 1.92)) / .072, m); color += glaze * light(q, m) * 2.4 * shine * .5; }
  }
  color += flames(ro, rd, t, 46.);
  vec3 s = vec3(.8, .25, .1) - ro;
  color += vec3(1.2, 1.1, 2) * spark() * .0016 / dot(cross(rd, s), cross(rd, s));
  show(color * smoothstep(0., 3., beat));
}
