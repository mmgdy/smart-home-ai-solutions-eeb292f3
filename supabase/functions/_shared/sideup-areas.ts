// Official SideUp Egypt 246 serviceable areas (from GET /api/merchants/cities-with-areas)
// Used for resolving (governorate, city, address) to SideUp's required integer area_id,
// with optional live refresh from SideUp's public cities-with-areas endpoint.

export interface SideUpArea {
  id: number;
  name: string;
  city: string;
}

export const SIDEUP_EGYPT_AREAS: readonly SideUpArea[] = [
  {
    "id": 121,
    "name": "Bab Sharqi",
    "city": "Alexandria"
  },
  {
    "id": 122,
    "name": "Borg El Arab",
    "city": "Alexandria"
  },
  {
    "id": 116,
    "name": "El Amreya",
    "city": "Alexandria"
  },
  {
    "id": 117,
    "name": "El Attarin",
    "city": "Alexandria"
  },
  {
    "id": 113,
    "name": "El Dekheila",
    "city": "Alexandria"
  },
  {
    "id": 112,
    "name": "El Gomrok",
    "city": "Alexandria"
  },
  {
    "id": 118,
    "name": "El Labban",
    "city": "Alexandria"
  },
  {
    "id": 120,
    "name": "El Mansheya",
    "city": "Alexandria"
  },
  {
    "id": 119,
    "name": "El Montazah",
    "city": "Alexandria"
  },
  {
    "id": 114,
    "name": "El Raml",
    "city": "Alexandria"
  },
  {
    "id": 124,
    "name": "Karmouz",
    "city": "Alexandria"
  },
  {
    "id": 126,
    "name": "Mina El Basal",
    "city": "Alexandria"
  },
  {
    "id": 125,
    "name": "Moharam Bek",
    "city": "Alexandria"
  },
  {
    "id": 115,
    "name": "North Coast",
    "city": "Alexandria"
  },
  {
    "id": 123,
    "name": "Sidi Gaber",
    "city": "Alexandria"
  },
  {
    "id": 127,
    "name": "Abu Simbel",
    "city": "Aswan"
  },
  {
    "id": 129,
    "name": "Daraw",
    "city": "Aswan"
  },
  {
    "id": 128,
    "name": "Edfu",
    "city": "Aswan"
  },
  {
    "id": 130,
    "name": "Kom Ombo",
    "city": "Aswan"
  },
  {
    "id": 131,
    "name": "Abnub",
    "city": "Asyut"
  },
  {
    "id": 132,
    "name": "Abu Tig",
    "city": "Asyut"
  },
  {
    "id": 140,
    "name": "Asyut City",
    "city": "Asyut"
  },
  {
    "id": 137,
    "name": "Dairut",
    "city": "Asyut"
  },
  {
    "id": 133,
    "name": "El Badari",
    "city": "Asyut"
  },
  {
    "id": 135,
    "name": "El Fath",
    "city": "Asyut"
  },
  {
    "id": 134,
    "name": "El Ghanayem",
    "city": "Asyut"
  },
  {
    "id": 136,
    "name": "El Qusiya",
    "city": "Asyut"
  },
  {
    "id": 141,
    "name": "Manfalut",
    "city": "Asyut"
  },
  {
    "id": 142,
    "name": "Manqabad",
    "city": "Asyut"
  },
  {
    "id": 138,
    "name": "Sahel Selim",
    "city": "Asyut"
  },
  {
    "id": 139,
    "name": "Sidfa",
    "city": "Asyut"
  },
  {
    "id": 144,
    "name": "Abu El Matamir",
    "city": "Behira"
  },
  {
    "id": 143,
    "name": "Abu Hummus",
    "city": "Behira"
  },
  {
    "id": 157,
    "name": "Badr Center",
    "city": "Behira"
  },
  {
    "id": 152,
    "name": "Damanhur",
    "city": "Behira"
  },
  {
    "id": 145,
    "name": "Edku",
    "city": "Behira"
  },
  {
    "id": 147,
    "name": "El Delengat",
    "city": "Behira"
  },
  {
    "id": 149,
    "name": "El Mahmoudiya",
    "city": "Behira"
  },
  {
    "id": 150,
    "name": "El Nubariya",
    "city": "Behira"
  },
  {
    "id": 148,
    "name": "El Rahmaniya",
    "city": "Behira"
  },
  {
    "id": 151,
    "name": "Hosh Issa",
    "city": "Behira"
  },
  {
    "id": 146,
    "name": "Itay El Barud",
    "city": "Behira"
  },
  {
    "id": 155,
    "name": "Kafr El Dawwar",
    "city": "Behira"
  },
  {
    "id": 156,
    "name": "Kom Hamada",
    "city": "Behira"
  },
  {
    "id": 153,
    "name": "Rosetta",
    "city": "Behira"
  },
  {
    "id": 154,
    "name": "Shubrakhit",
    "city": "Behira"
  },
  {
    "id": 158,
    "name": "Wadi El Natrun",
    "city": "Behira"
  },
  {
    "id": 165,
    "name": "Beni Suef Center",
    "city": "Benisuif"
  },
  {
    "id": 164,
    "name": "Beni Suef City",
    "city": "Benisuif"
  },
  {
    "id": 162,
    "name": "Biba",
    "city": "Benisuif"
  },
  {
    "id": 160,
    "name": "El Fashn",
    "city": "Benisuif"
  },
  {
    "id": 161,
    "name": "El Wasta",
    "city": "Benisuif"
  },
  {
    "id": 159,
    "name": "Ihnasiya",
    "city": "Benisuif"
  },
  {
    "id": 166,
    "name": "Nasser",
    "city": "Benisuif"
  },
  {
    "id": 163,
    "name": "Sumusta",
    "city": "Benisuif"
  },
  {
    "id": 97,
    "name": "15 of may city",
    "city": "Cairo"
  },
  {
    "id": 73,
    "name": "5th settlement",
    "city": "Cairo"
  },
  {
    "id": 36,
    "name": "Abbaseya",
    "city": "Cairo"
  },
  {
    "id": 190,
    "name": "Abdeen",
    "city": "Cairo"
  },
  {
    "id": 94,
    "name": "ain shams",
    "city": "Cairo"
  },
  {
    "id": 95,
    "name": "al mataria",
    "city": "Cairo"
  },
  {
    "id": 176,
    "name": "Amiriya",
    "city": "Cairo"
  },
  {
    "id": 175,
    "name": "Azbakeya",
    "city": "Cairo"
  },
  {
    "id": 93,
    "name": "badr city",
    "city": "Cairo"
  },
  {
    "id": 188,
    "name": "Dar El Salam",
    "city": "Cairo"
  },
  {
    "id": 32,
    "name": "Downtown",
    "city": "Cairo"
  },
  {
    "id": 177,
    "name": "El Basatin",
    "city": "Cairo"
  },
  {
    "id": 178,
    "name": "El Gamaliya",
    "city": "Cairo"
  },
  {
    "id": 179,
    "name": "El Khalifa",
    "city": "Cairo"
  },
  {
    "id": 71,
    "name": "El Manyal",
    "city": "Cairo"
  },
  {
    "id": 185,
    "name": "El Nozha",
    "city": "Cairo"
  },
  {
    "id": 88,
    "name": "el salam city",
    "city": "Cairo"
  },
  {
    "id": 181,
    "name": "El Sayeda Zeinab",
    "city": "Cairo"
  },
  {
    "id": 182,
    "name": "El Sharabiya",
    "city": "Cairo"
  },
  {
    "id": 186,
    "name": "El Waily",
    "city": "Cairo"
  },
  {
    "id": 180,
    "name": "El Zeitoun",
    "city": "Cairo"
  },
  {
    "id": 98,
    "name": "el-marg",
    "city": "Cairo"
  },
  {
    "id": 106,
    "name": "gesr al suez",
    "city": "Cairo"
  },
  {
    "id": 187,
    "name": "Hadayek El Qobba",
    "city": "Cairo"
  },
  {
    "id": 11,
    "name": "Heliopolis",
    "city": "Cairo"
  },
  {
    "id": 85,
    "name": "Helwan",
    "city": "Cairo"
  },
  {
    "id": 184,
    "name": "Katameya",
    "city": "Cairo"
  },
  {
    "id": 16,
    "name": "Maadi",
    "city": "Cairo"
  },
  {
    "id": 29,
    "name": "Madinaty",
    "city": "Cairo"
  },
  {
    "id": 17,
    "name": "Mokatam",
    "city": "Cairo"
  },
  {
    "id": 195,
    "name": "Moon City",
    "city": "Cairo"
  },
  {
    "id": 193,
    "name": "Mostakbal City",
    "city": "Cairo"
  },
  {
    "id": 12,
    "name": "Nasr City",
    "city": "Cairo"
  },
  {
    "id": 111,
    "name": "New Administrative Capital",
    "city": "Cairo"
  },
  {
    "id": 13,
    "name": "New Cairo",
    "city": "Cairo"
  },
  {
    "id": 192,
    "name": "Nile Corniche",
    "city": "Cairo"
  },
  {
    "id": 194,
    "name": "Old Cairo",
    "city": "Cairo"
  },
  {
    "id": 191,
    "name": "Qasr El Nil",
    "city": "Cairo"
  },
  {
    "id": 26,
    "name": "Rehab",
    "city": "Cairo"
  },
  {
    "id": 33,
    "name": "sherouk city",
    "city": "Cairo"
  },
  {
    "id": 37,
    "name": "Shubra",
    "city": "Cairo"
  },
  {
    "id": 189,
    "name": "Tora",
    "city": "Cairo"
  },
  {
    "id": 18,
    "name": "Zamalek",
    "city": "Cairo"
  },
  {
    "id": 196,
    "name": "Aga",
    "city": "Dakahlia"
  },
  {
    "id": 200,
    "name": "Belqas",
    "city": "Dakahlia"
  },
  {
    "id": 201,
    "name": "Dekernes",
    "city": "Dakahlia"
  },
  {
    "id": 198,
    "name": "El Manzala",
    "city": "Dakahlia"
  },
  {
    "id": 197,
    "name": "El Senbellawein",
    "city": "Dakahlia"
  },
  {
    "id": 199,
    "name": "Mansoura",
    "city": "Dakahlia"
  },
  {
    "id": 204,
    "name": "Minyet El Nasr",
    "city": "Dakahlia"
  },
  {
    "id": 205,
    "name": "Mit Ghamr",
    "city": "Dakahlia"
  },
  {
    "id": 202,
    "name": "Sherbin",
    "city": "Dakahlia"
  },
  {
    "id": 203,
    "name": "Talkha",
    "city": "Dakahlia"
  },
  {
    "id": 206,
    "name": "El Zarqa",
    "city": "Dommyat"
  },
  {
    "id": 209,
    "name": "Ezbet El Borg",
    "city": "Dommyat"
  },
  {
    "id": 210,
    "name": "Faraskour",
    "city": "Dommyat"
  },
  {
    "id": 211,
    "name": "Kafr El Battikh",
    "city": "Dommyat"
  },
  {
    "id": 212,
    "name": "Kafr Saad",
    "city": "Dommyat"
  },
  {
    "id": 207,
    "name": "New Damietta",
    "city": "Dommyat"
  },
  {
    "id": 208,
    "name": "Ras El Bar",
    "city": "Dommyat"
  },
  {
    "id": 31,
    "name": "10th of ramadan city",
    "city": "El Sharkia"
  },
  {
    "id": 213,
    "name": "Abu Hammad",
    "city": "El Sharkia"
  },
  {
    "id": 214,
    "name": "Abu Kebir",
    "city": "El Sharkia"
  },
  {
    "id": 215,
    "name": "Awlad Saqr",
    "city": "El Sharkia"
  },
  {
    "id": 223,
    "name": "Belbeis",
    "city": "El Sharkia"
  },
  {
    "id": 224,
    "name": "Diyarb Negm",
    "city": "El Sharkia"
  },
  {
    "id": 217,
    "name": "El Husseiniya",
    "city": "El Sharkia"
  },
  {
    "id": 216,
    "name": "El Ibrahimiya",
    "city": "El Sharkia"
  },
  {
    "id": 221,
    "name": "El Qurein",
    "city": "El Sharkia"
  },
  {
    "id": 226,
    "name": "Faqous",
    "city": "El Sharkia"
  },
  {
    "id": 230,
    "name": "Hehia",
    "city": "El Sharkia"
  },
  {
    "id": 222,
    "name": "Inshas El Raml",
    "city": "El Sharkia"
  },
  {
    "id": 227,
    "name": "Kafr Saqr",
    "city": "El Sharkia"
  },
  {
    "id": 228,
    "name": "Mashtoul El Souq",
    "city": "El Sharkia"
  },
  {
    "id": 229,
    "name": "Minya El Qamh",
    "city": "El Sharkia"
  },
  {
    "id": 219,
    "name": "New Salhia",
    "city": "El Sharkia"
  },
  {
    "id": 220,
    "name": "Old Salhia",
    "city": "El Sharkia"
  },
  {
    "id": 225,
    "name": "San El Hagar",
    "city": "El Sharkia"
  },
  {
    "id": 218,
    "name": "Zagazig",
    "city": "El Sharkia"
  },
  {
    "id": 231,
    "name": "Abshaway",
    "city": "Fayoum"
  },
  {
    "id": 232,
    "name": "Etsa",
    "city": "Fayoum"
  },
  {
    "id": 236,
    "name": "Fayoum Center",
    "city": "Fayoum"
  },
  {
    "id": 235,
    "name": "Fayoum City",
    "city": "Fayoum"
  },
  {
    "id": 233,
    "name": "Senours",
    "city": "Fayoum"
  },
  {
    "id": 234,
    "name": "Tamiya",
    "city": "Fayoum"
  },
  {
    "id": 237,
    "name": "Youssef El Seddik",
    "city": "Fayoum"
  },
  {
    "id": 240,
    "name": "Basyoun",
    "city": "Gharbia"
  },
  {
    "id": 239,
    "name": "El Mahalla El Kubra",
    "city": "Gharbia"
  },
  {
    "id": 238,
    "name": "El Santa",
    "city": "Gharbia"
  },
  {
    "id": 245,
    "name": "Kafr El Zayat",
    "city": "Gharbia"
  },
  {
    "id": 244,
    "name": "Qutour",
    "city": "Gharbia"
  },
  {
    "id": 242,
    "name": "Samanoud",
    "city": "Gharbia"
  },
  {
    "id": 243,
    "name": "Tanta",
    "city": "Gharbia"
  },
  {
    "id": 241,
    "name": "Zefta",
    "city": "Gharbia"
  },
  {
    "id": 27,
    "name": "6th of October City",
    "city": "Giza"
  },
  {
    "id": 167,
    "name": "Abu Nomros",
    "city": "Giza"
  },
  {
    "id": 170,
    "name": "Agouza",
    "city": "Giza"
  },
  {
    "id": 101,
    "name": "al ayat",
    "city": "Giza"
  },
  {
    "id": 107,
    "name": "al badrashin",
    "city": "Giza"
  },
  {
    "id": 168,
    "name": "Ard El Lewa",
    "city": "Giza"
  },
  {
    "id": 169,
    "name": "Atfih",
    "city": "Giza"
  },
  {
    "id": 104,
    "name": "ausim (giza)",
    "city": "Giza"
  },
  {
    "id": 171,
    "name": "Bahariya Oasis",
    "city": "Giza"
  },
  {
    "id": 110,
    "name": "Bolak Al Dakrur",
    "city": "Giza"
  },
  {
    "id": 19,
    "name": "Dokki",
    "city": "Giza"
  },
  {
    "id": 102,
    "name": "el saff",
    "city": "Giza"
  },
  {
    "id": 103,
    "name": "el-hawamdeyya",
    "city": "Giza"
  },
  {
    "id": 87,
    "name": "Faisal",
    "city": "Giza"
  },
  {
    "id": 100,
    "name": "hadayek el ahram",
    "city": "Giza"
  },
  {
    "id": 72,
    "name": "haram",
    "city": "Giza"
  },
  {
    "id": 38,
    "name": "Imbaba",
    "city": "Giza"
  },
  {
    "id": 173,
    "name": "Kerdasa",
    "city": "Giza"
  },
  {
    "id": 174,
    "name": "Manshiyet El Qanater",
    "city": "Giza"
  },
  {
    "id": 20,
    "name": "Mohandeseen",
    "city": "Giza"
  },
  {
    "id": 109,
    "name": "Omraniya",
    "city": "Giza"
  },
  {
    "id": 28,
    "name": "Sheikh Zayed",
    "city": "Giza"
  },
  {
    "id": 172,
    "name": "Warraq",
    "city": "Giza"
  },
  {
    "id": 42,
    "name": "Ismailya",
    "city": "Ismailya"
  },
  {
    "id": 248,
    "name": "Baltim",
    "city": "Kafr el Sheikh"
  },
  {
    "id": 249,
    "name": "Bila",
    "city": "Kafr el Sheikh"
  },
  {
    "id": 250,
    "name": "Desouk",
    "city": "Kafr el Sheikh"
  },
  {
    "id": 246,
    "name": "El Hamoul",
    "city": "Kafr el Sheikh"
  },
  {
    "id": 247,
    "name": "El Riyad",
    "city": "Kafr el Sheikh"
  },
  {
    "id": 252,
    "name": "Fuwa",
    "city": "Kafr el Sheikh"
  },
  {
    "id": 254,
    "name": "Metoubes",
    "city": "Kafr el Sheikh"
  },
  {
    "id": 253,
    "name": "Qallin",
    "city": "Kafr el Sheikh"
  },
  {
    "id": 251,
    "name": "Sidi Salem",
    "city": "Kafr el Sheikh"
  },
  {
    "id": 257,
    "name": "Al Qurna",
    "city": "Luxor"
  },
  {
    "id": 255,
    "name": "Armant",
    "city": "Luxor"
  },
  {
    "id": 256,
    "name": "Esna",
    "city": "Luxor"
  },
  {
    "id": 258,
    "name": "Luxor City",
    "city": "Luxor"
  },
  {
    "id": 80,
    "name": "north coast",
    "city": "Marsa Matrouh"
  },
  {
    "id": 259,
    "name": "Abu Qurqas",
    "city": "Minya"
  },
  {
    "id": 261,
    "name": "Beni Mazar",
    "city": "Minya"
  },
  {
    "id": 262,
    "name": "Deir Mawas",
    "city": "Minya"
  },
  {
    "id": 260,
    "name": "El Adwa",
    "city": "Minya"
  },
  {
    "id": 267,
    "name": "Maghagha",
    "city": "Minya"
  },
  {
    "id": 268,
    "name": "Mallawi",
    "city": "Minya"
  },
  {
    "id": 266,
    "name": "Matay",
    "city": "Minya"
  },
  {
    "id": 265,
    "name": "Minya Center",
    "city": "Minya"
  },
  {
    "id": 264,
    "name": "Minya City",
    "city": "Minya"
  },
  {
    "id": 263,
    "name": "Samalut",
    "city": "Minya"
  },
  {
    "id": 269,
    "name": "Ashmoun",
    "city": "Monofia"
  },
  {
    "id": 272,
    "name": "Berket El Sabea",
    "city": "Monofia"
  },
  {
    "id": 270,
    "name": "El Bagour",
    "city": "Monofia"
  },
  {
    "id": 271,
    "name": "El Shohada",
    "city": "Monofia"
  },
  {
    "id": 276,
    "name": "Menouf",
    "city": "Monofia"
  },
  {
    "id": 275,
    "name": "Quesna",
    "city": "Monofia"
  },
  {
    "id": 89,
    "name": "sadat city",
    "city": "Monofia"
  },
  {
    "id": 274,
    "name": "Shibin El Kom",
    "city": "Monofia"
  },
  {
    "id": 273,
    "name": "Tala",
    "city": "Monofia"
  },
  {
    "id": 277,
    "name": "Dakhla Oasis",
    "city": "New Valley"
  },
  {
    "id": 78,
    "name": "oases",
    "city": "New Valley"
  },
  {
    "id": 43,
    "name": "Port Said",
    "city": "Port Said"
  },
  {
    "id": 280,
    "name": "Benha",
    "city": "Qalyubia"
  },
  {
    "id": 278,
    "name": "El Khanka",
    "city": "Qalyubia"
  },
  {
    "id": 30,
    "name": "el obour city",
    "city": "Qalyubia"
  },
  {
    "id": 279,
    "name": "El Qanater El Khairiya",
    "city": "Qalyubia"
  },
  {
    "id": 284,
    "name": "Kafr Shukr",
    "city": "Qalyubia"
  },
  {
    "id": 283,
    "name": "Qalyub",
    "city": "Qalyubia"
  },
  {
    "id": 281,
    "name": "Shibin El Qanater",
    "city": "Qalyubia"
  },
  {
    "id": 39,
    "name": "shubra el kheima",
    "city": "Qalyubia"
  },
  {
    "id": 282,
    "name": "Toukh",
    "city": "Qalyubia"
  },
  {
    "id": 285,
    "name": "Abu Tesht",
    "city": "Quena"
  },
  {
    "id": 286,
    "name": "Deshna",
    "city": "Quena"
  },
  {
    "id": 287,
    "name": "Farshout",
    "city": "Quena"
  },
  {
    "id": 290,
    "name": "Nag Hammadi",
    "city": "Quena"
  },
  {
    "id": 291,
    "name": "Naqada",
    "city": "Quena"
  },
  {
    "id": 289,
    "name": "Qift City",
    "city": "Quena"
  },
  {
    "id": 288,
    "name": "Qus",
    "city": "Quena"
  },
  {
    "id": 96,
    "name": "el gouna",
    "city": "Red Sea"
  },
  {
    "id": 293,
    "name": "El Quseir",
    "city": "Red Sea"
  },
  {
    "id": 67,
    "name": "hurghada",
    "city": "Red Sea"
  },
  {
    "id": 296,
    "name": "Marsa Alam",
    "city": "Red Sea"
  },
  {
    "id": 294,
    "name": "Ras Gharib",
    "city": "Red Sea"
  },
  {
    "id": 295,
    "name": "Safaga",
    "city": "Red Sea"
  },
  {
    "id": 297,
    "name": "Akhmim",
    "city": "Souhag"
  },
  {
    "id": 304,
    "name": "Dar El Salam",
    "city": "Souhag"
  },
  {
    "id": 298,
    "name": "El Balyana",
    "city": "Souhag"
  },
  {
    "id": 300,
    "name": "El Maragha",
    "city": "Souhag"
  },
  {
    "id": 301,
    "name": "El Monsha'a",
    "city": "Souhag"
  },
  {
    "id": 299,
    "name": "El Usayrat",
    "city": "Souhag"
  },
  {
    "id": 302,
    "name": "Girga",
    "city": "Souhag"
  },
  {
    "id": 303,
    "name": "Juhayna",
    "city": "Souhag"
  },
  {
    "id": 305,
    "name": "Saqalta",
    "city": "Souhag"
  },
  {
    "id": 308,
    "name": "Sohag City",
    "city": "Souhag"
  },
  {
    "id": 307,
    "name": "Tahta",
    "city": "Souhag"
  },
  {
    "id": 306,
    "name": "Tima",
    "city": "Souhag"
  },
  {
    "id": 310,
    "name": "Dahab",
    "city": "South Sinai"
  },
  {
    "id": 66,
    "name": "sharm el-sheikh",
    "city": "South Sinai"
  },
  {
    "id": 81,
    "name": "Sokhna",
    "city": "Suez"
  }
] as const;

// Maps English & Arabic governorate names to SideUp's canonical city group name
export const GOVERNORATE_TO_SIDEUP_CITY: Record<string, string | null> = {
  cairo: "Cairo",
  "القاهرة": "Cairo",
  "القاهره": "Cairo",
  giza: "Giza",
  "الجيزة": "Giza",
  "الجيزه": "Giza",
  alexandria: "Alexandria",
  alex: "Alexandria",
  "الإسكندرية": "Alexandria",
  "الاسكندرية": "Alexandria",
  "الاسكندريه": "Alexandria",
  qalyubia: "Qalyubia",
  qalyubiya: "Qalyubia",
  "القليوبية": "Qalyubia",
  "القليوبيه": "Qalyubia",
  sharqia: "El Sharkia",
  "el sharkia": "El Sharkia",
  sharkia: "El Sharkia",
  "الشرقية": "El Sharkia",
  "الشرقيه": "El Sharkia",
  dakahlia: "Dakahlia",
  "الدقهلية": "Dakahlia",
  "الدقهليه": "Dakahlia",
  gharbia: "Gharbia",
  "الغربية": "Gharbia",
  "الغربيه": "Gharbia",
  monufia: "Monofia",
  monofia: "Monofia",
  menofia: "Monofia",
  "المنوفية": "Monofia",
  "المنوفيه": "Monofia",
  beheira: "Behira",
  behira: "Behira",
  "البحيرة": "Behira",
  "البحيره": "Behira",
  damietta: "Dommyat",
  dommyat: "Dommyat",
  dumyat: "Dommyat",
  "دمياط": "Dommyat",
  "kafr el sheikh": "Kafr el Sheikh",
  "kafr el-sheikh": "Kafr el Sheikh",
  "كفر الشيخ": "Kafr el Sheikh",
  "port said": "Port Said",
  portsaid: "Port Said",
  "بورسعيد": "Port Said",
  ismailia: "Ismailya",
  ismailya: "Ismailya",
  "الإسماعيلية": "Ismailya",
  "الاسماعيلية": "Ismailya",
  "الاسماعيليه": "Ismailya",
  suez: "Suez",
  "السويس": "Suez",
  fayoum: "Fayoum",
  faiyum: "Fayoum",
  "الفيوم": "Fayoum",
  "beni suef": "Benisuif",
  benisuif: "Benisuif",
  "بني سويف": "Benisuif",
  minya: "Minya",
  "المنيا": "Minya",
  asyut: "Asyut",
  assiut: "Asyut",
  "أسيوط": "Asyut",
  "اسيوط": "Asyut",
  sohag: "Souhag",
  souhag: "Souhag",
  "سوهاج": "Souhag",
  qena: "Quena",
  quena: "Quena",
  "قنا": "Quena",
  luxor: "Luxor",
  "الأقصر": "Luxor",
  "الاقصر": "Luxor",
  aswan: "Aswan",
  "أسوان": "Aswan",
  "اسوان": "Aswan",
  "red sea": "Red Sea",
  "البحر الأحمر": "Red Sea",
  "البحر الاحمر": "Red Sea",
  "new valley": "New Valley",
  "الوادي الجديد": "New Valley",
  matrouh: "Marsa Matrouh",
  "marsa matrouh": "Marsa Matrouh",
  "مطروح": "Marsa Matrouh",
  "مرسى مطروح": "Marsa Matrouh",
  "south sinai": "South Sinai",
  "جنوب سيناء": "South Sinai",
  // Explicitly null: North Sinai is not in SideUp's 246 serviceable Egypt areas
  "north sinai": null,
  "شمال سيناء": null,
};

// Common Arabic & English district aliases -> exact SideUp area ID
export const DISTRICT_ALIAS_TO_AREA_ID: Record<string, number> = {
  "nasr city": 12,
  "مدينة نصر": 12,
  "مدينه نصر": 12,
  "new cairo": 13,
  "القاهرة الجديدة": 13,
  "القاهره الجديده": 13,
  "5th settlement": 73,
  "fifth settlement": 73,
  "tagamoa": 73,
  "el tagamoa": 73,
  "التجمع الخامس": 73,
  "التجمع": 73,
  "1st settlement": 13,
  "التجمع الأول": 13,
  "التجمع الاول": 13,
  "rehab": 26,
  "el rehab": 26,
  "الرحاب": 26,
  "madinaty": 29,
  "مدينتي": 29,
  "sherouk": 33,
  "el shorouk": 33,
  "shorouk city": 33,
  "الشروق": 33,
  "مدينة الشروق": 33,
  "badr city": 93,
  "مدينة بدر": 93,
  "mostakbal city": 193,
  "مدينة المستقبل": 193,
  "new capital": 111,
  "new administrative capital": 111,
  "العاصمة الإدارية": 111,
  "العاصمه الاداريه": 111,
  "heliopolis": 11,
  "masr el gedida": 11,
  "مصر الجديدة": 11,
  "مصر الجديده": 11,
  "el nozha": 185,
  "nozha": 185,
  "النزهة": 185,
  "maadi": 16,
  "المعادي": 16,
  "المعادى": 16,
  "mokattam": 17,
  "mokatam": 17,
  "المقطم": 17,
  "zamalek": 18,
  "الزمالك": 18,
  "downtown": 32,
  "وسط البلد": 32,
  "shubra": 37,
  "شبرا": 37,
  "helwan": 85,
  "حلوان": 85,
  "ain shams": 94,
  "عين شمس": 94,
  "gesr el suez": 106,
  "جسر السويس": 106,
  "hadayek el kobba": 187,
  "حدائق القبة": 187,
  "zeitoun": 180,
  "الزيتون": 180,
  "6th of october": 27,
  "6 october": 27,
  "october city": 27,
  "٦ أكتوبر": 27,
  "6 أكتوبر": 27,
  "6 اكتوبر": 27,
  "السادس من أكتوبر": 27,
  "sheikh zayed": 28,
  "el sheikh zayed": 28,
  "zayed": 28,
  "الشيخ زايد": 28,
  "زايد": 28,
  "dokki": 19,
  "الدقي": 19,
  "mohandessin": 20,
  "mohandeseen": 20,
  "المهندسين": 20,
  "agouza": 170,
  "العجوزة": 170,
  "haram": 72,
  "el haram": 72,
  "الهرم": 72,
  "hadayek el ahram": 100,
  "حدائق الأهرام": 100,
  "حدائق الاهرام": 100,
  "faisal": 87,
  "فيصل": 87,
  "imbaba": 38,
  "إمبابة": 38,
  "امبابة": 38,
  "sidi gaber": 123,
  "smouha": 123,
  "سيدي جابر": 123,
  "سموحة": 123,
  "montazah": 119,
  "المنتزه": 119,
  "borg el arab": 122,
  "برج العرب": 122,
  "mansoura": 199,
  "المنصورة": 199,
  "tanta": 243,
  "طنطا": 243,
  "mahalla": 239,
  "المحلة الكبرى": 239,
  "zagazig": 218,
  "الزقازيق": 218,
  "10th of ramadan": 31,
  "العاشر من رمضان": 31,
  "benha": 280,
  "بنها": 280,
  "obour": 30,
  "el obour": 30,
  "العبور": 30,
  "مدينة العبور": 30,
  "shubra el kheima": 39,
  "شبرا الخيمة": 39,
  "damanhour": 152,
  "damanhur": 152,
  "دمنهور": 152,
  "shibin el kom": 274,
  "شبين الكوم": 274,
  "sadat city": 89,
  "مدينة السادات": 89,
  "hurghada": 67,
  "الغردقة": 67,
  "el gouna": 96,
  "الجونة": 96,
  "sharm el sheikh": 66,
  "sharm el-sheikh": 66,
  "شرم الشيخ": 66,
  "dahab": 310,
  "دهب": 310,
  "ain sokhna": 81,
  "sokhna": 81,
  "العين السخنة": 81,
  "السخنة": 81,
};

// Default central area ID per SideUp city when a customer enters a sub-neighborhood not listed verbatim
const DEFAULT_CITY_CENTRAL_AREA_ID: Record<string, number> = {
  Cairo: 32,          // Downtown Cairo
  Giza: 19,           // Dokki
  Alexandria: 123,    // Sidi Gaber
  Qalyubia: 280,      // Benha
  "El Sharkia": 218,  // Zagazig
  Dakahlia: 199,      // Mansoura
  Gharbia: 243,       // Tanta
  Monofia: 274,       // Shibin El Kom
  Behira: 152,        // Damanhur
  Dommyat: 207,       // New Damietta
  "Kafr el Sheikh": 250, // Desouk
  "Port Said": 43,    // Port Said
  Ismailya: 42,       // Ismailya
  Suez: 81,           // Sokhna
  Fayoum: 235,        // Fayoum City
  Benisuif: 164,      // Beni Suef City
  Minya: 264,         // Minya City
  Asyut: 140,         // Asyut City
  Souhag: 308,        // Sohag City
  Quena: 290,         // Nag Hammadi
  Luxor: 258,         // Luxor City
  Aswan: 128,         // Edfu
  "Red Sea": 67,      // Hurghada
  "New Valley": 277,  // Dakhla Oasis
  "Marsa Matrouh": 80,// North Coast
  "South Sinai": 66,  // Sharm El-Sheikh
};

function normalizeToken(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

export interface ResolvedSideUpArea {
  areaId: number;
  areaName: string;
  cityName: string;
  matchedBy: "exact_id" | "district_match" | "city_fallback";
}

export function resolveSideUpEgyptArea(
  input: {
    governorate?: string | null;
    city?: string | null;
    address?: string | null;
    explicitAreaId?: number | string | null;
  },
  areasList: readonly SideUpArea[] = SIDEUP_EGYPT_AREAS,
): { area: ResolvedSideUpArea | null; unservicedReason?: string } {
  // 1. Explicit numeric area ID override
  if (input.explicitAreaId !== undefined && input.explicitAreaId !== null && String(input.explicitAreaId).trim() !== "") {
    const idNum = Number(input.explicitAreaId);
    if (Number.isInteger(idNum) && idNum > 0) {
      const found = areasList.find((a) => a.id === idNum);
      if (found) {
        return {
          area: { areaId: found.id, areaName: found.name, cityName: found.city, matchedBy: "exact_id" },
        };
      }
    }
  }

  const rawGov = String(input.governorate || "").trim();
  const rawCity = String(input.city || "").trim();
  const rawAddress = String(input.address || "").trim();

  // Check if governorate is explicitly unserviced (e.g., North Sinai)
  if (rawGov) {
    const govKey = rawGov.toLowerCase().trim();
    if (Object.prototype.hasOwnProperty.call(GOVERNORATE_TO_SIDEUP_CITY, govKey) && GOVERNORATE_TO_SIDEUP_CITY[govKey] === null) {
      return { area: null, unservicedReason: `SideUp does not list serviceable delivery areas for governorate "${rawGov}"` };
    }
    if (Object.prototype.hasOwnProperty.call(GOVERNORATE_TO_SIDEUP_CITY, rawGov) && GOVERNORATE_TO_SIDEUP_CITY[rawGov] === null) {
      return { area: null, unservicedReason: `SideUp does not list serviceable delivery areas for governorate "${rawGov}"` };
    }
  }

  // Resolve SideUp canonical city from governorate (or infer from city/address for manual orders)
  let canonicalCity: string | null = null;
  if (rawGov) {
    const govLower = rawGov.toLowerCase().trim();
    canonicalCity =
      GOVERNORATE_TO_SIDEUP_CITY[govLower] ??
      GOVERNORATE_TO_SIDEUP_CITY[rawGov] ??
      areasList.find((a) => normalizeToken(a.city) === normalizeToken(rawGov))?.city ??
      null;
  }

  // 2. Match city or address against SideUp's 246 areas (scoped to canonicalCity when known)
  const candidatePool = canonicalCity
    ? areasList.filter((a) => a.city.toLowerCase() === canonicalCity!.toLowerCase())
    : areasList;

  const normCity = normalizeToken(rawCity);
  const normAddr = normalizeToken(rawAddress);

  if (normCity) {
    const exactArea = candidatePool.find((a) => normalizeToken(a.name) === normCity);
    if (exactArea) {
      return {
        area: { areaId: exactArea.id, areaName: exactArea.name, cityName: exactArea.city, matchedBy: "district_match" },
      };
    }
  }

  // Check district alias table on city first, then address
  for (const [alias, id] of Object.entries(DISTRICT_ALIAS_TO_AREA_ID)) {
    const normAlias = normalizeToken(alias);
    if ((normCity && (normCity === normAlias || normCity.includes(normAlias))) ||
        (normAddr && normAddr.includes(normAlias))) {
      const found = areasList.find((a) => a.id === id);
      if (found && (!canonicalCity || found.city.toLowerCase() === canonicalCity.toLowerCase())) {
        return {
          area: { areaId: found.id, areaName: found.name, cityName: found.city, matchedBy: "district_match" },
        };
      }
    }
  }

  // Substring match against candidatePool area names
  if (normCity || normAddr) {
    const combined = `${normCity} ${normAddr}`.trim();
    const sortedPool = [...candidatePool].sort((a, b) => b.name.length - a.name.length);
    for (const candidate of sortedPool) {
      const normCandidate = normalizeToken(candidate.name);
      if (normCandidate.length >= 4 && combined.includes(normCandidate)) {
        return {
          area: {
            areaId: candidate.id,
            areaName: candidate.name,
            cityName: candidate.city,
            matchedBy: "district_match",
          },
        };
      }
    }
  }

  // For manual orders where governorate/city weren't split out, scan address for governorate name
  if (!canonicalCity && (rawCity || rawAddress)) {
    const combinedRaw = `${rawCity} ${rawAddress}`.toLowerCase();
    for (const [govAlias, sideupCity] of Object.entries(GOVERNORATE_TO_SIDEUP_CITY)) {
      if (combinedRaw.includes(govAlias.toLowerCase())) {
        if (sideupCity === null) {
          return { area: null, unservicedReason: `SideUp does not list serviceable delivery areas for "${govAlias}"` };
        }
        canonicalCity = sideupCity;
        break;
      }
    }
  }

  // 3. Fallback to central area of the matched governorate
  if (canonicalCity) {
    const defaultId = DEFAULT_CITY_CENTRAL_AREA_ID[canonicalCity];
    const fallbackArea =
      (defaultId ? areasList.find((a) => a.id === defaultId) : null) ||
      areasList.find((a) => a.city.toLowerCase() === canonicalCity!.toLowerCase());
    if (fallbackArea) {
      return {
        area: {
          areaId: fallbackArea.id,
          areaName: fallbackArea.name,
          cityName: fallbackArea.city,
          matchedBy: "city_fallback",
        },
      };
    }
  }

  return { area: null };
}
