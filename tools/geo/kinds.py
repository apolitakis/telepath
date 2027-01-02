K='''ramen: ramen_restaurant noodles_restaurant soba udon
sushi: sushi_restaurant
izakaya: sake_bar izakaya
washoku: japanese_restaurant donburi tempura
grill: barbecue_restaurant yakitori steakhouse
chinese: chinese_restaurant dim_sum_restaurant
korean: korean_restaurant
italian: italian_restaurant pizza_restaurant
curry: indian_restaurant himalayan_nepalese_restaurant
southeast: thai_restaurant vietnamese_restaurant
burger: burger_restaurant fast_food_restaurant chicken_restaurant
deli: delicatessen sandwich_shop bagel_shop
mexican: mexican_restaurant taco_restaurant
bakery: bakery
cafe: cafe coffee_shop
tea: bubble_tea_shop tea_room
sweets: dessert_shop ice_cream_shop candy_store chocolatier
bar: bar sports_bar
cocktails: cocktail_bar wine_bar
beer: beer_bar pub
club: dance_club lounge nightlife_venue
karaoke: karaoke_venue
livehouse: music_venue
theatre: theatre_venue performing_arts_venue
cinema: movie_theater
gallery: art_gallery
books: bookstore comic_books_store
records: music_and_dvd_store
camera: camera_and_photography_store
electronics: electronics_store computer_store
phones: mobile_phone_store
hobby: hobby_shop toy_store video_game_store
instruments: musical_instrument_store
crafts: arts_crafts_and_hobby_store framing_store
fabric: fabric_store
clothes: clothing_store womens_clothing_store mens_clothing_store fashion_and_apparel_store
boutique: fashion_boutique fashion_accessories_store
vintage: second_hand_store second_hand_clothing_store antique_store
shoes: shoe_store
bags: luggage_store handbag_store
jewelry: jewelry_store diamond_dealer watch_store
cosmetics: cosmetics_and_fragrance_store beauty_supply_store
eyewear: eyewear_store optometry
florist: florist flowers_and_gifts_store
gifts: gift_shop
furniture: furniture_store home_goods_store lighting_store
hardware: hardware_store building_supply_store
metalwork: metal_supplier industrial_equipment_manufacturer
hair: hair_salon barber
nails: nail_salon beauty_salon
massage: massage_therapy spa day_spa
gym: gym fitness_trainer
yoga: yoga_studio pilates_studio dance_studio
dojo: martial_arts_club
tattoo: tattoo_and_piercing
pharmacy: pharmacy drugstore
dentist: dental_clinic general_dentistry
clinic: doctors_office internal_medicine
acupuncture: acupuncture chiropractic
vet: veterinarian pet_store
laundry: dry_cleaning laundromat laundry_service
konbini: convenience_store
grocer: grocery_store produce_store
butcher: butcher_shop seafood_market
liquor: liquor_store beer_wine_spirits_store
tobacco: tobacco_shop smoke_and_vape_store
bank: bank bank_or_credit_union
realtor: real_estate_agent real_estate_service
lawyer: attorney_or_law_firm legal_service
office: corporate_or_business_office information_technology_company software_development
printer: printing_service
garage: automotive_repair automotive_service
bikes: bike_store
parking: parking parking_garage
hotel: hotel
locker: package_locker luggage_storage
post: post_office
station: train_station metro_station
temple: buddhist_place_of_worship shrine
church: christian_place_of_worship
police: police_station
school: elementary_school high_school
university: college_university
museum: museum art_museum
department: department_store shopping_mall
park: park
playground: playground'''
KIND={}
for l in K.split('\n'):
    k,v=l.split(': ')
    for p in v.split(): KIND[p]=k
NAMES=[l.split(':')[0] for l in K.split('\n')]
