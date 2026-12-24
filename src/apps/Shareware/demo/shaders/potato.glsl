// Une pomme de terre s'épluche en spirale devant le titre, puis le couteau tombe.
const float X0 = -1.25, PITCH = .36, TURNS = 6.7, CUTS = 24.;

float peeled() { return clamp((beat + .3 * sin(beat * PI)) * TURNS / 23., 0., TURNS + 1.); }
float cuts() { float b = max(beat - CUTS, 0.); return floor(b) + smoothstep(0., .25, fract(b)) * step(.01, b); }

// De quel côté de la pelure on est : positif dehors.
float side;

float tuber(vec3 p) {
  p.y += .07 * sin(p.x * 1.6 + .6);
  float d = (length(p / vec3(1.2, .8, .74)) - 1.) * .74;
  d += .05 * sin(p.x * 2.7 + 1.) * sin(p.y * 3.1 + .4) * sin(p.z * 2.6 + 2.);
  // Ses yeux.
  d = -melt(-d, length(p - vec3(.35, .62, .36)) - .07, .09);
  d = -melt(-d, length(p - vec3(-.5, .2, .68)) - .06, .09);
  d = -melt(-d, length(p - vec3(.55, -.35, .5)) - .06, .09);
  return -melt(-d, length(p - vec3(-.2, -.55, -.5)) - .07, .09);
}
// Rang d'un point le long de la spirale : entier à chaque tour.
float rankOf(vec3 p, out float across) {
  float a = atan(p.z, p.y) / 2. / PI + .5, k = (p.x - X0) / PITCH - a;
  across = fract(k) - .5;
  return floor(k) + a;
}
vec2 map(vec3 p) {
  p.xz *= spin(.35 * sin(time * .5) + .25);
  p.xy *= spin(.18 * sin(time * .7));
  float cut = cuts();
  // Les rondelles s'écartent à chaque coup.
  float gap = .075 * min(cut, 5.) + .02 * max(cut - 5., 0.), w = .27, period = w + gap;
  float i = clamp(floor(p.x / period + .5), -4., 4.), local = p.x - i * period;
  vec3 q = vec3(i * w + local, p.yz);
  if (cut > 0.) q.yz += .12 * cut * .12 * vec2(sin(i * 2.4), cos(i * 1.7));
  float done = peeled();
  q.yz *= spin(-2. * PI * done);
  float across, rank = rankOf(q, across), d = tuber(q);
  bool isBare = rank < done;
  // L'économe laisse une facette plate par passage, et broute un peu.
  if (isBare) d += .07 * (.25 - across * across) + .0016 * sin(rank * PI * 34. + across * 5.);
  else d -= .02 + .004 * soft(q * 14.);
  if (cut > 0.) d = max(d, abs(local) - w * .5 + .012) ;
  vec2 hit = vec2(d, isBare || (cut > 0. && abs(local) > w * .5 - .02) ? 1 : 2);
  // La pelure se déroule autour, comme un anneau de Saturne.
  float a = atan(q.z, q.y) / 2. / PI + .5, last = floor(min(done, TURNS + .4) - a), rho = length(q.yz);
  float left = clamp((beat - 22.5) / 1.5, 0., 1.);
  for (float j = 0.; j < 4. && left < 1.; j++) {
    float s = last - j + a, age = done - s + left * 6.;
    if (s < 0.) break;
    float x = X0 + (s + .5) * PITCH, bulk = .78 * sqrt(max(1. - x * x / 1.5, .02));
    vec2 c = vec2(q.x - x + .1 * age + .06 * sin(age * 5.), rho - bulk - .02 - .24 * pow(age, .8));
    c *= spin(.7 * sin(age * 2.2));
    float strip = length(max(abs(c) - vec2(PITCH * .4 * smoothstep(3.6, 2.4, age - left * 6.) * (1. - left), .008), 0.)) - .006;
    if (strip * .55 < hit.x) { hit = vec2(strip * .55, 3); side = c.y; }
  }
  return hit;
}
vec3 normal(vec3 p) {
  vec2 e = vec2(.0025, -.0025);
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}
float shadow(vec3 p, vec3 l, float far) {
  float lightness = 1., t = .06;
  for (int i = 0; i < 26; i++) {
    float d = map(p + l * t).x;
    lightness = min(lightness, 9. * d / t);
    t += clamp(d, .04, .3);
    if (lightness < .01 || t > far) break;
  }
  return smoothstep(0., 1., clamp(lightness, 0., 1.));
}

void main() {
  vec2 uv = screen();
  // Un plan tous les deux mesures : de face, de près, d'en dessous.
  float shot = floor(beat / 8.);
  vec3 ro = vec3(.9 * sin(time * .4), .35, 5.2), to = vec3(0, .25, 0);
  if (shot == 1.) { ro = vec3(-2.4 + time * .16, -.5, 3.1); to = vec3(-.25, .1, 0); }
  if (shot == 2.) { ro = vec3(2.2 - time * .1, 1.5, 3.4); to = vec3(.2, 0, 0); }
  if (beat >= CUTS) { ro = vec3(-.5, 1.1, 4.9); to = vec3(0, .15, 0); ro.y += .06 * sin(beat * 40.) * exp(-9. * fract(beat)); }
  vec3 rd = ray(uv, ro, to, 1.9), key = normalize(vec3(-.55, .7, .75));
  float t = 1.;
  vec2 hit = vec2(0);
  for (int i = 0; i < 100; i++) { hit = map(ro + rd * t); if (hit.x < .0012 * t || t > 9.) break; t += hit.x * .72; }
  float back = (-1.9 - ro.z) / rd.z;
  vec3 color;
  vec3 gas = vec3(.05, .2, .9) * (.6 + 1.2 * kick);
  if (rd.z < 0. && back < t || hit.x > .02) {
    vec3 p = ro + rd * back, n, glaze = wall((p.xy - vec2(0, .95)) / .135, n);
    float lamp = max(dot(n, key), 0.) * shadow(p, key, 5.);
    color = glaze * (vec3(1.6, 1.4, 1.08) * lamp * exp(-.05 * dot(p.xy - vec2(-1.5, 1.5), p.xy - vec2(-1.5, 1.5))) + vec3(.07, .09, .14) + gas * min(exp(-1.1 * (p.y + 2.4)), 1.));
    color += vec3(1, .95, .8) * pow(max(dot(reflect(rd, n), key), 0.), 60.) * lamp * .5;
  } else {
    vec3 p = ro + rd * t, n = normal(p);
    float outer = side;
    float lamp = max(dot(n, key), 0.) * shadow(p, key, 3.), wrap = max(.5 + .5 * dot(n, key), 0.), rim = pow(1. - max(dot(-rd, n), 0.), 3.);
    float speck = layers(p * 9.);
    vec3 base = hit.y < 1.5 ? vec3(.93, .74, .3) * (.92 + .16 * speck) : hit.y < 2.5 ? vec3(.36, .2, .085) * (.55 + .9 * speck) : outer > 0. ? vec3(.36, .2, .085) * (.55 + .9 * speck) : vec3(.86, .66, .3);
    color = base * (vec3(1.5, 1.32, 1.02) * lamp + vec3(.17, .16, .15) + gas * max(-n.y + .3, 0.));
    if (hit.y < 1.5) {
      // Chair humide, un peu de lumière à travers.
      color += base * vec3(.5, .34, .1) * wrap * .7;
      color += vec3(1, .97, .9) * pow(max(dot(reflect(rd, n), key), 0.), 38.) * lamp * .9;
    }
    color += rim * vec3(.25, .3, .4) * .5;
  }
  show(color);
}
