"""Makes the 2 font files of this theme from cell.json and stick.json.

In cell.json, each letter is a picture of dots. In stick.json, each letter is some lines. Each line
is a sequence of points, and each point is a column and a row. Row 0 is the top of a capital letter.

Command: python3 themes/9845c/source/make-fonts.py
"""
import json
import math
import struct
import unicodedata
import zlib
from pathlib import Path

HERE = Path(__file__).parent
CELL = json.loads((HERE / 'cell.json').read_text())
STICK = json.loads((HERE / 'stick.json').read_text())
LETTERS_WITH_MARKS = [*range(0xC0, 0x250), *range(0x1E00, 0x1F00)]


# The font file

def padded(data):
    return data + b'\0' * (-len(data) % 4)


def checksum(data):
    data = padded(data)
    return sum(struct.unpack(f'>{len(data) // 4}I', data)) % 2**32


def glyph(contours):
    points = [point for contour in contours for point in contour]
    if not points:
        return b'', 0
    xs, ys = zip(*points)
    ends, last = [], -1
    for contour in contours:
        last += len(contour)
        ends.append(last)
    data = struct.pack('>5h', len(contours), min(xs), min(ys), max(xs), max(ys))
    data += b''.join(struct.pack('>H', end) for end in ends) + b'\0\0'
    # The first flag tells the software that the contours can be on top of each other.
    data += b'\x41' + b'\1' * (len(points) - 1)
    for values in (xs, ys):
        previous = 0
        for value in values:
            data += struct.pack('>h', value - previous)
            previous = value
    return padded(data), min(xs)


def character_table(codes):
    segments = []
    for index, code in enumerate(codes, 1):
        if segments and segments[-1][1] == code - 1:
            segments[-1][1] = code
        else:
            segments.append([code, code, index])
    segments.append([0xFFFF, 0xFFFF, 0])
    count = len(segments)
    power = int(math.log2(count))
    search = 2 * 2**power
    part = struct.pack('>4H', count * 2, search, power, count * 2 - search)
    part += b''.join(struct.pack('>H', end) for _, end, _ in segments) + b'\0\0'
    part += b''.join(struct.pack('>H', start) for start, _, _ in segments)
    part += b''.join(struct.pack('>H', (index - start) % 65536) for start, _, index in segments)
    part += b'\0\0' * count
    return struct.pack('>4HI', 0, 1, 3, 1, 12) + struct.pack('>3H', 4, len(part) + 6, 0) + part


def name_table(name):
    texts = {1: name, 2: 'Regular', 3: f'{name} 1.0', 4: name, 5: 'Version 1.0', 6: name.replace(' ', '')}
    storage, rows = b'', b''
    for number, text in texts.items():
        data = text.encode('utf-16-be')
        rows += struct.pack('>6H', 3, 1, 0x409, number, len(data), len(storage))
        storage += data
    return struct.pack('>3H', 0, len(texts), 6 + len(rows)) + rows + storage


def write_font(path, name, unit, width, top, bottom, capital, glyphs):
    """`glyphs` gives the contours of each character. All dimensions are in parts of `unit`."""
    codes = sorted(ord(character) for character in glyphs)
    contours = [glyphs['0']] + [glyphs[chr(code)] for code in codes]
    outlines, locations, metrics = b'', [0], b''
    for shape in contours:
        data, left = glyph(shape) if shape else (b'', 0)
        outlines += data
        locations.append(len(outlines))
        metrics += struct.pack('>Hh', width, left)
    most_points = max(sum(len(contour) for contour in shape) for shape in contours)
    most_contours = max(len(shape) for shape in contours)
    first, last = codes[0], min(codes[-1], 0xFFFF)
    date = 3880000000
    tables = {
        'head': struct.pack('>4I2H2q4h2H3h', 0x10000, 0x10000, 0, 0x5F0F3CF5, 3, unit, date, date, 0, bottom, width, top, 0, 8, 2, 1, 0),
        'hhea': struct.pack('>I3hH3h3h4hhH', 0x10000, top, bottom, 0, width, 0, 0, width, 1, 0, 0, 0, 0, 0, 0, 0, len(contours)),
        'maxp': struct.pack('>I14H', 0x10000, len(contours), most_points, most_contours, 0, 0, 2, *[0] * 8),
        'OS/2': struct.pack('>HhHHH', 4, width, 400, 5, 0) + struct.pack('>10h', *[unit // 2] * 2, 0, unit // 10, *[unit // 2] * 2, 0, unit // 4, unit // 15, unit // 3)
        + struct.pack('>h', 0) + bytes([2, 0, 5, 9, 0, 0, 0, 0, 0, 0]) + struct.pack('>4I', 1, 0, 0, 0) + b'NONE'
        + struct.pack('>3H', 0x40 | 0x80, first, last) + struct.pack('>3h2H', top, bottom, 0, top, -bottom)
        + struct.pack('>2I', 1, 0) + struct.pack('>2h3H', capital, capital, 0, 32, 0),
        'hmtx': metrics,
        'cmap': character_table(codes),
        'loca': b''.join(struct.pack('>I', location) for location in locations),
        'glyf': outlines,
        'name': name_table(name),
        'post': struct.pack('>2I2h5I', 0x30000, 0, -unit // 6, unit // 15, 1, 0, 0, 0, 0),
    }
    count = len(tables)
    power = int(math.log2(count))
    head = struct.pack('>I4H', 0x10000, count, 16 * 2**power, power, 16 * (count - 2**power))
    location, directory = 12 + 16 * count, b''
    for tag in sorted(tables):
        directory += tag.encode() + struct.pack('>3I', checksum(tables[tag]), location, len(tables[tag]))
        location += len(padded(tables[tag]))
    plain = head + directory + b''.join(padded(tables[tag]) for tag in sorted(tables))
    adjustment = (0xB1B0AFBA - checksum(plain)) % 2**32
    checksums = {tag: checksum(data) for tag, data in tables.items()}
    tables['head'] = tables['head'][:8] + struct.pack('>I', adjustment) + tables['head'][12:]
    location, directory, body = 44 + 20 * count, b'', b''
    for tag in sorted(tables):
        data = min(zlib.compress(tables[tag], 9), tables[tag], key=len)
        directory += tag.encode() + struct.pack('>4I', location + len(body), len(data), len(tables[tag]), checksums[tag])
        body += padded(data)
    size = location + len(body)
    start = b'wOFF' + struct.pack('>2I2HI2H5I', 0x10000, size, count, 0, len(plain), 1, 0, 0, 0, 0, 0, 0)
    path.write_bytes(start + directory + body)
    print(f'{path.name}: {len(glyphs)} characters, {size} bytes')


# The font with dots: 7 x 9 dots in a cell of 9 x 15 dots

def picture(top, *lines):
    return {(column, top + row) for row, line in enumerate(lines) for column, dot in enumerate(line) if dot == '#'}


# The last line of a mark is the one near the letter.
MARKS_ABOVE = {
    '́': ['....#..', '...#...'], '̀': ['..#....', '...#...'], '̂': ['...#...', '..#.#..'],
    '̌': ['..#.#..', '...#...'], '̃': ['..##..#', '.#..##.'], '̈': ['..#.#..'],
    '̆': ['.#...#.', '..###..'], '̄': ['.#####.'], '̇': ['...#...'],
    '̊': ['...#...', '..#.#..', '...#...'], '̋': ['..#..#.', '.#..#..'],
}
MARKS_BELOW = {
    '̧': picture(9, '...#...', '....#..', '..##...'), '̦': picture(10, '...#...', '..#....'),
    '̨': picture(9, '....#..', '....##.'),
}


def cell_letters():
    letters = {character: picture(0, *lines) for character, lines in CELL.items()}
    without_dot = {letter: {dot for dot in letters[letter] if dot[1] >= 2} for letter in 'ij'}
    letters.update({
        'ı': without_dot['i'], 'ȷ': without_dot['j'],
        'ø': picture(2, '.#####.', '#....##', '#...#.#', '#..#..#', '#.#...#', '##....#', '.#####.'),
        'Ø': picture(0, '..###.#', '.#...#.', '#...#.#', '#...#.#', '#..#..#', '#.#...#', '#.#...#', '.#...#.', '#.###..'),
        'ł': letters['l'] | {(4, 3), (2, 5)}, 'Ł': letters['L'] | {(2, 3), (1, 4)},
        'đ': letters['d'] | picture(1, '...####'),
        'Đ': letters['D'] | picture(4, '####...'), 'Ð': letters['D'] | picture(4, '####...'),
        'ð': picture(0, '..#..#.', '...##..', '..#..#.', '.####.#', '#....##', '#.....#', '#.....#', '#.....#', '.#####.'),
        'æ': picture(2, '.##.##.', '...#..#', '...#..#', '.######', '#..#...', '#..#..#', '.##.##.'),
        'Æ': picture(0, '..#####', '.#.#...', '#..#...', '#..#...', '######.', '#..#...', '#..#...', '#..#...', '#..####'),
        'ß': picture(0, '.####..', '#....#.', '#....#.', '#...#..', '#.##...', '#...##.', '#.....#', '#.....#', '#.####.'),
        'þ': picture(0, '#......', '#......') | letters['p'],
        'Þ': picture(0, '#......', '#......', '######.', '#.....#', '#.....#', '#.....#', '######.', '#......', '#......'),
        '–': picture(5, '.#####.'), '−': picture(5, '.#####.'), '—': picture(5, '#######'),
        '’': letters["'"], '‘': letters['`'], '“': letters['"'], '”': letters['"'], ' ': set(), ' ': set(),
    })
    for character in map(chr, LETTERS_WITH_MARKS):
        base, *marks = unicodedata.normalize('NFD', character)
        if character in letters or base not in letters or not marks or any(mark not in MARKS_ABOVE and mark not in MARKS_BELOW for mark in marks):
            continue
        above = [mark for mark in marks if mark in MARKS_ABOVE]
        dots = set(without_dot.get(base, letters[base]) if above else letters[base])
        if above:
            top = min(row for _, row in dots)
            # There is one empty row between a small letter and its mark.
            low = top - 2 if top else -2
            for mark in above:
                lines = MARKS_ABOVE[mark]
                if mark == '̊' and top == 0:
                    low = -1
                dots |= picture(low - len(lines) + 1, *lines)
                low -= len(lines) + (1 if len(above) > 1 and len(lines) == 1 else 0)
        for mark in marks:
            dots |= MARKS_BELOW.get(mark, set())
        if min(row for _, row in dots) >= -3:
            letters[character] = {(column, row) for column, row in dots if row <= 11}
    return letters


def cell_contours(dots, size):
    """Joins the dots, because a space between 2 dots can become visible on a screen."""
    dots = {(column + 1, 8 - row) for column, row in dots}
    edges = {}
    for x, y in dots:
        sides = (((x, y), (x, y + 1), (x - 1, y)), ((x, y + 1), (x + 1, y + 1), (x, y + 1)),
                 ((x + 1, y + 1), (x + 1, y), (x + 1, y)), ((x + 1, y), (x, y), (x, y - 1)))
        for start, end, neighbor in sides:
            if neighbor not in dots:
                edges.setdefault(start, []).append(end)
    contours = []
    while edges:
        first = point = min(edges)
        loop, direction = [], None
        while not loop or point != first:
            ends = edges[point]
            if len(ends) > 1 and direction:
                ends.sort(key=lambda end: direction[0] * (end[1] - point[1]) - direction[1] * (end[0] - point[0]))
            end = ends.pop(0)
            if not ends:
                del edges[point]
            loop.append(point)
            direction = (end[0] - point[0], end[1] - point[1])
            point = end
        corners = [loop[i] for i in range(len(loop)) if (loop[i][0] - loop[i - 1][0]) * (loop[(i + 1) % len(loop)][1] - loop[i][1]) != (loop[i][1] - loop[i - 1][1]) * (loop[(i + 1) % len(loop)][0] - loop[i][0])]
        contours.append([(x * size, y * size) for x, y in corners])
    return contours


# The font with lines: 4 x 6 squares in a cell of 6 squares

STICK_MARKS = {
    '́': ['1.6-1 2.6-2'], '̀': ['1.4-2 2.4-1'], '̂': ['1-1 2-2 3-1'], '̌': ['1-2 2-1 3-2'],
    '̃': ['.8-1 1.5-1.7 2.5-1.1 3.2-1.8'], '̈': ['1-1.4 1-1.5', '3-1.4 3-1.5'], '̆': ['1-2 1.5-1.2 2.5-1.2 3-2'],
    '̄': ['.8-1.4 3.2-1.4'], '̇': ['2-1.4 2-1.5'], '̊': ['2-.6 1.3-1.3 2-2 2.7-1.3 2-.6'],
    '̋': ['1-1 1.8-2', '2.4-1 3.2-2'], '̧': ['2 6 2 6.8 1.2 7.4'], '̦': ['2 6.6 1.6 7.4'], '̨': ['3 6 2.6 6.8 3.4 7.2'],
}


def numbers(text):
    """"1.6-1" contains 2 numbers: 1.6 and -1."""
    values = [float(part) for part in text.replace('-', ' -').split()]
    return list(zip(values[::2], values[1::2]))


def stick_letters():
    letters = {character: [[(int(line[i]), int(line[i + 1])) for i in range(0, len(line), 2)] for line in text.split()] for character, text in STICK.items()}
    letters.update({'Ø': [*letters['O'], [(0, 6), (4, 0)]], 'Ł': [*letters['L'], [(0, 4), (2, 2)]], 'Đ': [*letters['D'], [(-.6, 3), (1.6, 3)]],
                    'Æ': [[(0, 6), (2, 0), (4, 0)], [(2, 0), (2, 6), (4, 6)], [(.8, 3.6), (2, 3.6)], [(2, 3), (3.6, 3)]],
                    '–': letters['-'], '−': letters['-'], '—': letters['-'], '’': letters["'"], '‘': letters["'"], ' ': [], ' ': []})
    letters['Ð'] = letters['Đ']
    for character in map(chr, LETTERS_WITH_MARKS):
        base, *marks = unicodedata.normalize('NFD', character)
        if marks and base in letters and character not in letters and all(mark in STICK_MARKS for mark in marks):
            letters[character] = [*letters[base], *(numbers(line) for mark in marks for line in STICK_MARKS[mark])]
    # The titles use only capital letters.
    for character in [*letters]:
        small = character.lower()
        if len(small) == 1:
            letters.setdefault(small, letters[character])
    return letters


def stick_contours(lines, size, width):
    """Each part of a line is one rectangle with round ends."""
    contours = []
    for line in lines:
        points = [((x + 1) * size, (6 - y) * size) for x, y in line]
        for (x1, y1), (x2, y2) in zip(points, points[1:]):
            angle = math.atan2(y2 - y1, x2 - x1)
            # The contour must go clockwise.
            ends = [(x2, y2, angle + math.pi / 2 - i * math.pi / 4) for i in range(5)]
            ends += [(x1, y1, angle - math.pi / 2 - i * math.pi / 4) for i in range(5)]
            contours.append([(round(x + math.cos(a) * width / 2), round(y + math.sin(a) * width / 2)) for x, y, a in ends])
    return contours


write_font(HERE.parent / 'cell.woff', 'Cell 7x9', unit=1500, width=900, top=1200, bottom=-300, capital=900,
           glyphs={character: cell_contours(dots, 100) for character, dots in cell_letters().items()})
write_font(HERE.parent / 'stick.woff', 'Stick', unit=1000, width=600, top=800, bottom=-200, capital=600,
           glyphs={character: stick_contours(lines, 100, 28) for character, lines in stick_letters().items()})
