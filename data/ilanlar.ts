export type Ilan = {
  id: string;
  il: string;
  ilce: string;
  mahalle: string;
  ada: string;
  parsel: string;
  m2: number;
  fiyat: number;
  nitelik: string;
  imar: string;
};

export const ilanlar: Ilan[] = [
  {
    id: "1",
    il: "Tekirdağ",
    ilce: "Çorlu",
    mahalle: "Hatip",
    ada: "1253",
    parsel: "1",
    m2: 302,
    fiyat: 1850000,
    nitelik: "Arsa",
    imar: "Konut imarlı",
  },
  {
    id: "2",
    il: "Tekirdağ",
    ilce: "Çorlu",
    mahalle: "Hatip",
    ada: "1260",
    parsel: "5",
    m2: 5000,
    fiyat: 2400000,
    nitelik: "Tarla",
    imar: "İmarsız (tarım arazisi)",
  },
];
