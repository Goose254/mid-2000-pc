// Garde ce qui brille et l'étale, dans un sens puis dans l'autre.
uniform sampler2D source;
uniform vec2 along;
uniform float floor0;
void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec3 sum = vec3(0);
  float total = 0.;
  for (float i = -7.; i < 8.; i++) {
    float w = exp(-i * i * .045);
    vec3 c = texture(source, uv + along * i).rgb * 2.;
    c *= c;
    sum += max(c - floor0, 0.) * w;
    total += w;
  }
  show(sum / total);
}
