//#include gratin
// Sorti du four, posé sur le torchon.
float dishAt(vec3 p) {
  // Émail blanc : un bac arrondi, évasé, avec deux poignées.
  vec3 q = p;
  q.xz *= 1. - .1 * (q.y - .3);
  float outer = box(q - vec3(0, .3, 0), vec3(1.5, .28, .95) - .2) - .2, inner = box(q - vec3(0, .62, 0), vec3(1.42, .5, .87) - .17) - .17;
  float shell = max(max(outer, -inner), p.y - .56);
  float lip = abs(box(vec3(q.x, 0, q.z), vec3(1.34, .1, .79)) - .15) ;
  shell = min(shell, length(vec2(lip, p.y - .56)) - .035);
  vec3 h = vec3(abs(p.x) - 1.62, p.y - .5, p.z);
  float grip = length(vec2(length(max(abs(h.xz) - vec2(.02, .22), 0.)) - .1, h.y)) - .035;
  return min(shell, grip);
}
float food(vec3 p) {
  if (max(abs(p.x) - 1.4, abs(p.z) - .85) > 0. || p.y < .1) return 9.;
  vec2 k;
  // Il manque déjà une part.
  float missing = smoothstep(.12, 0., max(abs(p.x - .82) - .45, abs(p.z - .4) - .42));
  return (p.y - .33 - gratin(p.xz * 2.4, k) * .34 + .3 * missing) * .5;
}
float spoon(vec3 p) {
  p -= vec3(-.2, .09, 1.62);
  p.xz *= spin(.16);
  float handle = length(vec2(length(p.yz * vec2(1.4, 1)), max(abs(p.x + .3) - 1.05, 0.))) - .06;
  vec3 q = (p - vec3(1.02, .02, 0)) / vec3(.34, .1, .22);
  float bowl = max((length(q) - 1.) * .1, -(length(q - vec3(0, .55, 0)) - 1.) * .1);
  return melt(handle, bowl, .08);
}
vec2 map(vec3 p) {
  vec2 hit = vec2(p.y - .012 * sin(p.x * 3. + 1.) * sin(p.z * 2.4), 1);
  float d = dishAt(p), f = food(p), s = spoon(p);
  if (d < hit.x) hit = vec2(d, 2);
  if (f < hit.x) hit = vec2(f, 3);
  if (s < hit.x) hit = vec2(s, 4);
  return hit;
}
vec3 normal(vec3 p, float e) {
  vec2 k = vec2(e, -e);
  return normalize(k.xyy * map(p + k.xyy).x + k.yyx * map(p + k.yyx).x + k.yxy * map(p + k.yxy).x + k.xxx * map(p + k.xxx).x);
}
float shadow(vec3 p, vec3 l) {
  float s = 1., t = .04;
  for (int i = 0; i < 28; i++) { float d = map(p + l * t).x; s = min(s, 10. * d / t); t += clamp(d, .03, .25); if (s < .01 || t > 4.) break; }
  return smoothstep(0., 1., clamp(s, 0., 1.));
}
const float WALL = -3.3;
vec3 check(vec2 p) {
  vec2 q = abs(fract(p) - .5), band = smoothstep(.255, .245, abs(q - .2) * 2.2) + smoothstep(.018, .012, abs(q - .43));
  vec2 thread = sin(p * 2. * PI * 30.);
  return mix(vec3(.9, .86, .78), vec3(.66, .03, .04), min(band.x * .5 + band.y * .5, 1.)) * (.94 + .06 * thread.x * thread.y);
}

void main() {
  vec2 uv = screen();
  float a = .4 - time * .055, away = 5.5 - .1 * time;
  vec3 ro = vec3(away * sin(a), 3.2 - .06 * time, away * cos(a)), rd = ray(uv, ro, vec3(0, .78, 0), 2.3);
  float back = (WALL - ro.z) / rd.z, far = rd.z < 0. ? back : 14.;
  float t = 1.5;
  vec2 hit = vec2(0);
  for (int i = 0; i < 110; i++) { hit = map(ro + rd * t); if (hit.x < .0009 * t || t > far) break; t += hit.x * .85; }
  vec3 key = normalize(vec3(-.6, .75, -.35)), color = vec3(.05, .03, .025);
  if (rd.z < 0. && t >= far) {
    // Le mur du début, le gaz éteint.
    vec3 p = ro + rd * back, n, glaze = wall((p.xy - vec2(0, 1.95)) / .078, n);
    vec3 l = vec3(-2.4, 3.2, -1.2) - p;
    color = glaze * (vec3(3.4, 2.5, 1.5) * max(dot(n, normalize(l)), 0.) / (.6 + .32 * dot(l, l)) + .05) * smoothstep(-.4, .9, p.y);
  } else if (t < far) {
    vec3 p = ro + rd * t, n = normal(p, hit.y > 2.5 && hit.y < 3.5 ? .006 : .0015), r = reflect(rd, n);
    float lamp = max(dot(n, key), 0.) * shadow(p + n * .01, key), rim = pow(1. - max(dot(-rd, n), 0.), 4.), shine = pow(max(dot(r, key), 0.), 50.);
    float hollow = clamp(.4 + map(p + n * .12).x * 5., 0., 1.);
    vec3 base;
    float wet = .05;
    if (hit.y < 1.5) base = check(p.xz * .85 + .2);
    else if (hit.y < 2.5) {
      // Le liseré bleu des plats de grand-mère.
      base = mix(vec3(.9, .9, .86), vec3(.02, .06, .3), smoothstep(.525, .535, p.y));
      wet = .9;
    } else if (hit.y < 3.5) {
      vec2 k;
      gratin(p.xz * 2.4, k);
      base = crust(k, p.xz * 2.4);
      if (p.y < .3) base = mix(vec3(1, .82, .45), base, .25);
      wet = .35;
    } else base = vec3(.48, .26, .11) * (.75 + .5 * soft(vec2(p.x * 3., p.z * 40.)));
    color = base * (vec3(2.1, 1.75, 1.3) * lamp + vec3(.2, .24, .34) * (.5 + .5 * n.y) * hollow + vec3(.2, .09, .04) * hollow);
    color += (vec3(1.6, 1.4, 1.1) * shine * step(.05, lamp) + vec3(.3, .36, .5) * rim) * wet;
    color *= smoothstep(7., 2., length(p.xz)) * .9 + .1;
  }
  // Ça fume.
  float steam = 0.;
  for (float i = 0.; i < 14.; i++) {
    vec3 p = ro + rd * (3.2 + i * .22 + .2 * rnd(gl_FragCoord.xy));
    float body = smoothstep(1.3, .3, length(p.xz * vec2(.8, 1.2))) * smoothstep(.45, .8, p.y) * smoothstep(2.6, .9, p.y);
    steam += body * smoothstep(.45, .8, layers(vec3(p.x * 1.8 + .3 * sin(p.y * 2. + time), p.y * 1.3 - time * .9, p.z * 1.8)));
  }
  color = mix(color, vec3(.95, .9, .85), 1. - exp(-steam * .2));
  show(color);
}
