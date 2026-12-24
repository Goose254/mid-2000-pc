// Le torchon : une fois à plat, une fois essoré.
vec3 linen(vec2 p, float fine) {
  vec2 q = abs(fract(p) - .5);
  // Deux bandes rouges et un filet, dans les deux sens.
  vec2 band = smoothstep(.255, .245, abs(q - .2) * 2.2) + smoothstep(.018, .012, abs(q - .43));
  float red = band.x * .5 + band.y * .5;
  vec2 thread = sin(p * 2. * PI * 26.);
  float weave = 1. - fine * .16 * (.5 + .5 * thread.x * thread.y);
  return mix(vec3(.93, .89, .8), vec3(.72, .035, .045), min(red, 1.)) * weave;
}

void main() {
  vec2 uv = screen();
  // Rotozoom : le premier effet que tout le monde a programmé.
  float zoom = 1.15 + .75 * sin(time * .62) + .12 * kick;
  vec2 p = uv * spin(time * .42 + .5 * sin(time * .31)) * zoom + vec2(time * .32, sin(time * .4));
  vec2 wave = vec2(sin(p.y * 3.1 + time * 2.6), cos(p.x * 2.7 - time * 2.1));
  p += .05 * wave;
  vec3 color = linen(p, smoothstep(2., .6, zoom));
  color *= .62 + .3 * wave.x * wave.y + .2 * sin(p.x * 3. + p.y * 2. - time * 2.);
  color *= vec3(1.05, .96, .84);

  // Le même, essoré : quatre faces qui se vrillent.
  float x = uv.x - .1 * sin(time * .9 + uv.y), wide = .4 * (1. - .2 * kick * sin(uv.y * 5. + time * 3.)) - .05 * cos(uv.y * 2.4);
  float a = time * 1.3 + uv.y * (1.5 + 1.3 * sin(time * .7)) + .5 * sin(uv.y * 2. - time * 2.);
  color *= .45 + .55 * smoothstep(wide * .95, wide * 1.75, abs(x + .1 + .06 * uv.y));
  for (float i = 0.; i < 4.; i++) {
    float left = wide * sin(a + i * PI * .5), right = wide * sin(a + (i + 1.) * PI * .5);
    if (right <= left || x < left || x > right) continue;
    float u = (x - left) / (right - left), face = (right - left) / wide / 1.414;
    vec2 q = vec2(u * .5 + i * .5, uv.y * .55 + time * .25 + .12 * u);
    // Plis en biais, là où ça serre.
    float fold = sin((u * 1.2 + uv.y * 4.2) * PI * 2. + i * 2.) * .5 + .5, edge = 4. * u * (1. - u);
    color = linen(q, 1.) * (.2 + .95 * face * (.65 + .35 * u)) * (.6 + .5 * fold) * (.55 + .45 * smoothstep(0., .35, edge));
    color += vec3(.8, .78, .7) * pow(fold, 8.) * face * .22;
  }
  // Il goutte.
  for (float i = 0.; i < 9.; i++) {
    float fall = fract(time * .55 + rnd(i) + .13 * i), y = .7 - 2.2 * fall * fall, side = (rnd(i + 20. + floor(time * .55 + rnd(i) + .13 * i)) - .5) * .7;
    vec2 q = uv - vec2(side, y);
    q.y *= q.y > 0. ? .55 : 1.;
    float d = length(q) - .017;
    if (d < 0.) color = mix(color, vec3(.75, .9, 1.1), .75) + vec3(1.2) * smoothstep(-.006, -.014, length(q - vec2(-.005, .007)) - .012);
  }
  show(color * 1.25);
}
