"""Insignias de archivos para MkDocs. Solo opera sobre el HTML generado en memoria.

No abre URLs, no lee archivos adjuntos y no inserta nombres ni rutas en los iconos.
Las tarjetas reflejan los adjuntos de su destino inmediato, sin recursión.
"""
from html.parser import HTMLParser
from urllib.parse import unquote, urljoin, urlsplit
from collections import Counter

# Etiqueta, extensiones y trazado SVG de cada formato.
FORMATS = {
    'pdf': ('PDF', 'pdf', 'M5 11V3h9l5 5v3M14 3v5h5M3 21v-7h2a2 2 0 0 1 0 4H3m7-4v7h1a3 3.5 0 0 0 0-7h-1m7 7v-7h4m-4 3h3'),
    'image': ('Imagen', 'png jpg jpeg webp gif bmp tiff tif svg avif heic heif', 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l5-5 4 4 4-6 5 7M7 8a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0Z'),
    'zip': ('ZIP', 'zip', 'M5 3h14v18H5zM10 3v3h4v3h-4v3h4M10 15h4v3h-4z'),
    'pack': ('Comprimido', '7z rar gz tar bz2 xz tgz', 'M3 4h18v5H3zM5 9v11h14V9M10 13h4'),
    'video': ('Vídeo', 'mp4 mov m4v webm mkv avi ogv', 'M3 5h12v14H3zM15 10l6-3v10l-6-3'),
    'audio': ('Audio', 'mp3 ogg oga wav m4a flac opus aac', 'M9 17V6l11-3v12M9 17a3 3 0 1 0-6 0 3 3 0 1 0 6 0ZM20 15a3 3 0 1 0-6 0 3 3 0 1 0 6 0Z'),
    'doc': ('Documento', 'doc docx odt rtf txt epub', 'M5 3h10l4 4v14H5zM14 3v6h5M9 13h6m-6 4h5'),
    'table': ('Hoja de cálculo', 'xls xlsx ods csv tsv', 'M3 4h18v16H3zM3 9h18M3 14h18M9 9v11'),
    'slides': ('Presentación', 'ppt pptx odp', 'M3 4h18M5 4v12h14V4M12 16v5m-4 0 4-3 4 3M8 12l3-3 3 2 2-3'),
    'code': ('Código', 'py java cs js css ts sql sh kt cpp c h json xml yml yaml ipynb', 'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16'),
    'file': ('Archivo', 'iso apk exe deb rpm ova vdi dmg unitypackage blend gns3', 'M5 3h9l5 5v13H5zM14 3v6h5M12 10v7m-3-3 3 3 3-3'),
}
EXTENSIONS = {ext: k for k, (_, exts, _) in FORMATS.items() for ext in exts.split()}
VOID = set('area base br col embed hr img input link meta param source track wbr'.split())
SKIP = set('nav code pre script style textarea template svg math kbd samp'.split())
CSS = """
.md-typeset .er-files{display:flex;align-items:center;gap:.35rem;flex-wrap:wrap;margin:.1rem 0 .7rem;max-width:100%}
.md-typeset .er-file{--ink:#355f97;--light:#bed6ff;background:#e6effc;background:color-mix(in srgb,var(--ink) 9%,var(--md-default-bg-color));color:var(--ink);border:1px solid color-mix(in srgb,currentColor 17%,transparent);border-radius:.32rem;padding:.19rem .38rem;display:inline-flex;align-items:center;gap:.24rem;line-height:1.22;font:700 .65rem/1.25 var(--md-text-font-family,system-ui);letter-spacing:.005em;vertical-align:middle;white-space:nowrap;max-width:100%;text-indent:0}
.md-typeset .er-file svg{width:1.25em;height:1.25em;flex:none;display:block;fill:none;stroke:currentColor}
.md-typeset .er-file[data-format=pdf]{--ink:#b3282e;--light:#ffaaa9}
.md-typeset .er-file[data-format=image]{--ink:#006f5c;--light:#80e7cf}
.md-typeset .er-file:is([data-format=zip],[data-format=pack]){--ink:#8f5300;--light:#ffd092}
.md-typeset .er-file:is([data-format=audio],[data-format=video]){--ink:#6d40ac;--light:#d9bdff}
.md-typeset .er-file[data-format=table]{--ink:#137042;--light:#9eebbf}
.md-typeset .er-file[data-format=slides]{--ink:#aa4118;--light:#ffbc9b}
[data-md-color-scheme=slate] .md-typeset .er-file{color:var(--light);background-color:color-mix(in srgb,var(--light) 10%,var(--md-default-bg-color))}
.md-typeset a>.er-file{margin-inline-end:.34rem}
.md-typeset .er-files-intro{font-size:.64rem;font-weight:600;color:var(--md-default-fg-color--light)}
.md-typeset .si-unit-icon .er-files{margin:0}
.md-typeset .si-unit-icon .er-file{font-size:.73rem}
.md-typeset .si-card .si-ra span:empty{display:none}
.md-typeset .er-picture{margin:0 .4rem .3rem 0}
"""


def badge(k, count=1, picture=False):
    label, _, icon = FORMATS[k]
    if count > 1:
        label += ' × ' + str(count)
    extra = ' er-picture' if picture else ''
    return (f'<span class="er-file{extra}" data-format="{k}">'
            '<svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" '
            'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'
            f'<path d="{icon}"/></svg>{label}</span>')


def kind(href):
    try:
        url = urlsplit(href)
    except ValueError:
        return None
    if url.scheme not in ('', 'http', 'https'):
        return None
    name = unquote(url.path).rsplit('/', 1)[-1]
    return EXTENSIONS.get(name.rpartition('.')[2].lower()) if '.' in name else None


def key(base, href):
    try:
        url = urlsplit(urljoin(base, href))
        if url.scheme not in ('http','https'):
            return ''
        return (url.netloc.lower(), unquote(url.path).removesuffix('/index.html').rstrip('/'))
    except ValueError:
        return ''


class Content(HTMLParser):
    """Recoge posiciones de inserción. No reserializa Markdown ni reescribe los enlaces."""
    def __init__(self, base, html):
        super().__init__(convert_charrefs=False)
        self.base = base
        self.html = html
        self.lines = [0]
        self.lines.extend(i + 1 for i, c in enumerate(html) if c=='\n')
        self.stack, self.cards, self.edits = [], [], []
        self.files = {}
        self.feed(html)
        self.close()

    def pos(self):
        line, col = self.getpos()
        return self.lines[line-1] + col

    def handle_starttag(self, tag, attrs):
        at = self.pos()
        end = at + len(self.get_starttag_text())
        a = dict(attrs)
        cls = set((a.get('class') or '').split())
        parent = self.stack[-1] if self.stack else {}
        item = {'tag':tag, 'at':at, 'end':end, 'cls':cls, 'card':parent.get('card'),
                'anchor':parent.get('anchor'), 'skip':parent.get('skip') or tag in SKIP or
                bool(cls & {'headerlink','twemoji','emojione','er-file','er-files','md-icon'}) or
                a.get('aria-hidden')=='true' or a.get('role') in ('navigation','presentation')}
        if tag not in VOID:
            self.stack.append(item)
        if item['skip']:
            return
        if 'si-card' in cls or 'erci-card' in cls or (tag=='li' and parent.get('grid')):
            item['card'] = dict(targets=set(), start=None, end=None, meta=None, inline=False)
        item['grid'] = {'grid','cards'} <= cls or (tag in ('ul','ol') and parent.get('grid'))
        card = item['card']
        if card is not None and 'si-card-bottom' in cls:
            card['meta'] = at
        if tag not in ('a','img','video','audio'):
            return
        if tag=='a':
            item['anchor']=item
        href = a.get('href' if tag=='a' else 'src') or ''
        if not href or href.startswith('#'):
            return
        target = key(self.base, href)
        if not target:
            return
        if card is not None and tag=='a':
            card['targets'].add(target)
        k = kind(href)
        if not k:
            return
        self.files[target] = k
        if card is not None:
            card['inline']=True
        if tag=='a':
            item['file']=k
        elif tag=='img':
            anchor = item.get('anchor')
            if anchor:
                anchor['picture']=True
            elif (a.get('alt') != '' and parent.get('tag') not in ('picture', 'figure')
                  and not cls.intersection({'emoji', 'icon', 'logo'})):
                self.edits.append((at,at,badge(k,picture=True)))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i]['tag']==tag:
                break
        else:
            return
        item = self.stack[i]
        del self.stack[i:]
        if item['skip']:
            return
        card=item['card']
        start = item['end']
        stop = self.pos()
        if 'file' in item and not item.get('picture'):
            self.edits.append((start,start,badge(item['file'])))
        if card is not None:
            if 'si-unit-icon' in item['cls'] and self.html[start:stop].strip() in ('▤','DOC','TXT'):
                card.update(start=start,end=stop)
            if not self.stack or self.stack[-1]['card'] is not card:
                card['pos'] = card['meta'] or stop
                self.cards.append(card)

    def decorate(self, by_page):
        edits=list(self.edits)
        for card in self.cards:
            if card['inline']:
                continue
            targets = {}
            for page in card['targets']:
                targets.update(by_page.get(page,{}))
            if not targets:
                continue
            counts=Counter(targets.values())
            chips=''.join(badge(k,counts[k]) for k in FORMATS if counts[k])
            start=card['start']
            label='' if start is not None and self.html[start:card['end']].strip()=='DOC' else '<span class="er-files-intro">Incluye</span>'
            strip='<span class="er-files">'+label+chips+'</span>'
            if start is not None:
                edits.append((start,card['end'],strip))
            else:
                edits.append((card['pos'],card['pos'],strip))
        pieces=[]
        cursor=0
        for start,end,chunk in sorted(edits):
            if cursor<=start:
                pieces.extend((self.html[cursor:start],chunk))
                cursor=end
        pieces.append(self.html[cursor:])
        return ''.join(pieces)


def on_env(env, *, config, files, **kwargs):
    # MkDocs ha renderizado todas las páginas antes de aplicar el tema y la navegación.
    seen={}
    scans=[]
    for f in files:
        page=f.page
        if page is None or not page.content:
            continue
        base=urljoin(config.site_url or 'https://erciapps.es/',f.url)
        parsed=Content(base,page.content)
        seen[key(base,'')]=parsed.files
        scans.append((page,parsed))
    for page,scan in scans:
        page.content=scan.decorate(seen)
    return env


def on_post_page(output, **kwargs):
    # Material puede navegar sin recargar la cabecera. La hoja se sirve en todas las páginas.
    return output.replace('</head>','<style id="erci-recursos">'+CSS+'</style></head>',1)
