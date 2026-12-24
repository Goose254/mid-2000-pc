// De la crème devant des barres de cuivre. Les barres viennent des vraies casseroles.
vec3 balls[7];

// Un tambour de barres qui tourne : la plus proche cache les autres.
vec3 copper(float y, float x, float crisp) {
  vec3 color = mix(vec3(.05, .012, .02), vec3(.16, .04, .03), .5 + .5 * y);
  float top = -2.;
  for (float i = 0.; i < 9.; i++) {
    float a = time * 1.25 + i * .43 + .35 * sin(time * .5 + x * .35), c = .92 * sin(a), z = cos(a), h = (y - c) / (.095 + .035 * z);
    if (abs(h) >= 1. || z < top) continue;
    top = z;
    float round0 = 1. - h * h, brushed = 1. + crisp * (.16 * soft(vec2(x * 1.5, y * 160.)) - .08);
    vec3 metal = mix(vec3(.1, .015, .005), vec3(1.05, .33, .1), round0) + crisp * vec3(2.1, 1.35, .9) * pow(max(1. - abs(h - .38) * 2.2, 0.), 4.);
    color = metal * brushed * (.55 + .45 * z) * (1. + .5 * kick);
  }
  return color;
}
float map(vec3 p) {
  float d = 9.;
  for (int i = 0; i < 7; i++) d = melt(d, length(p - balls[i]) - (i == 0 ? .62 + .1 * kick : .27 + .05 * float(i)), .55);
  // Le filet qu'on verse.
  vec2 thread = p.xz - balls[0].xz - .05 * vec2(sin(p.y * 4. + time * 5.), cos(p.y * 3. + time * 4.));
  float flow = length(thread) - .085 - .025 * sin(p.y * 7. + time * 16.);
  d = melt(d, max(flow, balls[0].y - p.y), .4);
  return d;
}
vec3 normal(vec3 p) {
  vec2 e = vec2(.002, -.002);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

void main() {
  vec2 uv = screen();
  for (int i = 0; i < 7; i++) {
    float k = float(i), a = time * (.75 + .08 * k) + k * 2.1;
    balls[i] = i == 0 ? vec3(.12 * sin(time), -.1 + .1 * sin(time * 1.7), 0) : vec3(cos(a) * (1.05 + .25 * sin(k)), -.05 + .85 * sin(a * 1.3 + k), .8 * sin(a));
  }
  float slide = .3 * sin(time * .35);
  vec3 ro = vec3(4.2 * sin(slide), .3, 4.2 * cos(slide)), rd = ray(uv, ro, vec3(0, .02, 0), 1.75);
  float t = 1.8, d;
  for (int i = 0; i < 80; i++) { d = map(ro + rd * t); if (d < .0012 * t || t > 7.) break; t += d * .85; }
  vec3 color = copper(uv.y, uv.x, 1.);
  if (d < .02) {
    vec3 p = ro + rd * t, n = normal(p), l = normalize(vec3(-.5, .85, .6)), r = reflect(rd, n);
    float wrap = clamp(.55 + .5 * dot(n, l), 0., 1.), thin = clamp(map(p - n * .28) * -3.2, 0., 1.), rim = pow(1. - max(dot(-rd, n), 0.), 4.);
    float hollow = clamp(.35 + map(p + n * .3) * 2.6, 0., 1.);
    vec3 cream = mix(vec3(1, .66, .36), vec3(1, .88, .66), thin) * (wrap * wrap * 1.45 + .14) * mix(vec3(.8, .46, .34), vec3(1), hollow);
    color = mix(cream, copper(r.y * .8, r.x * 2., 0.) * 1.4, .07 + .6 * rim);
    color += vec3(1.7, 1.55, 1.3) * pow(max(dot(r, l), 0.), 90.) + vec3(.5, .45, .4) * pow(max(dot(r, l), 0.), 12.) * .5;
  } else {
    // Ombre de la crème sur le cuivre.
    vec3 p = ro + rd * 5.2;
    color *= .55 + .45 * smoothstep(0., .8, map(vec3(p.x - .5, p.y + .55, 0)));
  }
  show(color);
}
