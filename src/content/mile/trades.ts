/**
 * Every kind of shop in the city. How common each is, what it stands beside and where it gathers comes from open map data of Manhattan and Tokyo:
 * docs/CITY-DATA.md, and the numbers in affinity.ts. Names are made up. No real shop is called after here, and none may be.
 */
export type Trade =
  | 'ramen' | 'sushi' | 'izakaya' | 'washoku' | 'grill' | 'chinese' | 'korean' | 'italian' | 'curry' | 'southeast' | 'burger' | 'deli' | 'mexican' | 'bakery' | 'cafe' | 'tea' | 'sweets'
  | 'bar' | 'cocktails' | 'beer' | 'club' | 'karaoke' | 'livehouse' | 'theatre' | 'cinema'
  | 'gallery' | 'books' | 'records' | 'camera' | 'electronics' | 'phones' | 'hobby' | 'instruments' | 'crafts'
  | 'fabric' | 'clothes' | 'boutique' | 'vintage' | 'shoes' | 'bags' | 'jewelry' | 'cosmetics' | 'eyewear'
  | 'florist' | 'gifts' | 'furniture' | 'hardware' | 'metalwork' | 'hair' | 'nails' | 'massage' | 'gym' | 'dojo' | 'tattoo'
  | 'pharmacy' | 'dentist' | 'clinic' | 'acupuncture' | 'vet' | 'laundry' | 'konbini' | 'grocer' | 'butcher' | 'liquor' | 'tobacco'
  | 'bank' | 'realtor' | 'lawyer' | 'printer' | 'garage' | 'bikes' | 'hotel' | 'locker';
/** What the map groups them by. */
export type Group = 'food' | 'drinks' | 'night' | 'shops' | 'style' | 'care' | 'daily' | 'business';
export interface TradeCard {
  group: Group;
  /** What it says it is, in both languages of the city. */
  en: string;
  ja: string;
  /** What names end in, English and then Japanese. `*` is where the name goes. */
  names: readonly (readonly [en: string, ja: string])[];
  /** The light behind its window. */
  light: number;
  /** Whether it may be up the stairs, where only its sign is seen: 0 never, 1 mostly. */
  up: number;
  /** How likely it is to be open in the middle of the night. */
  late: number;
}

const WARM = 0xffcf96, WHITE = 0xe6f2ff, COOL = 0xbfe0ff, ROSE = 0xffb9c4, AMBER = 0xffb060, GREEN = 0xd6ffe2, SOFT = 0xfff0d4, RED = 0xff8a70, VIOLET = 0xc9b2ff;
const card = (group: Group, en: string, ja: string, light: number, up: number, late: number, ...names: [string, string][]): TradeCard => ({ group, en, ja, light, up, late, names });

export const TRADES: Record<Trade, TradeCard> = {
  ramen: card('food', 'RAMEN', 'ラーメン', WARM, 0.1, 0.9, ['Menya *', '麺屋 *'], ['* Ramen', 'らーめん *'], ['* Noodle Bar', '中華そば *']),
  sushi: card('food', 'SUSHI', '寿司', SOFT, 0.25, 0.7, ['Sushi *', '鮨 *'], ['* Sushi Counter', '* 寿司']),
  izakaya: card('food', 'IZAKAYA', '居酒屋', AMBER, 0.35, 0.95, ['Izakaya *', '居酒屋 *'], ['* Tavern', '酒場 *']),
  washoku: card('food', 'DINING', '食堂', SOFT, 0.3, 0.6, ['* Shokudo', '* 食堂'], ['* Tempura', '天ぷら *'], ['* Soba', '手打ちそば *']),
  grill: card('food', 'GRILL', '焼肉', RED, 0.35, 0.85, ['* Yakiniku', '焼肉 *'], ['* Chop House', '* 精肉グリル'], ['Yakitori *', '焼き鳥 *']),
  chinese: card('food', 'CHINESE', '中華料理', RED, 0.15, 0.8, ['* Garden', '* 飯店'], ['* Dumpling House', '餃子 *']),
  korean: card('food', 'KOREAN', '韓国料理', ROSE, 0.3, 0.9, ['* Kitchen', '韓国食堂 *'], ['* Korean BBQ', '* サムギョプサル']),
  italian: card('food', 'PIZZA', 'ピッツァ', WARM, 0.15, 0.7, ['* Pizza', '* ピザ'], ['Trattoria *', 'トラットリア *'], ["*'s Slice", '* スライス']),
  curry: card('food', 'CURRY', 'カレー', AMBER, 0.15, 0.6, ['* Curry House', 'カレーハウス *'], ['* Tandoor', 'インド料理 *']),
  southeast: card('food', 'PHO & THAI', 'アジア食堂', GREEN, 0.2, 0.7, ['* Pho', 'フォー *'], ['* Thai', 'タイ料理 *']),
  burger: card('food', 'BURGERS', 'ハンバーガー', WARM, 0, 0.9, ["*'s Burgers", '* バーガー'], ['* Fried Chicken', 'から揚げ *']),
  deli: card('food', 'DELI', 'デリ', WHITE, 0, 0.9, ["*'s Deli", '* デリ'], ['* Bagels', 'ベーグル *']),
  mexican: card('food', 'TACOS', 'タコス', AMBER, 0, 0.8, ['Taqueria *', 'タケリア *']),
  bakery: card('food', 'BAKERY', 'パン', SOFT, 0, 0.25, ['* Bakery', 'ベーカリー *'], ['* Bread', '* パン店']),
  cafe: card('food', 'COFFEE', '珈琲', WARM, 0.2, 0.5, ['* Coffee', '珈琲 *'], ['Cafe *', 'カフェ *'], ['* Kissaten', '喫茶 *']),
  tea: card('food', 'TEA', 'お茶', GREEN, 0.1, 0.4, ['* Tea', '* 茶舗'], ['* Bubble Tea', 'タピオカ *']),
  sweets: card('food', 'SWEETS', '甘味', ROSE, 0.05, 0.4, ['* Wagashi', '和菓子 *'], ['* Ice Cream', 'アイス *']),
  bar: card('drinks', 'BAR', 'バー', AMBER, 0.6, 1, ['Bar *', 'バー *'], ["*'s", 'スナック *'], ['The * Room', '* の間']),
  cocktails: card('drinks', 'COCKTAILS', 'カクテル', VIOLET, 0.6, 1, ['* Lounge', 'ラウンジ *'], ['* & Gin', 'ジン *']),
  beer: card('drinks', 'BEER', 'ビール', AMBER, 0.2, 1, ['* Ale House', 'ビアホール *'], ['* Taproom', '* 麦酒']),
  club: card('night', 'CLUB', 'クラブ', VIOLET, 0.55, 1, ['Club *', 'クラブ *'], ['* Underground', '地下 *']),
  karaoke: card('night', 'KARAOKE', 'カラオケ', ROSE, 0.7, 1, ['Karaoke *', 'カラオケ *'], ['* Singing Rooms', '歌広場 *']),
  livehouse: card('night', 'LIVE', 'ライブハウス', RED, 0.45, 1, ['* Live House', 'ライブハウス *'], ['The * Hall', '* ホール']),
  theatre: card('night', 'THEATER', '劇場', SOFT, 0.1, 0.5, ['* Theater', '* 劇場'], ['* Playhouse', '* 座']),
  cinema: card('night', 'CINEMA', '映画館', SOFT, 0.2, 0.9, ['* Cinema', '* シネマ'], ['* Pictures', '* 映画館']),
  gallery: card('shops', 'GALLERY', '画廊', WHITE, 0.4, 0.15, ['* Gallery', '* 画廊'], ['* Projects', 'ギャラリー *']),
  books: card('shops', 'BOOKS', '古書', SOFT, 0.25, 0.4, ['* Books', '* 書店'], ['* Used Books', '古書 *']),
  records: card('shops', 'RECORDS', 'レコード', AMBER, 0.45, 0.5, ['* Records', 'レコード *'], ['* Sound', '音盤 *']),
  camera: card('shops', 'CAMERAS', 'カメラ', WHITE, 0.15, 0.2, ['* Camera', '* カメラ']),
  electronics: card('shops', 'ELECTRONICS', '電器', COOL, 0.3, 0.6, ['* Electronics', '* 電器'], ['* Parts', '部品 *'], ['* Radio', '* 無線']),
  phones: card('shops', 'PHONE REPAIR', 'スマホ修理', COOL, 0.15, 0.6, ['* Mobile', '* モバイル'], ['* Repairs', '修理 *']),
  hobby: card('shops', 'HOBBY', 'ホビー', WHITE, 0.55, 0.6, ['* Hobby', 'ホビー *'], ['* Games', 'ゲーム *'], ['* Models', '模型 *']),
  instruments: card('shops', 'GUITARS', '楽器', AMBER, 0.35, 0.2, ['* Guitars', '* 楽器'], ['* Music', '* ミュージック']),
  crafts: card('shops', 'ART SUPPLIES', '画材', WHITE, 0.15, 0.1, ['* Art Supplies', '画材 *'], ['* Framing', '額縁 *']),
  fabric: card('style', 'FABRIC', '生地', SOFT, 0.3, 0.05, ['* Textiles', '* 織物'], ['* Buttons', 'ボタン *']),
  clothes: card('style', 'CLOTHING', '洋服', WHITE, 0.15, 0.3, ['* Clothing', '* 洋品店'], ['*', '*'], ['* Denim', 'デニム *']),
  boutique: card('style', 'BOUTIQUE', 'ブティック', SOFT, 0.15, 0.15, ['Atelier *', 'アトリエ *'], ['*', '*']),
  vintage: card('style', 'VINTAGE', '古着', AMBER, 0.35, 0.3, ['* Vintage', '古着 *'], ['* Pawn', '質屋 *']),
  shoes: card('style', 'SHOES', '靴', WHITE, 0.05, 0.2, ['* Shoes', '* 靴店'], ['* Sneakers', 'スニーカー *']),
  bags: card('style', 'BAGS', '鞄', SOFT, 0.05, 0.2, ['* Leather', '* 鞄店'], ['* Luggage', 'かばん *']),
  jewelry: card('style', 'JEWELRY', '宝石', WHITE, 0.25, 0.1, ['* Jewelers', '* 宝石'], ['* Watches', '* 時計店'], ['* Gold', '貴金属 *']),
  cosmetics: card('style', 'COSMETICS', '化粧品', ROSE, 0.1, 0.4, ['* Beauty', 'コスメ *'], ['* Skin', '* 化粧品']),
  eyewear: card('style', 'OPTICIAN', '眼鏡', WHITE, 0.1, 0.1, ['* Optical', '* 眼鏡店'], ['* Eyes', 'メガネ *']),
  florist: card('daily', 'FLOWERS', '花', GREEN, 0, 0.5, ['* Flowers', '* 生花店'], ['* Plants', '花 *']),
  gifts: card('shops', 'GIFTS', 'お土産', SOFT, 0, 0.5, ['* Gifts', '* 土産店'], ['* Goods', '雑貨 *']),
  furniture: card('shops', 'FURNITURE', '家具', WARM, 0.2, 0.05, ['* Furniture', '* 家具店'], ['* Lighting', '照明 *']),
  hardware: card('daily', 'HARDWARE', '金物', WHITE, 0, 0.1, ['* Hardware', '* 金物店'], ['* Kitchen Supply', '厨房道具 *'], ['* Keys', '鍵 *']),
  metalwork: card('business', 'METAL WORKS', '鉄工所', COOL, 0, 0.2, ['* Metal Works', '* 鉄工所'], ['* Machine Shop', '* 製作所']),
  hair: card('care', 'HAIR', '美容室', WHITE, 0.55, 0.15, ['* Hair', 'ヘアー *'], ['* Barber', '理容 *']),
  nails: card('care', 'NAILS', 'ネイル', ROSE, 0.6, 0.2, ['* Nails', 'ネイル *']),
  massage: card('care', 'MASSAGE', 'もみほぐし', AMBER, 0.75, 0.8, ['* Massage', 'もみほぐし *'], ['* Spa', 'スパ *']),
  gym: card('care', 'GYM', 'ジム', COOL, 0.7, 0.8, ['* Gym', '* ジム'], ['* Boxing', 'ボクシング *']),
  dojo: card('care', 'DOJO', '道場', SOFT, 0.7, 0.1, ['* Dojo', '* 道場']),
  tattoo: card('care', 'TATTOO', '刺青', VIOLET, 0.45, 0.8, ['* Tattoo', '刺青 *'], ['* Ink', '* 彫']),
  pharmacy: card('care', 'PHARMACY', '薬局', GREEN, 0, 0.7, ['* Pharmacy', '* 薬局'], ['* Drugs', 'くすり *']),
  dentist: card('care', 'DENTIST', '歯科', WHITE, 0.8, 0.05, ['* Dental', '* 歯科']),
  clinic: card('care', 'CLINIC', '医院', WHITE, 0.7, 0.2, ['* Clinic', '* 医院'], ['* Implants', '義肢 *']),
  acupuncture: card('care', 'ACUPUNCTURE', '鍼灸院', SOFT, 0.7, 0.1, ['* Acupuncture', '* 鍼灸院']),
  vet: card('care', 'PETS', 'ペット', GREEN, 0.1, 0.2, ['* Veterinary', '* 動物病院'], ['* Pets', 'ペット *']),
  laundry: card('daily', 'LAUNDRY', 'コインランドリー', COOL, 0, 0.95, ['* Laundry', 'ランドリー *'], ['* Cleaners', 'クリーニング *']),
  konbini: card('daily', 'OPEN 24 HOURS', '24時間営業', WHITE, 0, 1, ['* Mart', '* マート'], ['* 24', '* 24']),
  grocer: card('daily', 'GROCERY', '食料品', WHITE, 0, 0.6, ['* Grocery', '* 青果店'], ['* Market', '* 市場']),
  butcher: card('daily', 'MEAT & FISH', '精肉鮮魚', RED, 0, 0.15, ['* Meats', '* 精肉店'], ['* Fish', '* 鮮魚店']),
  liquor: card('daily', 'LIQUOR', '酒', AMBER, 0, 0.8, ['* Liquor', '* 酒店'], ['* Sake', '地酒 *']),
  tobacco: card('daily', 'TOBACCO', 'たばこ', AMBER, 0, 0.85, ['* Tobacco', 'たばこ *'], ['* Smoke', '煙 *']),
  bank: card('business', 'BANK', '銀行', COOL, 0, 0.35, ['* Savings', '* 銀行'], ['* Exchange', '両替 *']),
  realtor: card('business', 'APARTMENTS', '不動産', WHITE, 0.4, 0.05, ['* Realty', '* 不動産']),
  lawyer: card('business', 'LAW OFFICE', '法律事務所', SOFT, 0.95, 0.15, ['* Law', '* 法律事務所']),
  printer: card('business', 'PRINTING', '印刷', WHITE, 0.3, 0.3, ['* Printing', '* 印刷'], ['* Copies', 'コピー *']),
  garage: card('business', 'AUTO REPAIR', '自動車整備', COOL, 0, 0.3, ['* Motors', '* 自動車'], ['* Tires', 'タイヤ *']),
  bikes: card('daily', 'BICYCLES', '自転車', WHITE, 0, 0.15, ['* Cycles', '* 自転車店']),
  hotel: card('business', 'HOTEL', 'ホテル', WARM, 0.1, 1, ['Hotel *', 'ホテル *'], ['* Capsules', 'カプセル *'], ['* Inn', '旅館 *']),
  locker: card('daily', 'LOCKERS', 'コインロッカー', COOL, 0, 1, ['* Lockers', 'ロッカー *']),
};
export const TRADE_IDS = Object.keys(TRADES) as Trade[];

/** What shops are called after: a word and how it is written in Japanese. In this city people of both countries have long shared streets, names and families. */
export const CALLED: readonly (readonly [en: string, ja: string])[] = [
  ['Tora', '虎'], ['Take', '竹'], ['Tsuki', '月'], ['Hoshi', '星'], ['Hikari', '光'], ['Tsuru', '鶴'], ['Kame', '亀'], ['Ryu', '龍'], ['Sakura', '桜'], ['Ame', '雨'], ['Yuki', '雪'], ['Nami', '波'],
  ['Kawa', '川'], ['Umi', '海'], ['Asa', '朝'], ['Yoru', '夜'], ['Fuku', '福'], ['Kin', '金'], ['Aka', '赤'], ['Ao', '青'], ['Kuro', '黒'], ['Neko', '猫'], ['Kitsune', '狐'], ['Suzu', '鈴'], ['Akari', '灯'],
  ['Kaze', '風'], ['Ishi', '石'], ['Mori', '森'], ['Hana', '花'], ['Kumo', '雲'], ['Sora', '空'], ['Haru', '春'], ['Natsu', '夏'], ['Aki', '秋'], ['Fuyu', '冬'], ['Kita', '北'], ['Minami', '南'], ['Higashi', '東'], ['Nishi', '西'],
  ['Vega', 'ヴェガ'], ['Rossi', 'ロッシ'], ['Okafor', 'オカフォー'], ['Delgado', 'デルガド'], ['Novak', 'ノヴァク'], ['Hayes', 'ヘイズ'], ['Mercer', 'マーサー'], ['Ludlow', 'ラドロー'], ['Orchard', 'オーチャード'], ['Bleecker', 'ブリーカー'],
  ['Sullivan', 'サリヴァン'], ['Quinn', 'クイン'], ['Abbott', 'アボット'], ['Cohen', 'コーエン'], ['Murphy', 'マーフィー'], ['Santos', 'サントス'], ['Kimura', '木村'], ['Tanaka', '田中'], ['Mori & Hayes', '森ヘイズ'], ['Sato', '佐藤'],
  ['Lucky', 'ラッキー'], ['Sunrise', '日の出'], ['Two Rivers', '両川'], ['Liberty', '自由'], ['Harbor', '港'], ['Crossing', '交差点'], ['Midnight', '真夜中'], ['Lantern', '提灯'], ['Paper Crane', '折鶴'], ['Third Rail', '第三軌条'],
  ['Battery', '砲台'], ['Ferry', '渡し'], ['Canal', '運河'], ['Ember', '残り火'], ['Echo', 'エコー'], ['Static', 'ノイズ'], ['Velvet', 'ビロード'], ['Comet', '彗星'], ['Arcadia', 'アルカディア'], ['New Edo', '新江戸'],
];
