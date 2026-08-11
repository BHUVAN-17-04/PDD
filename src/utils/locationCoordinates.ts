export interface LocationCoords {
  latitude: number;
  longitude: number;
}

export const getCoordinatesForLocation = (
  village?: string,
  mandal?: string,
  district?: string,
  state?: string
): LocationCoords => {
  const vil = (village || '').toLowerCase();
  const man = (mandal || '').toLowerCase();
  const dist = (district || '').toLowerCase();

  // 1. Village Specific Match
  if (vil.includes('vellatur')) {
    return { latitude: 14.3850, longitude: 78.6850 }; // Vellatur Village, Pendlimarri, Kadapa
  }
  if (vil.includes('thandalam')) {
    return { latitude: 12.9734, longitude: 79.9701 }; // Thandalam Village, Kanchipuram
  }
  if (vil.includes('korrapadu')) {
    return { latitude: 16.3312, longitude: 80.2584 }; // Korrapadu Village, Medikonduru
  }
  if (vil.includes('medikonduru')) {
    return { latitude: 16.3288, longitude: 80.2642 };
  }
  if (vil.includes('perecherla')) {
    return { latitude: 16.3211, longitude: 80.3475 };
  }
  if (vil.includes('siripuram')) {
    return { latitude: 16.3756, longitude: 80.2312 };
  }
  if (vil.includes('visadala')) {
    return { latitude: 16.3150, longitude: 80.2810 };
  }
  if (vil.includes('kollipara')) {
    return { latitude: 16.2577, longitude: 80.7231 };
  }
  if (vil.includes('tenali')) {
    return { latitude: 16.2430, longitude: 80.6400 };
  }
  if (vil.includes('mangalagiri')) {
    return { latitude: 16.4384, longitude: 80.5583 };
  }
  if (vil.includes('pedakakani')) {
    return { latitude: 16.3414, longitude: 80.4939 };
  }

  // 2. Mandal Level Match
  if (man.includes('pendlimarri') || man.includes('nandimandalam')) {
    return { latitude: 14.3850, longitude: 78.6850 };
  }
  if (man.includes('medikonduru')) {
    return { latitude: 16.3312, longitude: 80.2584 };
  }
  if (man.includes('tenali')) {
    return { latitude: 16.2430, longitude: 80.6400 };
  }
  if (man.includes('mangalagiri')) {
    return { latitude: 16.4384, longitude: 80.5583 };
  }
  if (man.includes('narasaraopet')) {
    return { latitude: 16.2355, longitude: 80.0489 };
  }

  // 3. District Level Coordinates
  if (dist.includes('kadapa') || dist.includes('ysr')) {
    return { latitude: 14.4673, longitude: 78.8242 }; // YSR Kadapa District
  }
  if (dist.includes('kurnool')) {
    return { latitude: 15.8281, longitude: 78.0373 };
  }
  if (dist.includes('anantapur') || dist.includes('ananthapuramu')) {
    return { latitude: 14.6819, longitude: 77.6006 };
  }
  if (dist.includes('nellore')) {
    return { latitude: 14.4426, longitude: 79.9865 };
  }
  if (dist.includes('prakasam') || dist.includes('ongole')) {
    return { latitude: 15.5057, longitude: 80.0499 };
  }
  if (dist.includes('chittoor')) {
    return { latitude: 13.2172, longitude: 79.1003 };
  }
  if (dist.includes('tirupati')) {
    return { latitude: 13.6288, longitude: 79.4192 };
  }
  if (dist.includes('visakhapatnam') || dist.includes('vizag')) {
    return { latitude: 17.6868, longitude: 83.2185 };
  }
  if (dist.includes('vizianagaram')) {
    return { latitude: 18.1124, longitude: 83.3956 };
  }
  if (dist.includes('srikakulam')) {
    return { latitude: 18.2969, longitude: 83.8968 };
  }
  if (dist.includes('kakinada') || dist.includes('east godavari')) {
    return { latitude: 16.9891, longitude: 82.2475 };
  }
  if (dist.includes('eluru') || dist.includes('west godavari')) {
    return { latitude: 16.7107, longitude: 81.1042 };
  }
  if (dist.includes('guntur')) {
    return { latitude: 16.3067, longitude: 80.4365 };
  }
  if (dist.includes('krishna') || dist.includes('vijayawada') || dist.includes('ntr')) {
    return { latitude: 16.5062, longitude: 80.6480 };
  }
  if (dist.includes('hyderabad')) {
    return { latitude: 17.3850, longitude: 78.4867 };
  }
  if (dist.includes('warangal')) {
    return { latitude: 17.9784, longitude: 79.5941 };
  }
  if (dist.includes('karimnagar')) {
    return { latitude: 18.4386, longitude: 79.1288 };
  }
  if (dist.includes('khammam')) {
    return { latitude: 17.2473, longitude: 80.1514 };
  }
  if (dist.includes('nalgonda')) {
    return { latitude: 17.0577, longitude: 79.2684 };
  }
  if (dist.includes('chennai')) {
    return { latitude: 13.0827, longitude: 80.2707 };
  }
  if (dist.includes('bengaluru') || dist.includes('bangalore')) {
    return { latitude: 12.9716, longitude: 77.5946 };
  }
  if (dist.includes('mumbai')) {
    return { latitude: 19.0760, longitude: 72.8777 };
  }
  if (dist.includes('delhi')) {
    return { latitude: 28.6139, longitude: 77.2090 };
  }

  // Default Fallback
  return { latitude: 14.3850, longitude: 78.6850 };
};
