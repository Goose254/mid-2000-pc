"""Personnages de Microsoft Agent (`.acs`) : le chien et le magicien de la recherche."""
import json
import struct

from PIL import Image


class Reader:
    def __init__(self, data, offset=0):
        self.data, self.offset = data, offset

    def take(self, layout):
        values = struct.unpack_from('<' + layout, self.data, self.offset)
        self.offset += struct.calcsize('<' + layout)
        return values if len(values) > 1 else values[0]

    def skip(self, count):
        self.offset += count

    def bytes(self, count):
        self.offset += count
        return self.data[self.offset - count:self.offset]

    def text(self):
        length = self.take('I')
        value = self.bytes(length * 2).decode('utf-16le') if length else ''
        self.skip(2 if length else 0)
        return value


def unpack(data, size):
    """Décompresse une image : des octets tels quels, et des copies d'octets déjà lus."""
    stream, position, out = int.from_bytes(data[1:], 'little'), 0, bytearray()

    def bits(count):
        nonlocal position
        value = (stream >> position) & ((1 << count) - 1)
        position += count
        return value

    def ones(limit):
        count = 0
        while count < limit and bits(1):
            count += 1
        return count

    # `stream` est un seul grand nombre : on le raccourcit pour que les décalages restent rapides.
    while len(out) < size:
        if position > 4096:
            stream, position = stream >> position, 0
        if not bits(1):
            out.append(bits(8))
            continue
        kind = ones(3)
        distance = bits((6, 9, 12, 20)[kind])
        if kind == 3 and distance == 0xFFFFF:
            break
        distance += (1, 65, 577, 4673)[kind]
        extra = ones(12)  # Un zéro les termine toujours.
        length = 2 + (kind == 3) + (1 << extra) - 1 + bits(extra)
        for _ in range(length):
            out.append(out[-distance])
    return bytes(out)


class Character:
    def __init__(self, path):
        self.data = path.read_bytes()
        head = Reader(self.data)
        if head.take('I') != 0xABCDABC3:
            raise ValueError(f'{path} : pas un personnage de Microsoft Agent')
        info, animations, images = head.take('II')[0], head.take('II')[0], head.take('II')[0]
        self._info(Reader(self.data, info))
        listing = Reader(self.data, images)
        self.images = [listing.take('III')[0] for _ in range(listing.take('I'))]
        listing = Reader(self.data, animations)
        self.animations = {}
        for _ in range(listing.take('I')):
            name = listing.text()
            self.animations[name] = listing.take('II')[0]

    def _info(self, info):
        info.skip(4 + 8 + 16)
        self.width, self.height, self.transparent, flags = info.take('HHBI')
        info.skip(4)
        if flags & 0x20:
            info.skip(16 + 16 + 4 + 2)
            if info.take('B'):
                info.skip(2)
                info.text()
                info.skip(4)
                info.text()
        if flags & 0x200:
            info.skip(2 + 12)
            info.text()
            info.skip(4 + 4 + 1 + 1)
        colors = [info.take('BBBB') for _ in range(info.take('I'))]
        self.palette = [(r, g, b, 0 if i == self.transparent else 255) for i, (b, g, r, _) in enumerate(colors)]

    def image(self, index):
        source = Reader(self.data, self.images[index])
        source.skip(1)
        width, height, packed, size = source.take('HHBI')
        stride = (width + 3) & ~3
        pixels = source.bytes(size)
        if packed:
            pixels = unpack(pixels, stride * height)
        image = Image.new('RGBA', (width, height))
        image.putdata([self.palette[pixels[(height - 1 - y) * stride + x]] for y in range(height) for x in range(width)])
        return image

    def animation(self, name):
        """[(image, durée en centièmes de seconde), …]"""
        source, frames = Reader(self.data, self.animations[name]), []
        source.text()
        source.skip(1)
        source.text()
        for _ in range(source.take('H')):
            layers = [source.take('Ihh') for _ in range(source.take('H'))]
            _, duration, _ = source.take('HHh')
            source.skip(4 * source.take('B'))
            for _ in range(source.take('B')):
                source.skip(1 + 1 + 2)
                source.skip(1)
                has_region = source.take('B')
                source.skip(2 + 2 + 2 + 2)
                if has_region:
                    source.skip(source.take('I'))
            picture = Image.new('RGBA', (self.width, self.height))
            for index, x, y in reversed(layers):
                picture.alpha_composite(self.image(index), (max(x, 0), max(y, 0)))
            frames.append((picture, duration))
        return frames


# Pour chacun : son arrivée, la recherche, le succès, le clic, puis ses passe-temps.
CHARACTERS = {
    'dog': ('rover', 'Show', 'Searching', 'CharacterSucceeds', 'ClickedOn', ('Idle', 'LookUp', 'LookUpLeft', 'GetAttentionMinor')),
    'wizard': ('merlin', 'Show', 'Searching', 'Congratulate_2', 'DoMagic2', ('Idle1_1', 'Idle1_2', 'Idle1_3', 'Idle1_4', 'Idle2_1', 'Idle2_2', 'Idle3_1', 'Idle3_2')),
    'courtney': ('courtney', 'Show', 'Searching', 'CharacterSucceeds', 'ClickedOn', ('Idle (1)', 'Idle (2)', 'Idle (3)', 'GetAttentionMinor')),
    'earl': ('earl', 'Show', 'Searching', 'CharacterSucceeds', 'ClickedOn', ('Idle', 'Idle (2)', 'Idle (3)', 'Idle (4)')),
}
COLUMNS = 16


def build_characters(kit):
    """Une planche d'images par personnage, et ses animations : image, durée, image, durée…"""
    for ours, (name, show, searching, found, click, pastimes) in CHARACTERS.items():
        character = Character(kit.disc.file(f'{name}.acs'))
        numbers, pictures = {}, []

        def play(animation):
            frames = []
            for picture, duration in character.animation(animation):
                key = picture.tobytes()
                if duration:
                    if key not in numbers:
                        numbers[key] = len(pictures)
                        pictures.append(picture)
                    frames += [numbers[key], duration]
            return frames

        data = {'width': character.width, 'height': character.height, 'columns': COLUMNS}
        data |= {'rest': play('RestPose'), 'show': play(show), 'searching': play(searching), 'found': play(found), 'click': play(click)}
        data['pastimes'] = [play(pastime) for pastime in pastimes]
        sheet = Image.new('RGBA', (COLUMNS * character.width, -(-len(pictures) // COLUMNS) * character.height))
        for i, picture in enumerate(pictures):
            sheet.paste(picture, (i % COLUMNS * character.width, i // COLUMNS * character.height))
        out = kit.assets / 'characters'
        # 255 couleurs et la transparence : la palette du fichier.
        kit.write(out / f'{ours}.png', kit.png(sheet, palette=True))
        (out / f'{ours}.json').write_text(json.dumps(data, separators=(',', ':')) + '\n', encoding='utf-8')
