"""Halo des points lumineux et grain leger : ce qu'une optique et un capteur ajoutent."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
rng = np.random.default_rng(1)
def finish(im, k=1.):
    a = (np.asarray(im, np.float32) / 255) ** 2.2; s = im.width / 1920
    hot = np.clip(a - .62, 0, None); h = hot[::4, ::4]
    b = sum(gaussian_filter(h, (g * s / 4, g * s / 4, 0)) * w for g, w in ((9, .30), (38, .22)))
    b = np.asarray(np.stack([np.asarray(Image.fromarray(b[..., c]).resize(im.size, Image.BILINEAR)) for c in range(3)], -1))
    o = (a + b * k) ** (1 / 2.2); g = gaussian_filter(rng.standard_normal(a.shape[:2]).astype(np.float32), .55)[..., None]
    o = o + g * .0085 * (1 - .5 * o); return Image.fromarray((o.clip(0, 1) * 255 + .5).astype('uint8'))
