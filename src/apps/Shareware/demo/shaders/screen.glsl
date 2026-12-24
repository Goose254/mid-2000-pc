// L'image finale : le tableau, sa lueur, le texte qui défile et le reste.
uniform sampler2D source, glow;
uniform float flash, fade, scroll, scrollEnd, fall, cheese, clock;
// Mots posés à l'écran : place dans `words` (colonne, ligne, largeur), puis x, y, hauteur, présence.
uniform vec3 labels[4];
uniform vec4 places[4];
uniform vec2 shake;
const float LINE = 1008.;

// Encre du texte défilant à la colonne `x` (en pixels de texte), à la hauteur `y` depuis le haut.
float strip(float x, float y) {
  if (x < 0. || x >= scrollEnd || y < 0. || y >= 16.) return 0.;
  return ink(vec2(mod(x, LINE), floor(x / LINE) * 16. + y));
}
float labelInk(int i, vec2 p) {
  if (p.x < 0. || p.x >= labels[i].z || p.y < 0. || p.y >= 16.) return 0.;
  return ink(vec2(labels[i].x + p.x, labels[i].y * 16. + p.y));
}
vec3 gold(float y) {
  vec3 c = mix(vec3(1, .98, .85), vec3(1, .8, .3), smoothstep(2., 7., y));
  return mix(c, vec3(.93, .4, .06), smoothstep(7., 13., y));
}

void main() {
  vec2 uv = gl_FragCoord.xy / size, q = uv + shake;
  vec3 color = texture(source, q).rgb * 2.;
  color *= color;
  vec3 halo = texture(glow, q).rgb * 2.;
  color += halo * halo * .55;
  // Du linéaire vers l'écran, sans brûler les blancs.
  color = color * (1. + color * .09) / (1. + color * .62);
  color = pow(color, vec3(.4545)) * 1.06;
  vec2 v = uv - .5;
  color *= 1. - dot(v, v) * .55;
  color += (rnd(gl_FragCoord.xy + fract(clock) * 100.) - .5) * .025;
  color *= 1. - fade;

  // Taille d'un pixel de texte : la hauteur de l'écran en compte 118.
  float dot0 = max(floor(size.y / 118.), 1.);
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / dot0;
  float columns = size.x / dot0, lines = size.y / dot0;
  if (scrollEnd > 0.) {
    float x = floor(p.x + scroll - columns), base = lines - 30.;
    // Le « NON » fait tomber les lettres, chacune à son rythme.
    float lift = floor(7. * sin(x * .045 + clock * 3.2) + fall * fall * (120. + 260. * rnd(floor(x / 9.))) + .5);
    float y = floor(p.y - base - lift);
    float under = max(strip(x - 2., y - 2.), strip(x - 1., y - 1.));
    float rim = max(max(strip(x - 1., y), strip(x + 1., y)), max(strip(x, y - 1.), strip(x, y + 1.)));
    color = mix(color, vec3(0), under * .55);
    color = mix(color, vec3(.12, .03, .01), rim);
    color = mix(color, gold(y), strip(x, y));
  }
  for (int i = 0; i < 4; i++) {
    if (places[i].w <= 0.) continue;
    // `places` : milieu du mot, de 0 à 1, et hauteur de ses pixels en pixels de texte.
    float half0 = labels[i].z * places[i].z * .5 + 3., middle = clamp(places[i].x * columns, half0, max(half0, columns - half0));
    vec2 at = floor((p - vec2(middle, places[i].y * lines)) / places[i].z + vec2(labels[i].z * .5, 8.));
    float near = max(max(labelInk(i, at - vec2(1, 0)), labelInk(i, at + vec2(1, 0))), max(labelInk(i, at - vec2(0, 1)), labelInk(i, at + vec2(0, 1))));
    color = mix(color, vec3(0), max(labelInk(i, at - vec2(2)), labelInk(i, at - 1.)) * .55 * places[i].w);
    color = mix(color, vec3(.12, .03, .01), near * places[i].w);
    color = mix(color, gold(at.y), labelInk(i, at) * places[i].w);
  }
  // Touche F : une pluie de gruyère râpé. Personne n'en a demandé.
  if (cheese < 3.5) {
    vec2 s = (2. * gl_FragCoord.xy - size) / size.y;
    for (float i = 0.; i < 80.; i++) {
      float late = rnd(i) * 1.3, age = cheese - late;
      if (age < 0.) continue;
      vec2 c = vec2((rnd(i + 50.) * 2. - 1.) * size.x / size.y, 1.2 - age * (1.1 + rnd(i + 9.)) - .5 * age * age);
      vec2 k = (s - c) * spin(i * 2.4 + age * (3. + 4. * rnd(i + 3.)) * (rnd(i + 7.) > .5 ? 1. : -1.));
      // Des brins fins, à peine courbés.
      float reach = .045 + .05 * rnd(i + 30.);
      k.y += k.x * k.x * (1.5 + 3. * rnd(i + 14.)) + .003 * sin(k.x * 60. + i);
      k.x -= clamp(k.x, -reach, reach);
      float d = length(k) - .0062;
      if (d < .002) color = mix(vec3(.55, .3, .05), mix(vec3(1, .8, .36), vec3(1, .95, .72), smoothstep(-.002, .004, k.y)), smoothstep(.0015, -.0015, d));
    }
  }
  pixel = vec4(mix(color, vec3(1, .95, .85), flash), 1);
}
