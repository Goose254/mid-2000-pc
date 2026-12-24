#version 300 es
precision highp float;
// Taille de l'image, secondes et temps (de musique) depuis le début du tableau, coups de grosse caisse et de couteau.
uniform vec2 size;
uniform float time, beat, kick, snare;
// Bruit, et textes en pixels de la police DOS.
uniform sampler2D grain, words;
// Mot à écrire : colonne, ligne, largeur dans `words`.
uniform vec3 word;
out vec4 pixel;

const float PI = 3.14159265;

mat2 spin(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float rnd(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float rnd(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float soft(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  return textureLod(grain, (i + f * f * (3. - 2. * f) + .5) / 256., 0.).r;
}
float soft(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f *= f * (3. - 2. * f);
  vec2 g = textureLod(grain, (i.xy + vec2(37, 17) * i.z + f.xy + .5) / 256., 0.).rg;
  return mix(g.x, g.y, f.z);
}
float layers(vec2 p) { return .53 * soft(p) + .27 * soft(p * 2.03 + 7.) + .13 * soft(p * 4.1 + 3.) + .07 * soft(p * 8.2 + 11.); }
float layers(vec3 p) { return .57 * soft(p) + .28 * soft(p * 2.03 + 7.) + .15 * soft(p * 4.1 + 3.); }
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float box(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
float ink(vec2 p) { return texelFetch(words, ivec2(p), 0).a; }

// Coordonnées de l'écran : 1 en haut, et assez de largeur même sur un écran étroit.
vec2 screen() { return (2. * gl_FragCoord.xy - size) / min(size.y, size.x / 1.6); }
vec3 ray(vec2 uv, vec3 from, vec3 to, float zoom) {
  vec3 f = normalize(to - from), r = normalize(cross(f, vec3(0, 1, 0)));
  return normalize(uv.x * r + uv.y * cross(r, f) + zoom * f);
}
// Couleurs de 0 à 4 rangées sur huit bits.
void show(vec3 color) { pixel = vec4(sqrt(clamp(color, 0., 4.)) * .5, 1); }

// Mur de carreaux émaillés : chacun est un pixel du mot. `p` est en carreaux.
vec3 wall(vec2 p, out vec3 n) {
  vec2 cell = floor(p), f = fract(p) - .5;
  vec2 at = vec2(cell.x + floor(word.z * .5), 7. - cell.y);
  float blue = at.x >= 0. && at.x < word.z && at.y >= 0. && at.y < 16. ? step(.5, ink(vec2(word.x + at.x, word.y * 16. + at.y))) : 0.;
  float edge = max(abs(f.x), abs(f.y)), soften = fwidth(p.x) * .7;
  float joint = smoothstep(.45 - soften, .46 + soften, edge) * clamp(1.4 - soften * 3., 0., 1.);
  vec2 tilt = (vec2(rnd(cell), rnd(cell + 9.)) - .5) * .05 + f * smoothstep(.3, .47, edge) * .8;
  n = normalize(vec3(tilt * (1. - joint), 1));
  vec3 glaze = mix(vec3(.82, .84, .78), vec3(.03, .11, .42), blue) * (.9 + .2 * rnd(cell + 3.));
  return mix(glaze, vec3(.2, .18, .16), joint);
}
