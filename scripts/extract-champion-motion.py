"""Build transparent atlases from the three collections of official TRIBO videos."""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

source = Path(sys.argv[1])
output = Path(sys.argv[2])
output.mkdir(parents=True, exist_ok=True)
only_fury = '--fury-only' in sys.argv[3:]
only_archer = '--archer-only' in sys.argv[3:]
champions = {
    'arqueiro-f': ('ARQUEIRA MOVIMENTO.mp4', 'arqueira parada respeirando.mp4', 'right'),
    'arqueiro': ('arqueiro MOVIMENTO.mp4', 'arqueiro parado.mp4', 'right'),
    'guerreiro-f': ('MOVIMENTOguerreira.mp4', 'guerreira parada.mp4', 'left'),
    'guerreiro': ('MOVIMENTO guerreiro.mp4', 'guerreiro parado respirando.mp4', 'left'),
    'maga-feminina': ('maga MOVIMENTO.mp4', 'maga parada certo.mp4', 'right'),
    'mago-masculino': ('mago MOVIMENTO.mp4', 'mago parado.mp4', 'right'),
}
effects = {'guerreiro': ('FURIA GUERREIRO E GUERREIRA.mp4', 3.3),
           'arqueiro': ('furia flecha.mp4', 2.8), 'mago': ('bola de fogo.mp4', 1.2)}

def frames(path, start, count, rate):
    # Preserve aspect ratio before extracting each pose.
    info = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
        'stream=width,height', '-of', 'json', path]))['streams'][0]
    width, height = info['width'], info['height']
    fit = min(1, 720 / width, 540 / height)
    width, height = round(width * fit), round(height * fit)
    data = subprocess.check_output(['ffmpeg', '-v', 'error', '-ss', str(start), '-i', path,
        '-vf', f'fps={rate},scale={width}:{height}', '-frames:v', str(count), '-threads', '1',
        '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'])
    return np.frombuffer(data, np.uint8).reshape((-1, height, width, 3))

def key(rgb, effect=False):
    value = rgb.astype(np.int16)
    r, g, b = np.moveaxis(value, -1, 0)
    dominance = g - np.maximum(r, b)
    if effect:
        return fury_key(value, dominance)
    green = (dominance > 23) & (g > 58) & (g > np.maximum(r, b) * 1.19)
    opacity = np.where(green, 0, 255).astype(np.uint8)
    components, _ = ndimage.label(opacity > 0)
    sizes = np.bincount(components.ravel())
    sizes[0] = 0
    main = np.argmax(sizes)
    if not sizes[main]:
        raise ValueError('Empty pose after chroma key')
    opacity[components != main] = 0
    value[..., 1] = np.minimum(g, np.maximum(r, b) + 20)
    return Image.fromarray(np.dstack((value.astype(np.uint8), opacity)))

def fury_key(rgb, green_dominance):
    # Feather mixed chroma at the silhouette, retaining cyan lightning and golden sparks.
    opacity = np.clip((24 - green_dominance) / 18, 0, 1)
    dark = np.max(rgb, axis=-1) <= 26
    seed = np.zeros_like(dark)
    seed[0], seed[-1], seed[:, 0], seed[:, -1] = dark[0], dark[-1], dark[:, 0], dark[:, -1]
    opacity[ndimage.binary_propagation(seed, mask=dark)] = 0
    rgb[..., 1] -= np.maximum(0, green_dominance - 2)

    # The camera cuts off projectiles and explosions at the source frame edges.
    # Feather that rectangular crop before resampling it into the atlas.
    height, width = opacity.shape
    y, x = np.ogrid[:height, :width]
    edge = np.minimum(np.minimum(x / (width * .065), (width - 1 - x) / (width * .065)),
                      np.minimum(y / (height * .075), (height - 1 - y) / (height * .045)))
    edge = np.clip(edge, 0, 1)
    mask = np.uint8(np.around(255 * opacity * edge * edge * (3 - 2 * edge)))
    rgb[mask == 0] = 0
    return Image.fromarray(np.dstack((rgb.astype(np.uint8), mask)))

def archer_key(rgb, screen):
    # The cloak is green too. Measure distance from the actual screen color.
    value = rgb.astype(np.float32)
    distance = np.linalg.norm(value - screen, axis=2)
    alpha = np.clip((distance - 26) / 54, 0, 1)
    components, _ = ndimage.label(alpha > .15)
    sizes = np.bincount(components.ravel())
    sizes[0] = 0
    main = np.argmax(sizes)
    if not sizes[main]:
        raise ValueError('Empty archer pose after chroma key')
    alpha[np.logical_not(ndimage.binary_dilation(components == main))] = 0
    # Undo green spill only on pixels mixed with the backdrop.
    edge = alpha[..., None]
    value = np.clip((value - (1 - edge) * screen) / np.maximum(edge, .1), 0, 255)
    value[alpha == 0] = 0
    return Image.fromarray(np.dstack((value, alpha * 255)).astype(np.uint8))

def middle(rgb, index, solo, archer):
    if solo:
        # The female archer switches views sequentially in one column.
        cuts = (.05, .67)
    else:
        # The center view uses a narrower strip so adjacent weapons are excluded.
        cuts = [(0, .315), (.315, .61), (.61, 1)][index]
    width = rgb.shape[1]
    crop = rgb[:, int(cuts[0]*width):int(cuts[1]*width)]
    if archer:
        screen = np.median(np.concatenate((rgb[:10].reshape(-1, 3), rgb[-10:].reshape(-1, 3))), axis=0)
        pose = archer_key(crop, screen)
    else:
        pose = key(crop)
    return pose.crop(pose.getbbox())

def sheet(images, path, width, height, body, anchor):
    columns = 6
    canvas = Image.new('RGBA', (columns * width, ((len(images) + columns - 1)//columns) * height))
    for frame, image in enumerate(images):
        scale = min((width - 4) / image.width, body / image.height)
        image = image.resize((round(image.width*scale), round(image.height*scale)), Image.Resampling.LANCZOS)
        canvas.paste(image, (frame%columns*width+(width-image.width)//2, frame//columns*height+anchor-image.height))
    canvas.save(path, optimize=True)

manifest = json.loads((output / 'manifest.json').read_text()) if only_fury or only_archer else {'poses': {}, 'effects': {}}
for hero, (run, idle, profile) in ({} if only_fury else champions).items():
    if only_archer and hero != 'arqueiro-f':
        continue
    for state, name in [('run', run), ('idle', idle)]:
        path = source / state / name
        rows = []
        for index in range(3):
            sequential = hero == 'arqueiro-f' and state == 'run'
            start = [0.35, 2.32, 4.32][index] if sequential else 1.05
            samples = frames(path, start, 6 if state == 'run' else 4, 8 if state == 'run' else 5)
            poses = [middle(rgb, index, sequential, hero == 'arqueiro-f') for rgb in samples]
            if state == 'idle':
                poses.extend(poses[-2:0:-1])
            if len(poses) != 6:
                raise ValueError(f'{name} requires six poses in direction {index}')
            rows.extend(poses)
        filename = f'{hero}-{state}.png'
        sheet(rows, output / filename, 96, 96, 82, 89)
        manifest['poses'][f'{hero}-{state}'] = {
            'source': name, 'directions': ['down', profile, 'up'], 'opposite': 'mirror',
            'framesPerDirection': 6, 'frameWidth': 96, 'frameHeight': 96,
            'cycleMs': 420 if state == 'run' else 1440,
            'anchor': {'x': .5, 'y': 89 / 96}, 'displayScale': .51
        }

for role, (name, impact) in ({} if only_archer else effects).items():
    raw = frames(source / 'fury' / name, 0, 44, 6)
    keyed = [key(rgb, True) for rgb in raw]
    cell_width, cell_height = 144, 160
    canvas = Image.new('RGBA', (6*cell_width, ((len(keyed)+5)//6)*cell_height))
    for frame, im in enumerate(keyed):
        im.thumbnail((cell_width,cell_height),Image.Resampling.LANCZOS)
        canvas.paste(im,(frame%6*cell_width+(cell_width-im.width)//2,frame//6*cell_height+cell_height-im.height))
    canvas.save(output / f'fury-{role}.png', optimize=True)
    manifest['effects'][role] = {'source': name, 'frames':len(keyed), 'columns':6,
        'frameWidth':cell_width, 'frameHeight':cell_height, 'intervalMs':85,
        'impactFrame':round(impact*6), 'anchor':{'x':.5,'y':1}}
(output / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n')
