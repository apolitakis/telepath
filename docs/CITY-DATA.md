# What stands next to what in Manhattan and Tokyo

Alex asked on 1 January 2027 for open map data of both cities, and for which businesses and structures gather. This is what it says. `docs/WORLD.md` turns it into rules, and the store plan reads its numbers.

**Source:** Overture Maps, release 2026-12-16: 305,000 places, 250,000 buildings, parks and street furniture, inside Manhattan from the Battery to 96th Street and inside Tokyo from Shinagawa to Ikebukuro. Places with a confidence under 0.6 are left out, which keeps 196,000 of 90 kinds. Only counts are used, no names and no brands. Made again with `tools/geo` (`pull.py`, `measure.py`, `pairs.py`).

**How it's measured:** of everything within 100 meters of a shop, how much is of a kind, compared with the whole city. 1 is chance, 7 is seven times as much as chance.

## Shops that gather with their own kind

| Strongly, 7 and up | Clearly, 3 to 6 | A little, under 2: everywhere |
|---|---|---|
| Karaoke (Manhattan 11), fabric (11), korean food (7 and 12), jewelry (7 and 4), instruments (Tokyo 13), hobby shops (12), butchers (8 and 11), electronics (Tokyo 7), printers (Tokyo 7), metal works | Galleries, theaters, books (Tokyo 5), records (Tokyo 6), boutiques, shoes, bags, cosmetics, clubs, hotels, phones, Chinese food (Manhattan) | Cafes, convenience stores, pharmacies, hair, nails, massage, bakeries, sushi, ramen, bars, gyms, grocers, liquor |

A cluster is small. At 40 meters it is twice as strong as at 100, and at 300 meters half is gone. **A cluster is one or two blocks of one street, not a quarter.**

## Shops that gather with others

- **Together:** records with instruments 4.3, electronics with hobby shops 4.3, butchers with grocers 3.2, garages with metal works 2.9, clothes with boutiques, shoes, bags and cosmetics 2.2 to 2.7, theaters with cinemas 2.6, clubs with karaoke 2.4 and bars 2.2, jewelry with bags 2.2, fabric with clothes 2.2, live music with theaters 2.2, pets with laundries 2.1, hardware with garages 2.1, museums with universities 2.7 and galleries 2.0
- **Apart:** karaoke and schools 0.3, clubs and temples 0.4, shoes and parks 0.5, boutiques and temples 0.4, tattoos and parks 0.4, clubs and printers 0.4
- **Structures:** playgrounds lie in parks (5.4) and beside schools (3.4). Temples and churches stand near each other and near schools. Police boxes stand at stations (1.9)

## Neighborhoods

Height is the median, then the tallest one in twenty.

| Place | Houses per km² | Height, m | Front × depth, m | Places per km² | What it has more of than the city |
|---|---|---|---|---|---|
| Financial District | 574 | 86, 154 | 29 × 35 | 3,700 | Lawyers 3.2, banks 2.0, offices |
| Tribeca | 1,000 | 27, 50 | 21 × 29 | 2,000 | Galleries 2.7, cinemas 2.4, furniture 2.0 |
| SoHo | 1,611 | 26, 39 | 23 × 29 | 4,700 | Clothes 4.5, shoes 4.4, boutiques 4.2 |
| Chelsea | 1,308 | 20, 45 | 17 × 22 | 1,400 | Galleries 6.5 |
| East Village | 1,916 | 19, 23 | 18 × 23 | 2,400 | Ramen 4.0, curry 3.9, tattoos 3.0, records 2.6 |
| Chinatown | 1,645 | 20, 29 | 15 × 23 | 4,000 | Temples 11, Chinese food 9, tea 6, butchers 4.5 |
| Garment District | 798 | 66, 109 | 28 × 34 | 6,500 | Fabric 11, printers 3.2 |
| Diamond District | 923 | 62, 125 | 26 × 32 | 10,000 | Jewelry 16.5 |
| Times Square | 824 | 35, 159 | 26 × 32 | 3,400 | Theaters 9, hotels 4.5, gifts 3.8 |
| Koreatown | 915 | 49, 77 | 28 × 33 | 9,100 | Karaoke 17, Korean food 14.5 |
| Ginza | 1,954 | 43, 66 | 15 × 18 | 10,400 | Jewelry 4.7, bags 3.8, galleries 2.3 |
| Marunouchi | 190 | 86, 195 | 32 × 46 | 3,000 | Bags 7, gifts 6, sweets 5, station shops |
| Shibuya | 1,695 | 31, 42 | 13 × 17 | 8,500 | Instruments 4, records 4, karaoke 2.1 |
| Kabukicho | 2,801 | 34, 52 | 11 × 15 | 9,500 | Clubs 5, karaoke 4, bars 4 |
| Akihabara | 2,333 | 29, 36 | 9 × 14 | 4,400 | Hobby shops 22, electronics 17.5, phones 7 |
| Jimbocho | 2,702 | 29, 36 | 11 × 14 | 3,700 | Books 13, records 4.6, curry |
| Ueno market | 2,709 | 22, 36 | 9 × 14 | 7,000 | Bags, shoes, butchers, izakaya |
| Harajuku | 2,640 | 20, 34 | 13 × 15 | 4,800 | Boutiques 5.6, clothes 5, vintage 4.4, hair 3.9 |
| Shin-Okubo | 3,883 | 17, 30 | 9 × 14 | 2,800 | Korean food 26, instruments 8, hotels 4 |
| Roppongi | 1,709 | 33, 63 | 12 × 15 | 4,000 | Clubs 6, karaoke 3, cocktails 2.6 |
| Kappabashi | 5,597 | 14, 28 | 8 × 11 | 1,000 | Hardware 11, kitchen and furniture 8, temples 7 |
| Yanaka | 3,993 | 14, 43 | 11 × 12 | 1,100 | Temples 4.6, florists 3.9, bakeries |

Heights in Tokyo are known for only a third of the houses, mostly tall ones, so its real medians are lower.

## What that means for the game's city

1. **The width of a front tells the country and the age of a street.** Manhattan's are 15 to 29 meters, Tokyo's 8 to 15. Where old Tokyo would be, a block needs three times as many houses
2. **Shops go up as well as along.** Kabukicho has over three places per house. Bars, karaoke, clinics and salons sit on upper floors, each with its name on the sign that hangs off the corner
3. **A tall district is empty at its feet.** Marunouchi has 190 houses on a square kilometer, and its shops are in the station under it
4. **Every street has the same base:** cafes, convenience stores, hair, pharmacies, bars. Clusters come on top of it
