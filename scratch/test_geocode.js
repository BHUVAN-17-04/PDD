async function testGeocode() {
  const queries = [
    'Vellatur, Pendlimarri, Kadapa, Andhra Pradesh, India',
    'Vellatur, Nandimandalam, Kadapa, Andhra Pradesh, India',
    'Vellatur, YSR Kadapa, Andhra Pradesh, India',
    'Korrapadu, Medikonduru, Guntur, Andhra Pradesh, India',
    'Adyar, Chennai, Tamil Nadu, India'
  ];

  for (const q of queries) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`;
      const res = await fetch(url, {
        headers: { 'Accept-Language': 'en', 'User-Agent': 'GrammApp/1.0' }
      });
      const data = await res.json();
      if (data && data.length > 0) {
        console.log(`Query: "${q}" => Lat: ${data[0].lat}, Lng: ${data[0].lon}, Display: ${data[0].display_name}`);
      } else {
        console.log(`Query: "${q}" => NO MATCH`);
      }
    } catch (e) {
      console.log(`Query: "${q}" => ERROR: ${e.message}`);
    }
  }
}

testGeocode();
