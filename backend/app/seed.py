from datetime import date, datetime, timedelta, timezone
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import (
    Amenity,
    BookedNight,
    Booking,
    Listing,
    ListingAmenity,
    ListingPhoto,
    Review,
    User,
    Wishlist,
)

# Verified 200 OK Unsplash photo pools (all verified via HTTP HEAD)
PHOTOS_VILLA_EXT = [
    "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=80",
]

PHOTOS_INTERIOR = [
    "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1536376072261-38c75010e6c9?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=80",
]

PHOTOS_ROOMS = [
    "https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1617325247661-675ab4b64ae2?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1620626011761-996317b8d101?auto=format&fit=crop&w=1200&q=80",
]

PHOTOS_CABINS = [
    "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1542718610-a1d656d1884c?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1587061949409-02df41d5e562?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80",
]

PHOTOS_COASTAL_CITY = [
    "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1499678329028-101435549a4e?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&fit=crop&w=1200&q=80",
]

AVATARS = [
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80",
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=256&q=80",
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80",
    "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=256&q=80",
    "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=256&q=80",
    "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=256&q=80",
]


def _pick_photos(primary_pool: list[str], idx: int) -> list[str]:
    """Assemble 5 distinct architectural/interior photos per listing."""
    return [
        primary_pool[idx % len(primary_pool)],
        PHOTOS_INTERIOR[idx % len(PHOTOS_INTERIOR)],
        PHOTOS_ROOMS[idx % len(PHOTOS_ROOMS)],
        PHOTOS_ROOMS[(idx + 4) % len(PHOTOS_ROOMS)],
        PHOTOS_VILLA_EXT[(idx + 2) % len(PHOTOS_VILLA_EXT)],
    ]


def seed_if_empty(db: Session) -> None:
    """Populate realistic sample marketplace data once when the database is empty."""
    existing_users = db.scalar(select(func.count(User.id)))
    if existing_users and existing_users > 0:
        return

    now = datetime.now(timezone.utc)
    users = [
        User(
            name="Elena Rostova",
            email="elena@staylo.demo",
            avatar_url=AVATARS[0],
            is_host=True,
            is_superhost=True,
            joined_at=now - timedelta(days=1120),
        ),
        User(
            name="Kenji Takahashi",
            email="kenji@staylo.demo",
            avatar_url=AVATARS[1],
            is_host=True,
            is_superhost=True,
            joined_at=now - timedelta(days=940),
        ),
        User(
            name="Maya Alvarez",
            email="maya@staylo.demo",
            avatar_url=AVATARS[2],
            is_host=True,
            is_superhost=False,
            joined_at=now - timedelta(days=680),
        ),
        User(
            name="Lucas Lindqvist",
            email="lucas@staylo.demo",
            avatar_url=AVATARS[3],
            is_host=True,
            is_superhost=False,
            joined_at=now - timedelta(days=520),
        ),
        User(
            name="Sofia Chen",
            email="sofia@staylo.demo",
            avatar_url=AVATARS[4],
            is_host=False,
            is_superhost=False,
            joined_at=now - timedelta(days=410),
        ),
        User(
            name="Marcus Vance",
            email="marcus@staylo.demo",
            avatar_url=AVATARS[5],
            is_host=False,
            is_superhost=False,
            joined_at=now - timedelta(days=300),
        ),
        User(
            name="Aria Patel",
            email="aria@staylo.demo",
            avatar_url=AVATARS[6],
            is_host=False,
            is_superhost=False,
            joined_at=now - timedelta(days=190),
        ),
    ]
    db.add_all(users)
    db.flush()

    amenities_data = [
        ("Fast Wi-Fi", "wifi"),
        ("Full Kitchen", "utensils"),
        ("Washer", "washing-machine"),
        ("Air conditioning", "snowflake"),
        ("Dedicated workspace", "laptop"),
        ("Free parking", "car"),
        ("Private pool", "waves"),
        ("Hot tub", "sparkles"),
        ("EV charger", "zap"),
        ("Gym access", "dumbbell"),
        ("Indoor fireplace", "flame"),
        ("Patio or balcony", "sun"),
        ("Beach access", "umbrella"),
        ("Self check-in", "key-round"),
    ]
    amenities = [Amenity(name=name, icon=icon) for name, icon in amenities_data]
    db.add_all(amenities)
    db.flush()

    # 32 varied listings across 8 cities, 8 categories, 6 property types
    listing_specs = [
        # Lisbon (4)
        (0, "Sunlit Alfama Terraced Loft", "Apartment", "Cityscape", "Lisbon", "Portugal", 38.7117, -9.1303, 165, 45, 4, 2, 2, 1.5, PHOTOS_COASTAL_CITY, [0, 1, 2, 3, 4, 11, 13]),
        (0, "Chiado Designer Architectural Flat", "Loft", "Design", "Lisbon", "Portugal", 38.7106, -9.1422, 195, 50, 4, 2, 2, 2.0, PHOTOS_INTERIOR, [0, 1, 3, 4, 11, 13]),
        (2, "Cascais Cliffside Ocean Villa", "Villa", "Beachfront", "Lisbon", "Portugal", 38.6979, -9.4215, 340, 85, 8, 4, 5, 3.5, PHOTOS_VILLA_EXT, [0, 1, 2, 3, 5, 6, 11, 12]),
        (0, "Principe Real Garden Townhouse", "Entire home", "Trending", "Lisbon", "Portugal", 38.7163, -9.1489, 230, 55, 6, 3, 3, 2.5, PHOTOS_VILLA_EXT, [0, 1, 2, 3, 4, 11, 13]),
        # Kyoto (4)
        (1, "Higashiyama Cedar Machiya House", "Entire home", "Design", "Kyoto", "Japan", 35.0037, 135.7785, 210, 40, 4, 2, 3, 1.5, PHOTOS_COASTAL_CITY, [0, 1, 2, 3, 4, 13]),
        (1, "Arashiyama Bamboo Grove Retreat", "Cottage", "Countryside", "Kyoto", "Japan", 35.0094, 135.6668, 175, 35, 3, 1, 2, 1.0, PHOTOS_CABINS, [0, 1, 3, 4, 11, 13]),
        (1, "Kamogawa Riverside Minimalist Suite", "Apartment", "Amazing views", "Kyoto", "Japan", 35.0116, 135.7712, 155, 30, 2, 1, 1, 1.0, PHOTOS_INTERIOR, [0, 1, 3, 4, 11, 13]),
        (1, "Gion Lantern Courtyard Residence", "Entire home", "Trending", "Kyoto", "Japan", 35.0030, 135.7751, 260, 60, 6, 3, 4, 2.0, PHOTOS_VILLA_EXT, [0, 1, 2, 3, 10, 11, 13]),
        # New York (4)
        (3, "SoHo Cast-Iron Penthouse Loft", "Loft", "Cityscape", "New York", "United States", 40.7233, -74.0030, 320, 75, 4, 2, 2, 2.0, PHOTOS_INTERIOR, [0, 1, 2, 3, 4, 9, 13]),
        (3, "West Village Brownstone Garden Suite", "Apartment", "Design", "New York", "United States", 40.7336, -74.0027, 255, 60, 4, 1, 2, 1.5, PHOTOS_INTERIOR, [0, 1, 3, 4, 10, 11, 13]),
        (3, "Brooklyn Heights Skyline Terrace", "Apartment", "Amazing views", "New York", "United States", 40.6960, -73.9933, 225, 50, 4, 2, 2, 1.0, PHOTOS_COASTAL_CITY, [0, 1, 2, 3, 4, 9, 11]),
        (3, "Tribeca Timber & Concrete Studio", "Loft", "Trending", "New York", "United States", 40.7163, -74.0086, 210, 45, 2, 1, 1, 1.0, PHOTOS_INTERIOR, [0, 1, 3, 4, 9, 13]),
        # Santorini (4)
        (0, "Oia Caldera Infinity Cave Villa", "Villa", "Amazing views", "Santorini", "Greece", 36.4618, 25.3753, 480, 95, 6, 3, 3, 3.0, PHOTOS_COASTAL_CITY, [0, 1, 3, 6, 7, 11, 13]),
        (0, "Imerovigli Sunset Plunge House", "Entire home", "Trending", "Santorini", "Greece", 36.4337, 25.4233, 390, 80, 4, 2, 2, 2.0, PHOTOS_COASTAL_CITY, [0, 1, 3, 6, 11, 13]),
        (0, "Pyrgos Whitewashed Cycladic Cottage", "Cottage", "Design", "Santorini", "Greece", 36.3831, 25.4488, 215, 45, 4, 2, 2, 1.5, PHOTOS_VILLA_EXT, [0, 1, 3, 4, 11, 13]),
        (2, "Perissa Black Sand Beachfront Suite", "Apartment", "Beachfront", "Santorini", "Greece", 36.3547, 25.4737, 185, 40, 3, 1, 2, 1.0, PHOTOS_COASTAL_CITY, [0, 1, 3, 5, 11, 12, 13]),
        # Reykjavik (4)
        (3, "Reykjavik Fjord Glass Aurora Cabin", "Cabin", "Cabins", "Reykjavik", "Iceland", 64.1466, -21.9426, 290, 65, 4, 2, 2, 1.5, PHOTOS_CABINS, [0, 1, 4, 5, 7, 8, 10, 13]),
        (3, "Seltjarnarnes Coastal Design Home", "Entire home", "Design", "Reykjavik", "Iceland", 64.1536, -22.0029, 245, 55, 5, 3, 3, 2.0, PHOTOS_VILLA_EXT, [0, 1, 2, 4, 5, 7, 10, 13]),
        (3, "Thingvellir Lakeside Timber Lodge", "Cabin", "Lakefront", "Reykjavik", "Iceland", 64.2559, -21.1299, 275, 60, 6, 3, 4, 2.0, PHOTOS_CABINS, [0, 1, 5, 7, 10, 11, 13]),
        (3, "Hallgrimskirkja Nordics Loft", "Apartment", "Cityscape", "Reykjavik", "Iceland", 64.1417, -21.9266, 165, 35, 2, 1, 1, 1.0, PHOTOS_INTERIOR, [0, 1, 2, 4, 13]),
        # Tulum (4)
        (2, "Tulum Soliman Bay Beachfront Palapa", "Villa", "Beachfront", "Tulum", "Mexico", 20.2735, -87.3879, 410, 90, 8, 4, 4, 4.0, PHOTOS_COASTAL_CITY, [0, 1, 3, 5, 6, 11, 12, 13]),
        (2, "Aldea Zama Jungle Pool Casita", "Entire home", "Trending", "Tulum", "Mexico", 20.2054, -87.4567, 195, 45, 4, 2, 2, 2.0, PHOTOS_VILLA_EXT, [0, 1, 3, 4, 6, 11, 13]),
        (2, "Cenote Edge Eco-Luxury Villa", "Villa", "Design", "Tulum", "Mexico", 20.2114, -87.4654, 335, 75, 6, 3, 3, 3.0, PHOTOS_VILLA_EXT, [0, 1, 3, 6, 7, 11, 13]),
        (2, "Sian Ka'an Lagoon Waterfront Cabin", "Cabin", "Lakefront", "Tulum", "Mexico", 20.0680, -87.4790, 240, 50, 4, 2, 2, 1.5, PHOTOS_CABINS, [0, 1, 5, 11, 12, 13]),
        # Zermatt (4)
        (1, "Matterhorn View Alpine Chalet", "Cabin", "Cabins", "Zermatt", "Switzerland", 46.0207, 7.7491, 460, 110, 8, 4, 5, 3.5, PHOTOS_CABINS, [0, 1, 2, 4, 7, 10, 11, 13]),
        (1, "Findeln Glacier Panorama Cabin", "Cabin", "Amazing views", "Zermatt", "Switzerland", 46.0132, 7.7720, 380, 90, 6, 3, 3, 2.5, PHOTOS_CABINS, [0, 1, 4, 7, 10, 11, 13]),
        (0, "Zermatt Village Timber Loft", "Apartment", "Countryside", "Zermatt", "Switzerland", 46.0219, 7.7478, 250, 60, 4, 2, 2, 1.5, PHOTOS_INTERIOR, [0, 1, 2, 4, 10, 11, 13]),
        (1, "Taschalp High-Altitude Stone Cottage", "Cottage", "Cabins", "Zermatt", "Switzerland", 46.0686, 7.7982, 215, 50, 4, 2, 2, 1.0, PHOTOS_CABINS, [0, 1, 5, 10, 11, 13]),
        # Cape Town (4)
        (2, "Camps Bay Atlantic Glass Villa", "Villa", "Beachfront", "Cape Town", "South Africa", -33.9508, 18.3778, 520, 120, 10, 5, 6, 4.5, PHOTOS_VILLA_EXT, [0, 1, 2, 3, 5, 6, 9, 11, 12]),
        (2, "Table Mountain Ridge Architect House", "Entire home", "Amazing views", "Cape Town", "South Africa", -33.9410, 18.4090, 310, 70, 6, 3, 3, 2.5, PHOTOS_VILLA_EXT, [0, 1, 2, 4, 5, 6, 11, 13]),
        (0, "Constantia Vineyard Estate Cottage", "Cottage", "Countryside", "Cape Town", "South Africa", -34.0279, 18.4237, 180, 40, 4, 2, 2, 2.0, PHOTOS_VILLA_EXT, [0, 1, 2, 4, 5, 10, 11, 13]),
        (2, "Sea Point Promenade Sunlit Studio", "Apartment", "Cityscape", "Cape Town", "South Africa", -33.9173, 18.3879, 125, 30, 2, 1, 1, 1.0, PHOTOS_INTERIOR, [0, 1, 3, 4, 11, 13]),
    ]

    descriptions = [
        "Wake up to sweeping natural light and thoughtfully curated architectural details. Designed for unhurried mornings, the space pairs warm natural materials with high-speed Wi-Fi, an expansive chef's kitchen, and seamless indoor-outdoor living just minutes from local cafes and landmarks.",
        "Tucked into one of the neighborhood's most sought-after corners, this serene retreat blends boutique hotel comfort with the warmth of a lived-in home. Enjoy plush linens, artisanal coffee gear, a dedicated workspace, and quiet evenings on your private terrace.",
        "Built to frame unforgettable panoramic views from every room, this residence offers open-concept living, floor-to-ceiling glass, bespoke furnishings, and effortless self check-in. Ideal for remote workers, couples, or small families seeking an inspiring escape.",
        "Step into a calm sanctuary crafted with local stone, timber, and soft textures. Relax after a day of exploring with a deep soaking tub, curated local guidebook, fast fiber internet, and serene sleeping quarters designed for deep rest.",
    ]

    listings: list[Listing] = []
    for idx, spec in enumerate(listing_specs):
        (
            host_idx,
            title,
            prop_type,
            category,
            city,
            country,
            lat,
            lng,
            price,
            cleaning,
            max_guests,
            bedrooms,
            beds,
            baths,
            photo_pool,
            amenity_idxs,
        ) = spec

        listing = Listing(
            host_id=users[host_idx].id,
            title=title,
            description=descriptions[idx % len(descriptions)],
            property_type=prop_type,
            category=category,
            city=city,
            country=country,
            lat=lat,
            lng=lng,
            price_per_night=price,
            cleaning_fee=cleaning,
            max_guests=max_guests,
            bedrooms=bedrooms,
            beds=beds,
            baths=baths,
            created_at=now - timedelta(days=200 - idx * 3),
        )
        db.add(listing)
        db.flush()
        listings.append(listing)

        for pos, url in enumerate(_pick_photos(photo_pool, idx)):
            db.add(ListingPhoto(listing_id=listing.id, url=url, position=pos))

        for a_idx in amenity_idxs:
            db.add(ListingAmenity(listing_id=listing.id, amenity_id=amenities[a_idx].id))

    db.flush()

    today = date.today()
    guests = [users[4], users[5], users[6]]

    def create_seed_booking(
        listing: Listing,
        guest: User,
        offset_start: int,
        nights_count: int,
        guests_count: int,
        status: str = "confirmed",
    ) -> Booking:
        check_in = today + timedelta(days=offset_start)
        check_out = check_in + timedelta(days=nights_count)
        subtotal = listing.price_per_night * nights_count
        service_fee = round(subtotal * 0.14)
        total = subtotal + listing.cleaning_fee + service_fee
        booking = Booking(
            listing_id=listing.id,
            guest_id=guest.id,
            check_in=check_in,
            check_out=check_out,
            guests=min(guests_count, listing.max_guests),
            nights=nights_count,
            nightly_price=listing.price_per_night,
            cleaning_fee=listing.cleaning_fee,
            service_fee=service_fee,
            total=total,
            status=status,
            created_at=now - timedelta(days=max(1, abs(offset_start) + 5)),
        )
        db.add(booking)
        db.flush()
        if status == "confirmed":
            for d in range(nights_count):
                db.add(
                    BookedNight(
                        listing_id=listing.id,
                        night=check_in + timedelta(days=d),
                        booking_id=booking.id,
                    )
                )
        return booking

    # Past completed stays
    past_b1 = create_seed_booking(listings[0], guests[0], -45, 4, 2)
    past_b2 = create_seed_booking(listings[4], guests[1], -32, 3, 2)
    past_b3 = create_seed_booking(listings[8], guests[2], -25, 5, 3)
    past_b4 = create_seed_booking(listings[12], guests[0], -18, 3, 4)
    past_b5 = create_seed_booking(listings[16], guests[1], -12, 4, 2)

    # Upcoming confirmed stays (blocks dates for calendar & search availability)
    create_seed_booking(listings[0], guests[0], 5, 4, 2)
    create_seed_booking(listings[1], guests[1], 3, 3, 2)
    create_seed_booking(listings[4], guests[0], 10, 5, 2)
    create_seed_booking(listings[8], guests[2], 7, 4, 2)
    create_seed_booking(listings[12], guests[1], 14, 3, 4)
    create_seed_booking(listings[20], guests[0], 20, 5, 4)
    create_seed_booking(listings[24], guests[2], 6, 4, 4)

    # Cancelled stay example (does not block dates)
    create_seed_booking(listings[2], guests[0], 25, 3, 2, status="cancelled")

    # Realistic reviews across listings
    sample_comments = [
        "Spotless space and the morning light over the terrace was unforgettable. Elena's local cafe recommendations made the trip.",
        "Even better than the photos. Super quiet at night, fast Wi-Fi for remote work, and seamless self check-in.",
        "Incredible architecture and thoughtful touches everywhere—from fresh pour-over coffee to plush towels.",
        "The view alone is worth the stay. Everything was immaculate and communication with the host was effortless.",
        "Lovely neighborhood walkability, super comfortable bed, and a kitchen stocked with everything we needed.",
    ]

    seed_reviews = [
        (listings[0].id, guests[0].id, past_b1.id, 5, sample_comments[0], 40),
        (listings[4].id, guests[1].id, past_b2.id, 5, sample_comments[1], 28),
        (listings[8].id, guests[2].id, past_b3.id, 5, sample_comments[2], 19),
        (listings[12].id, guests[0].id, past_b4.id, 5, sample_comments[3], 14),
        (listings[16].id, guests[1].id, past_b5.id, 4, sample_comments[4], 7),
    ]
    for l_id, a_id, b_id, rating, comment, days_ago in seed_reviews:
        db.add(
            Review(
                listing_id=l_id,
                author_id=a_id,
                booking_id=b_id,
                rating=rating,
                comment=comment,
                created_at=now - timedelta(days=days_ago),
            )
        )

    # Additional reviews across all 32 listings so cards show rich ratings
    for idx, listing in enumerate(listings):
        # Give almost every listing 1-2 reviews (skip 2 listings so "New" badge appears naturally too!)
        if idx in (19, 31):
            continue
        author_a = guests[idx % len(guests)]
        db.add(
            Review(
                listing_id=listing.id,
                author_id=author_a.id,
                booking_id=None,
                rating=5 if idx % 4 != 3 else 4,
                comment=sample_comments[(idx + 1) % len(sample_comments)],
                created_at=now - timedelta(days=10 + idx),
            )
        )
        if idx % 2 == 0:
            author_b = guests[(idx + 1) % len(guests)]
            db.add(
                Review(
                    listing_id=listing.id,
                    author_id=author_b.id,
                    booking_id=None,
                    rating=5 if idx % 6 != 0 else 4,
                    comment=sample_comments[(idx + 2) % len(sample_comments)],
                    created_at=now - timedelta(days=20 + idx),
                )
            )

    # Initial wishlist items for demo guests
    db.add_all([
        Wishlist(user_id=guests[0].id, listing_id=listings[0].id),
        Wishlist(user_id=guests[0].id, listing_id=listings[12].id),
        Wishlist(user_id=guests[0].id, listing_id=listings[24].id),
        Wishlist(user_id=guests[1].id, listing_id=listings[4].id),
        Wishlist(user_id=guests[2].id, listing_id=listings[8].id),
    ])

    db.commit()
