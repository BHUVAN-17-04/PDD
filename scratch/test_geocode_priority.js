async function testGeocodePriority() {
  const village = 'Vellatur';
  const mandal = 'Nandimandalam'; // Custom/Variant Mandal Name
  const district = 'Y.S.R. Kadapa';
  const state = 'Andhra Pradesh';

  const cleanVillage = (village || '').replace(/Other.*/i, '').replace(/Village/i, '').trim();
  const cleanDistrict = (district || '').replace(/District/i, '').replace(/Y\.S\.R\./i, 'YSR').trim();
  const cleanState = (state || '').trim();

  const queries = [
    `${cleanVillage}, ${mandal}, ${cleanDistrict}, ${cleanState}, India`,
    `${cleanVillage}, ${cleanDistrict}, ${cleanState}, India`,
    `${cleanVillage}, ${cleanState}, India`,
    `${mandal}, ${cleanDistrict}, ${cleanState}, India`,
    `${cleanDistrict}, ${cleanState}, India`,
  ];

  for (const q of queries) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`;
      const res = await fetch(url, {
        headers: { 'Accept-Language': 'en', 'User-Agent': 'GrammApp/1.0' }
      });
      const data = await res.json();
      if (data && data.length > 0) {
        console.log(`✅ MATCH FOUND for Query: "${q}" => Lat: ${data[0].lat}, Lng: ${data[0].lon}`);
        console.log(`   Location: ${data[0].display_name}`);
        break;
      } else {
        console.log(`❌ NO MATCH for Query: "${q}"`);
      }
    } catch (e) {
      console.log(`ERROR for Query: "${q}": ${e.message}`);
    }
  }
}

testGeocodePriority();
