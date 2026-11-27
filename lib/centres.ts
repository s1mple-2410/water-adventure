export interface Centre {
  id: 'jbr-1' | 'jbr-2';
  name: string;
  short: string;
  description: string;
  landmark: string;
  lat: number;
  lng: number;
  mapsLink: string;
  mapsEmbed: string;
  focus: string;
  hours: string | null; // not published on the original site
}

const q = (lat: number, lng: number) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
const dir = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
const embed = (lat: number, lng: number) => `https://www.google.com/maps?q=${lat},${lng}&z=16&output=embed`;

export const centres: Centre[] = [
  {
    id: 'jbr-1',
    name: 'JBR The Beach – Centre 1',
    short: 'Centre 1',
    description:
      'On the public beach at JBR The Beach, just opposite Starbucks and right in front of Ain Dubai. Our main centre, with more than 20 water activities.',
    landmark: 'Opposite Starbucks · in front of Ain Dubai',
    lat: 25.0754189,
    lng: 55.1287563,
    mapsLink: dir(25.0754189, 55.1287563),
    mapsEmbed: embed(25.0754189, 55.1287563),
    focus: 'Jet skis, flyboard, boat rides, towed sports and more',
    hours: null,
  },
  {
    id: 'jbr-2',
    name: 'JBR The Beach – Centre 2',
    short: 'Centre 2',
    description:
      'Just on the left side of Flying Cup on JBR Beach. Our centre for non-motorised water sports.',
    landmark: 'Left side of Flying Cup',
    lat: 25.0783883,
    lng: 55.1320366,
    mapsLink: dir(25.0783883, 55.1320366),
    mapsEmbed: embed(25.0783883, 55.1320366),
    focus: 'Kayaking, stand-up paddle board, pedal boat',
    hours: null,
  },
];

export const centreById = (id: string) => centres.find((c) => c.id === id)!;
export { q as mapsSearch };
