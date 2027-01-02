"""
Every shop front of Manhattan: which walls of a house face a sidewalk, and who is behind each stretch of them.

    python3 tools/manhattan/shops.py [x0 z0 x1 z1]

Places and their names are Overture's, the count of storefronts and the empty ones are the city's storefront registry, walls are the city's footprints.
Output is ~/ny/shops.json: {bin: {"fronts": [{"wall": [x0,z0,x1,z1], "street": name, "shops": [[along, wide, trade, name, open]]}], "up": [[trade, name]], "lobby": [x, z]}}.
Walking a wall from x0,z0 to x1,z1 the street is at (dz, -dx), and `along` counts from x0,z0. Real names stay as data: what signs say is decided elsewhere.
"""
import collections, json, math, random, re, sys, time
import numpy as np, shapely
import pyarrow.parquet as pq
from rasterio import features
from frame import DATA, X0, Z0, CELL, placed, shapes

NARROW, WIDE_MOST, LOBBY = 4.0, 9.0, 3.0

# Kinds of Overture with a door on the sidewalk, by the trade of the game that stands for them.
K = '''ramen: ramen_restaurant noodle_restaurant noodles_restaurant soba_restaurant udon_restaurant
sushi: sushi_restaurant
izakaya: sake_bar izakaya
washoku: japanese_restaurant restaurant american_restaurant french_restaurant seafood_restaurant vegan_restaurant vegetarian_restaurant spanish_restaurant german_restaurant
grill: barbecue_restaurant yakitori_restaurant steakhouse mediterranean_restaurant middle_eastern_restaurant greek_restaurant halal_restaurant turkish_restaurant bar_and_grill_restaurant african_restaurant
chinese: chinese_restaurant dim_sum_restaurant asian_restaurant asian_fusion_restaurant
korean: korean_restaurant
italian: italian_restaurant pizza_restaurant
curry: indian_restaurant himalayan_nepalese_restaurant pakistani_restaurant bangladeshi_restaurant
southeast: thai_restaurant vietnamese_restaurant filipino_restaurant malaysian_restaurant indonesian_restaurant
burger: burger_restaurant fast_food_restaurant chicken_restaurant chicken_wings_restaurant
deli: delicatessen sandwich_shop bagel_shop diner breakfast_and_brunch_restaurant salad_bar soup_restaurant
mexican: mexican_restaurant taco_restaurant latin_american_restaurant caribbean_restaurant peruvian_restaurant
bakery: bakery donut_shop cupcake_shop
cafe: cafe coffee_shop
tea: bubble_tea_shop tea_room smoothie_juice_bar
sweets: dessert_shop ice_cream_shop candy_store chocolatier frozen_yogurt_shop
bar: bar sports_bar dive_bar tapas_bar gay_bar hotel_bar
cocktails: cocktail_bar wine_bar
beer: beer_bar pub irish_pub gastropub brewery
club: dance_club lounge nightlife_venue comedy_club jazz_and_blues_venue adult_entertainment_venue social_club
karaoke: karaoke_venue
livehouse: music_venue
theatre: theatre_venue performing_arts_venue
cinema: movie_theater
gallery: art_gallery
books: bookstore comic_books_store
records: music_and_dvd_store
camera: camera_and_photography_store
electronics: electronics_store computer_store appliance_store
phones: mobile_phone_store it_service_and_computer_repair
hobby: hobby_shop toy_store video_game_store toys_and_games_store sporting_goods_store arcade
instruments: musical_instrument_store musical_instrument_and_pro_audio_store
crafts: arts_crafts_and_hobby_store framing_store art_supply_store
fabric: fabric_store sewing_and_alterations tailor carpet_store
clothes: clothing_store womens_clothing_store mens_clothing_store fashion_and_apparel_store childrens_clothing_store sportswear_store department_store shopping_mall discount_store
boutique: fashion_boutique fashion_accessories_store designer_clothing bridal_shop lingerie_store pop_up_store specialty_store
vintage: second_hand_store second_hand_clothing_store antique_store pawn_shop
shoes: shoe_store shoe_repair
bags: luggage_store handbag_store
jewelry: jewelry_store diamond_dealer watch_store
cosmetics: cosmetics_and_fragrance_store beauty_supply_store
eyewear: eyewear_store optometry
florist: florist flowers_and_gifts_store
gifts: gift_shop souvenir_store stationery_store card_shop
furniture: furniture_store home_goods_store lighting_store home_decor_store mattress_store
hardware: hardware_store building_supply_store home_improvement_store key_and_locksmith office_supply_store
metalwork: metal_supplier
hair: hair_salon barber
nails: nail_salon beauty_salon laser_hair_removal hair_removal
massage: massage_therapy spa day_spa medical_spa
gym: gym fitness_trainer yoga_studio pilates_studio dance_studio fitness_studio
dojo: martial_arts_club
tattoo: tattoo_and_piercing tattoo psychic_advising
pharmacy: pharmacy drugstore vitamin_and_supplement_store
vet: veterinarian pet_store pet_groomer
laundry: dry_cleaning laundromat laundry_service
konbini: convenience_store
grocer: grocery_store produce_store specialty_foods_store health_food_store food_and_beverage_store supermarket warehouse_club_store
butcher: butcher_shop seafood_market
liquor: liquor_store beer_wine_spirits_store
tobacco: tobacco_shop smoke_and_vape_store cannabis_dispensary
bank: bank bank_or_credit_union
printer: printing_service shipping_center post_office commercial_printer
garage: automotive_repair automotive_service
bikes: bike_store
hotel: hotel
locker: luggage_storage
church: christian_place_of_worship roman_catholic_place_of_worship jewish_place_of_worship muslim_place_of_worship buddhist_place_of_worship hindu_place_of_worship place_of_worship
school: elementary_school high_school middle_school public_school private_school preschool day_care_preschool library
museum: museum art_museum history_museum
station: train_station'''
STREET = {p: line.split(': ')[0] for line in K.split('\n') for p in line.split(': ')[1].split()}

# Kinds that are up the stairs. Anything not here and not above (parks, monuments, cash machines, food trucks, houses of flats) is no tenant at all.
U = '''lawyer: legal_service attorney_or_law_firm personal_injury_law immigration_law criminal_defense_law divorce_and_family_law business_law employment_law
dentist: dental_clinic general_dentistry cosmetic_dentistry pediatric_dentistry orthodontics oral_and_maxillofacial_surgery
clinic: health_care doctors_office internal_medicine physical_therapy counseling psychology psychotherapy outpatient_care_facility public_health_clinic dermatology psychiatry obstetrics_and_gynecology plastic_and_reconstructive_surgery naturopathic_medicine pediatric_clinic behavioral_or_mental_health_clinic orthopedics neurology cardiology podiatry home_health_care ophthalmology gastroenterology surgery radiology nutrition_service oncology anesthesiology orthopedic_surgery urology sports_medicine pain_management family_practice ear_nose_and_throat sex_therapy medical_service_organization
acupuncture: acupuncture chiropractic
realtor: real_estate_service real_estate_agent property_management commercial_real_estate mortgage_lender mortgage_broker
office: financial_service corporate_or_business_office software_development professional_service business_consulting information_technology_company social_or_community_service interior_design marketing_agency advertising_agency charity_organization accountant insurance_agency b2b_service employment_agency party_and_event_planning architectural_designer architect financial_advising publisher investment_management_company video_film_production engineering_service travel_service travel_agent civic_organization government_office web_designer public_relations investing media_news_company photography_service event_photography_service graphic_designer print_media music_production broadcasting_media_production tax_service tour_operator game_publisher design_service talent_agency coworking_space b2b_marketing_consultant internet_marketing_service'''
UPSTAIRS = {p: line.split(': ')[0] for line in U.split('\n') for p in line.split(': ')[1].split()}

# What a storefront of the registry may be when the map has nobody for it. None means the surroundings decide among every ordinary trade.
REGISTRY = {'FOOD SERVICES': {'ramen', 'sushi', 'izakaya', 'washoku', 'grill', 'chinese', 'korean', 'italian', 'curry', 'southeast', 'burger', 'deli', 'mexican', 'bakery', 'cafe', 'tea', 'sweets', 'bar', 'cocktails', 'beer'},
    'HEALTH CARE OR SOCIAL ASSISTANCE': {'clinic', 'dentist', 'pharmacy', 'acupuncture'}, 'FINANCE & INSURANCE': {'bank'}, 'LEGAL SERVICES': {'lawyer'}, 'REAL ESTATE': {'realtor'},
    'EDUCATIONAL SERVICES': {'school'}, 'ACCOUNTING SERVICES': {'office'}, 'PUBLISHING': {'office'}, 'BROADCASTING/TELECOMM': {'phones'}, 'INFORMATION SERVICES': {'office'}, 'MOVIES/VIDEO/SOUND': {'office'}}
# Nobody guesses these into an empty front.
NEVER = {'theatre', 'cinema', 'church', 'school', 'museum', 'station', 'hotel', 'bank', 'office', 'livehouse', 'locker', 'metalwork'}

# Half the restaurants are filed as nothing more than that, and then the name often says which sort.
BYNAME = [(t, re.compile(rf'\b({w})\b', re.I)) for t, w in [('ramen', 'ramen|noodles?'), ('sushi', 'sushi'), ('korean', 'korean|bbq chicken'), ('italian', 'pizza|pizzeria|trattoria|osteria'),
    ('chinese', 'dumplings?|wok|szechuan|sichuan|china|chinese'), ('curry', 'curry|tandoori?|indian|biryani'), ('southeast', 'pho|thai'), ('mexican', 'tacos?|taqueria|burritos?'), ('burger', 'burgers?|fried chicken'),
    ('deli', 'deli|bagels?|diner|sandwich'), ('cafe', 'cafe|café|coffee|espresso'), ('grill', 'grill|steak(house)?|bbq|kebab|halal'), ('bar', 'bar|tavern|saloon')]]

# Names of people who practice are private: a practice keeps its name only if it plainly calls itself an institution.
PERSONAL = {'lawyer', 'dentist', 'clinic', 'acupuncture', 'realtor'}
CREDENTIAL = re.compile(r"\b(dr|drs|md|dds|dmd|do|phd|psyd|lcsw|lac|dpm|dc|od|pt|dpt|np|rn|esq|cpa|lmt|lmhc|facs|mba)\b\.?|\b(m\.d|d\.d\.s|d\.m\.d|ph\.d|l\.ac)\b|attorney|law office|office of|lawyer", re.I)
INSTITUTION = re.compile(r"\b(center|centre|clinic|hospital|institute|health|healthcare|medical group|associates|partners|group|llp|realty|properties|society|services|network|foundation|university|mount sinai|nyu|citymd|smiles)\b", re.I)
PERSONISH = re.compile(r"^[A-Z][a-z'\-]+( [A-Z]\.?)?( [A-Z][a-z'\-]+){1,2}(\s*[,\-|–].*)?$")
TRADEWORD = re.compile(r"\b(inc|llc|corp|co|company|group|studio|studios|agency|associates|partners|media|design|designs|solutions|services|capital|foundation|society|center|management|consulting|technologies|labs?|digital|global|new york|ny|nyc)\b", re.I)


def shown(name, trade, up):
    if not name or '@' in name or re.search(r'\d{3}\D?\d{3}\D?\d{4}', name): return None
    if trade in PERSONAL and (CREDENTIAL.search(name) or not INSTITUTION.search(name) or (trade == 'lawyer' and not re.search(r'society|services|legal aid', name, re.I))): return None
    if up and trade == 'office' and (CREDENTIAL.search(name) or (PERSONISH.match(name) and not TRADEWORD.search(name))): return None
    return name.strip()


NUMBERS = dict(zip('FIRST SECOND THIRD FOURTH FIFTH SIXTH SEVENTH EIGHTH NINTH TENTH ELEVENTH TWELFTH'.split(), '1 2 3 4 5 6 7 8 9 10 11 12'.split()))
WORDS = {'STREET': 'ST', 'STR': 'ST', 'AVENUE': 'AVE', 'AV': 'AVE', 'WEST': 'W', 'EAST': 'E', 'PLACE': 'PL', 'BOULEVARD': 'BLVD', 'DRIVE': 'DR', 'ROAD': 'RD', 'SQUARE': 'SQ', 'BWAY': 'BROADWAY', 'PARKWAY': 'PKWY', 'LANE': 'LN', 'SOUTH': 'S', **NUMBERS}


def street(s, numbered=False):
    """A street's name as the centerline writes it. `numbered` drops the house number in front."""
    s = re.sub(r'[.,#]', ' ', (s or '').upper()).split()
    if numbered and s and re.match(r'^\d+[A-Z]?(-\d+)?$', s[0]): s = s[1:]
    s = ' '.join(WORDS.get(w, re.sub(r'^(\d+)(ST|ND|RD|TH)$', r'\1', w)) for w in s)
    s = s.replace('AVE OF THE AMERICAS', '6 AVE').replace('ADAM CLAYTON POWELL JR BLVD', '7 AVE').replace('MALCOLM X BLVD', 'LENOX AVE')
    m = re.match(r'^(.*?\b(?:ST|AVE|PL|BLVD|DR|RD|SQ|BROADWAY|BOWERY|LN|ROW|SLIP|PKWY)\b(?: [NSEW]\b)?)', s)
    return m.group(1) if m and 'BROADWAY' != s[:8] else ('BROADWAY' if s.startswith('BROADWAY') else s)


def plain(name):
    return re.sub(r'[^a-z0-9]', '', re.sub(r'\b(the|inc|llc|corp|co|ltd|nyc|new york)\b', '', name.lower()))


def load(name):
    with open(f'{DATA}/nyc/{name}.json') as f:
        d = json.load(f)
    return d['features'] if isinstance(d, dict) else d


def geoms(rows):
    return shapes(shapely.from_geojson([json.dumps(r['geometry']) for r in rows]))


def straightened(ring):
    """Walls of an outline, edges nearly in line run together. The ring goes counterclockwise in (x, z), so the outside is at (dz, -dx)."""
    c = np.array(ring.coords)[:-1]
    n = len(c)
    def turn(a, b, d):
        u, v = b - a, d - b
        return abs(math.atan2(u[0] * v[1] - u[1] * v[0], u @ v))
    # Begin at the sharpest corner so that no wall is cut in two by where the ring happens to start.
    k = max(range(n), key=lambda i: turn(c[i - 1], c[i], c[(i + 1) % n]))
    c = np.roll(c, -k, axis=0); c = np.vstack([c, c[:1]])
    out, i = [], 0
    while i < n:
        j = i + 1
        while j < n:
            a, d = c[i], c[j + 1]
            l = np.hypot(*(d - a))
            if l < 0.1 or turn(c[i], c[i + 1], c[j]) > 0.2 and j > i + 1 or turn(c[j - 1], c[j], d) > 0.22: break
            rel = c[i + 1:j + 1] - a
            if np.abs(rel[:, 0] * (d - a)[1] - rel[:, 1] * (d - a)[0]).max() / l > 1.0: break
            j += 1
        out.append((c[i], c[j])); i = j
    return out


class Front:
    def __init__(self, house, a, b):
        self.house, self.a, self.b = house, a, b
        self.len = float(np.hypot(*(b - a)))
        self.dir = (b - a) / self.len
        self.out = np.array([self.dir[1], -self.dir[0]])
        self.street, self.free, self.held = '', [(0.25, self.len - 0.25)], []

    def room(self):
        return sum(int((hi - lo) // NARROW) for lo, hi in self.free) - len(self.held)

    def project(self, p):
        return float(np.clip((p - self.a) @ self.dir, 0, self.len))

    def spread(self):
        """Shops in the order of their points, side by side without overlap, each as near its point as that allows."""
        todo = sorted(self.held, key=lambda s: s['at'])
        shares = [int((hi - lo) // NARROW) for lo, hi in self.free]
        out = []
        left = len(todo)
        # Every free stretch takes its share, the longer ones more.
        want = [0] * len(shares)
        while left and any(w < s for w, s in zip(want, shares)):
            i = max((i for i in range(len(shares)) if want[i] < shares[i]), key=lambda i: (self.free[i][1] - self.free[i][0]) / (want[i] + 1))
            want[i] += 1; left -= 1
        k = 0
        for (lo, hi), n in zip(self.free, want):
            mine = todo[k:k + n]; k += n
            if not mine: continue
            w = min(WIDE_MOST, (hi - lo) / n)
            x = [min(max(s['at'], lo + w / 2), hi - w / 2) for s in mine]
            for i in range(1, n): x[i] = max(x[i], x[i - 1] + w)
            x[-1] = min(x[-1], hi - w / 2)
            for i in range(n - 2, -1, -1): x[i] = min(x[i], x[i + 1] - w)
            out += [[round(at, 2), math.floor(w * 100) / 100, s['trade'], s['name'], s['open']] for at, s in zip(x, mine)]
        return sorted(out)


def main():
    began = time.time()
    box = [float(v) for v in sys.argv[1:5]] if len(sys.argv) >= 5 else None
    inside = lambda x, z, m=0: box is None or (box[0] - m <= x <= box[2] + m and box[1] - m <= z <= box[3] + m)

    # Footprints, and a grid over them and the sidewalks to ask what stands at a point.
    rows = load('building')
    allg = shapely.make_valid(geoms(rows))
    mid = shapely.get_coordinates(shapely.centroid(allg))
    near = [i for i in range(len(rows)) if inside(*mid[i], 150)]
    wanted = [i for i in near if inside(*mid[i])]
    b = shapely.total_bounds(allg[near])
    gx, gz = b[0] - 20, b[1] - 20
    w, h = int((b[2] - gx + 20) / CELL) + 1, int((b[3] - gz + 20) / CELL) + 1
    move = (CELL, 0, gx, 0, CELL, gz)
    grid = np.zeros((h, w), np.uint16)
    walk = geoms(load('sidewalk'))
    hit = shapely.STRtree(walk).query(shapely.box(gx, gz, gx + w * CELL, gz + h * CELL))
    features.rasterize(((g, 1) for g in walk[hit]), out=grid, transform=move)
    polys = {i: [p for p in getattr(allg[i], 'geoms', [allg[i]]) if p.geom_type == 'Polygon' and p.area > 12] for i in near}
    features.rasterize(((p, n + 2) for n, i in enumerate(near) for p in polys[i]), out=grid, transform=move)
    del walk

    def at(p):
        i = ((p[..., 0] - gx) / CELL).astype(int); j = ((p[..., 1] - gz) / CELL).astype(int)
        ok = (i >= 0) & (j >= 0) & (i < w) & (j < h)
        return np.where(ok, grid[np.clip(j, 0, h - 1), np.clip(i, 0, w - 1)], 0)

    # Streets, to name each front after the one it looks at.
    lines, names = [], []
    for r in load('centerline'):
        p = r['properties']; n = p.get('full_street_name')
        if p.get('boroughcode') != '1' or not n or re.search(r'PATH|GREENWAY|DRIVEWAY|ALLEY|CONNECTOR|\bLINK\b|TUNL|FERRY|ESPL', n): continue
        g = shapes(shapely.from_geojson(json.dumps(r['geometry'])))
        for part in getattr(g, 'geoms', [g]):
            c = np.array(part.coords)
            for a, z in zip(c[:-1], c[1:]):
                if np.hypot(*(z - a)) > 0.5: lines.append(shapely.LineString([a, z])); names.append(' '.join(n.split()))
    roads = shapely.STRtree(lines)

    houses = collections.defaultdict(list)
    steps = np.arange(0.5, 6.01, 0.5)
    fronts = []
    for i in wanted:
        bin_ = str(rows[i]['properties'].get('bin'))
        houses[bin_]
        for poly in polys[i]:
            ring = shapely.geometry.polygon.orient(poly, 1.0).exterior.simplify(0.6)
            if len(ring.coords) < 4: continue
            for a, z in straightened(ring):
                if np.hypot(*(z - a)) < 3: continue
                f = Front(bin_, a, z)
                probe = (a + (z - a) * np.array([0.2, 0.5, 0.8])[:, None])[:, None, :] + f.out * steps[None, :, None]
                got = at(probe)
                seen = 0
                for row in got:
                    # The first thing outward that is something: a sidewalk, or another wall.
                    first = next((v for s, v in zip(steps, row) if v == 1 or v > 1 and (s > 0.9 or near[v - 2] != i)), 0)
                    seen += first == 1
                if seen < 2: continue
                p = shapely.Point((a + z) / 2 + f.out * 8)
                best = 1e9
                for k in roads.query(p.buffer(35)):
                    c = np.array(lines[k].coords); d = (c[1] - c[0]) / np.hypot(*(c[1] - c[0]))
                    d_ = lines[k].distance(p)
                    if abs(d @ f.dir) > 0.85 and d_ < best and (np.array(lines[k].interpolate(lines[k].project(p)).coords[0]) - (a + z) / 2) @ f.out > 0: best, f.street = d_, names[k]
                houses[bin_].append(f); fronts.append(f)

    # The house's own door, on its longest wall to a street.
    lobby = {}
    for bin_, fs in houses.items():
        if not fs: continue
        f = max(fs, key=lambda f: f.len)
        keep = LOBBY if f.len >= 7 else max(1.2, f.len - NARROW - 0.5)
        if f.len - keep - 0.5 < NARROW: continue
        mid_ = f.len / 2 if f.len >= 20 else f.len - 0.25 - keep / 2
        f.free = [(lo, hi) for lo, hi in [(0.25, mid_ - keep / 2), (mid_ + keep / 2, f.len - 0.25)] if hi - lo >= NARROW]
        p = f.a + f.dir * mid_
        lobby[bin_] = [round(float(p[0]), 2), round(float(p[1]), 2)]

    # Places of the map.
    t = pq.read_table(f'{DATA}/raw/place.parquet', columns=['geometry', 'confidence', 'operating_status', 'names', 'basic_category', 'taxonomy', 'addresses', 'bbox'])
    bx = np.array(t['bbox'].combine_chunks().field('xmin')); by = np.array(t['bbox'].combine_chunks().field('ymin'))
    t = t.filter((bx > -74.03) & (bx < -73.90) & (by > 40.69) & (by < 40.89))
    geo = shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False))
    px, pz = placed(shapely.get_x(geo), shapely.get_y(geo))
    t = t.drop_columns(['geometry', 'bbox']).to_pylist()
    found = []
    for r, x, z in zip(t, px, pz):
        if not inside(x, z, 60) or (r['confidence'] or 0) < 0.55 or r['operating_status'] == 'permanently_closed': continue
        name = (r['names'] or {}).get('primary')
        tax = r['taxonomy'] or {}
        kinds = [tax.get('primary'), r['basic_category']]
        trade = next((STREET[k] for k in kinds if k in STREET), None)
        up = False
        if not trade:
            trade = next((UPSTAIRS[k] for k in kinds if k in UPSTAIRS), None)
            # Some restaurant of a sort not listed.
            if not trade and 'restaurant' in (tax.get('hierarchy') or []): trade = 'washoku'
            elif trade: up = True
        if not trade or not name: continue
        if trade == 'washoku' and tax.get('primary') != 'japanese_restaurant': trade = next((t for t, w in BYNAME if w.search(name)), trade)
        addr = (r['addresses'] or [{}])[0].get('freeform') or ''
        found.append({'p': np.array([x, z]), 'c': r['confidence'], 'name': name, 'trade': trade, 'up': up, 'street': street(addr, True)})
    found.sort(key=lambda q: (-q['c'], q['name']))
    cells, places = collections.defaultdict(list), []
    for q in found:
        n = plain(q['name']) or q['name'].lower()
        i, j = int(q['p'][0] // 40), int(q['p'][1] // 40)
        if any((m == n or min(len(m), len(n)) >= 5 and (m in n or n in m)) and np.hypot(*(o - q['p'])) < 40 for a in (-1, 0, 1) for c in (-1, 0, 1) for m, o in cells[i + a, j + c]): continue
        cells[i, j].append((n, q['p'])); places.append(q)

    # Each place goes to a front near its point, best on the street it names and on the house it stands in.
    tree = shapely.STRtree([shapely.LineString([f.a, f.b]) for f in fronts])
    pts = shapely.points(np.array([q['p'] for q in places]))
    pairs = tree.query(pts, predicate='dwithin', distance=25)
    cands = collections.defaultdict(list)
    for k, j in pairs.T: cands[int(k)].append(int(j))
    stood = at(np.array([q['p'] for q in places]))
    up = collections.defaultdict(list)
    for k, q in enumerate(places):
        own = str(rows[near[stood[k] - 2]]['properties'].get('bin')) if stood[k] > 1 else None
        # The point of a great store is in the middle of its block, further than any other from its own walls: it goes to those.
        if k not in cands:
            mine = [j for j, f in enumerate(fronts) if f.house == own] if own else []
            if not mine: continue
            cands[k] = mine
        def score(j):
            f = fronts[j]
            return shapely.Point(q['p']).distance(tree.geometries[j]) - (12 if q['street'] and street(f.street) == q['street'] else 0) + (8 if own and f.house != own else 0)
        order = sorted(cands[k], key=score)
        if q['up']:
            up[own if own in houses and houses[own] else fronts[order[0]].house].append((q['c'], q['trade'], shown(q['name'], q['trade'], True)))
            continue
        for j in order:
            f = fronts[j]
            if f.room() > 0:
                f.held.append({'at': f.project(q['p']), 'c': q['c'], 'trade': q['trade'], 'name': shown(q['name'], q['trade'], False), 'open': True})
                break

    # The registry: each storefront's latest year, and of a house only the storefronts still filed lately.
    latest = {}
    for r in load('stores'):
        bin_ = r.get('bin')
        if bin_ not in houses: continue
        year = max((int(y) for y in re.findall(r'\d{4}', r.get('reporting_year') or '')), default=0)
        key = (bin_, r.get('property_number'), street(r.get('property_street')), r.get('unit'))
        if key not in latest or year >= latest[key][0]: latest[key] = (year, r)
    newest = collections.defaultdict(int)
    for (bin_, *_), (year, _) in latest.items(): newest[bin_] = max(newest[bin_], year)
    registry = collections.defaultdict(list)
    for key, (year, r) in latest.items():
        if year >= min(newest[key[0]], 2025) - 1: registry[key[0]].append(r)

    # Stores by the city's own lots count as a sign of a shop even where neither list has one.
    shoplot = {str(r.get('bbl', '')).split('.')[0] for r in load('pluto') if (r.get('bldgclass') or '').startswith('K')}
    lot = {str(rows[i]['properties'].get('bin')): rows[i]['properties'].get('base_bbl') for i in wanted}

    around = collections.defaultdict(list)
    for f in fronts:
        for s in f.held:
            m = f.a + f.dir * s['at']
            if s['trade'] not in NEVER: around[int(m[0] // 150), int(m[1] // 150)].append(s['trade'])
    everything = [t for v in around.values() for t in v]

    def drawn(rng, f, allowed):
        m = (f.a + f.b) / 2
        i, j = int(m[0] // 150), int(m[1] // 150)
        for reach in (0, 1, 3):
            pool = [t for a in range(-reach, reach + 1) for c in range(-reach, reach + 1) for t in around.get((i + a, j + c), []) if not allowed or t in allowed]
            if len(pool) >= 4: return rng.choice(pool)
        if allowed: return rng.choice(sorted(allowed))
        return rng.choice(everything or ['deli', 'clothes', 'hair', 'laundry'])

    for bin_, fs in sorted(houses.items()):
        if not fs: continue
        rng = random.Random(int(bin_) if bin_.isdigit() else bin_)
        filed = registry.get(bin_, [])
        held = lambda: sum(len(f.held) for f in fs)
        vacant = [r for r in filed if (r.get('vacant_on_12_31') or '').startswith('Y')]
        used = [r for r in filed if r not in vacant]

        def add(r, trade, open_):
            want = street(r.get('property_street')) if r else ''
            free = [f for f in fs if f.room() > 0]
            if not free: return False
            f = max(free, key=lambda f: (bool(want) and street(f.street) == want, f.room(), f.len))
            trade = trade or drawn(rng, f, REGISTRY.get((r or {}).get('primary_business_activity', '').upper()) if r else None)
            f.held.append({'at': rng.uniform(0, f.len), 'c': 0, 'trade': trade, 'name': None, 'open': open_})
            return True

        # Where the map has more tenants than the city has storefronts and some are empty, its least sure ones make way.
        if vacant:
            while held() and (held() + len(vacant) > len(filed) or not any(f.room() > 0 for f in fs)):
                f, s = min(((f, s) for f in fs for s in f.held if s['c'] > 0), key=lambda q: q[1]['c'], default=(None, None))
                if not s or s['c'] >= 0.9: break
                f.held.remove(s)
            for r in vacant:
                if not add(r, 'vacant', False): break
        fill = len(filed) - held()
        school = any(s['trade'] == 'school' for f in fs for s in f.held)
        for r in used:
            if fill <= 0: break
            if r.get('primary_business_activity') == 'EDUCATIONAL SERVICES':
                if school: continue
                school = True
            if not add(r, None, True): break
            fill -= 1
        if not filed and not held() and str(lot.get(bin_)) in shoplot: add(None, None, True)

    out = {}
    trades, closed, upn = collections.Counter(), 0, 0
    for bin_, fs in houses.items():
        got = [{'wall': [round(float(v), 2) for v in (*f.a, *f.b)], 'street': f.street, 'shops': f.spread()} for f in fs]
        above = [[t, n] for _, t, n in sorted(up.get(bin_, []), key=lambda q: -q[0])[:6]]
        n = sum(len(g['shops']) for g in got)
        if not n and not above: continue
        out[bin_] = {'fronts': got, 'up': above, 'lobby': lobby.get(bin_)}
        upn += len(above)
        for g in got:
            for s in g['shops']: trades[s[2]] += 1
    with open(f'{DATA}/shops.json', 'w') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    withshops = sum(any(g['shops'] for g in v['fronts']) for v in out.values())
    print(f'{len(wanted)} footprints, {len(fronts)} fronts, {len(out)} houses written, {withshops} with shops')
    print(f'{sum(trades.values())} shops, {trades["vacant"]} vacant, {upn} up; named {sum(1 for v in out.values() for g in v["fronts"] for s in g["shops"] if s[3])}')
    print(trades.most_common(16))
    print(f'{time.time() - began:.0f} s')


if __name__ == '__main__':
    main()
