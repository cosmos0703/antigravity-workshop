/**
 * Nominatim Geocoding 및 Overpass API 통신 모듈
 */

/**
 * 한국 내 특정 행정구역/지명을 검색하여 위경도 바운딩 박스를 획득합니다.
 * @param {string} query 검색어 (예: "강남구", "인천")
 * @returns {Promise<Object>} { name, bbox: [south, west, north, east], center: [lon, lat] }
 */
export async function searchLocationInKorea(query) {
  if (!query) throw new Error('검색어를 입력해 주세요.');
  
  // 한국(KR)으로 범위를 좁혀서 명확한 한국 주소를 받아옵니다.
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=kr&limit=3`;
  
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'StreetGuesserWebGame/1.0'
    }
  });
  
  if (!response.ok) {
    throw new Error('주소 검색 중 서버 에러가 발생했습니다.');
  }
  
  const data = await response.json();
  
  if (!data || data.length === 0) {
    throw new Error('검색된 지역이 없습니다. 보다 구체적인 지역명을 입력해 주세요 (예: "종로구", "동성로").');
  }
  
  // 첫 번째 결과 선택
  const place = data[0];
  const rawBbox = place.boundingbox; // [lat_min, lat_max, lon_min, lon_max]
  
  return {
    displayName: place.display_name.split(',')[0], // 더 알아보기 편하게 가공
    fullName: place.display_name,
    bbox: [
      parseFloat(rawBbox[0]), // south (lat_min)
      parseFloat(rawBbox[2]), // west (lon_min)
      parseFloat(rawBbox[1]), // north (lat_max)
      parseFloat(rawBbox[3])  // east (lon_max)
    ],
    center: [parseFloat(place.lon), parseFloat(place.lat)]
  };
}

/**
 * 주어진 바운딩 박스(Bounding Box) 범위 내의 한글 도로명 데이터셋을 가져옵니다.
 * @param {Array<number>} bbox [south, west, north, east] 
 * @returns {Promise<Array>} OSM ways elements
 */
export async function fetchStreetsInBbox(bbox, mode = 'street') {
  const [south, west, north, east] = bbox;
  
  // 영역 크기 제한 검사 (서버 과부하 방지 및 클라이언트 메모리 보호)
  // 대략 가로세로 약 3~4km 이하의 크기만 통과 (0.04도 이내)
  const latDiff = Math.abs(north - south);
  const lonDiff = Math.abs(east - west);
  
  if (latDiff > 0.05 || lonDiff > 0.05) {
    throw new Error('선택한 게임 영역이 너무 넓습니다! 로딩 속도가 과도하게 지연되는 것을 막기 위해, 영역의 크기를 약간 더 줄여 주세요.');
  }

  // 사용할 수 있는 고신뢰도 공용 Overpass API 미러 서버 목록
  const OVERPASS_ENDPOINTS = [
    'https://overpass-api.de/api/interpreter',
    'https://lz4.overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://overpass.n.openstreetmap.fr/api/interpreter'
  ];

  // 게임 모드 분기 (도로명 vs 유명 건물/명소)
  let overpassQuery = '';
  
  if (mode === 'street') {
    // 쿼리: 주요 도로망 중 "name" 태그가 지정된 선(way) 데이터만 다운로드
    overpassQuery = `
      [out:json][timeout:25];
      (
        way["highway"~"motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street"]["name"](${south},${west},${north},${east});
      );
      out geom;
    `;
  } else {
    // 쿼리: 유명 랜드마크, 쇼핑몰, 병원, 대학교, 관광지, 문화시설 등 대표 건물 정보 수집
    // out center; 지시어를 활용해 폴리곤 중심 좌표를 편리한 단일 포인트 노드로 수신
    overpassQuery = `
      [out:json][timeout:25];
      (
        node["amenity"~"hospital|university|theatre|cinema|museum|townhall|place_of_worship|police|library"]["name"](${south},${west},${north},${east});
        way["amenity"~"hospital|university|theatre|cinema|museum|townhall|place_of_worship|police|library"]["name"](${south},${west},${north},${east});
        node["tourism"~"attraction|museum|theme_park|viewpoint|hotel|artwork"]["name"](${south},${west},${north},${east});
        way["tourism"~"attraction|museum|theme_park|viewpoint|hotel|artwork"]["name"](${south},${west},${north},${east});
        node["shop"~"mall|department_store|supermarket"]["name"](${south},${west},${north},${east});
        way["shop"~"mall|department_store|supermarket"]["name"](${south},${west},${north},${east});
        node["historic"~"monument|memorial|castle|palace"]["name"](${south},${west},${north},${east});
        way["historic"~"monument|memorial|castle|palace"]["name"](${south},${west},${north},${east});
        node["building"~"commercial|retail|hotel|public|civic|government|office|stadium"]["name"](${south},${west},${north},${east});
        way["building"~"commercial|retail|hotel|public|civic|government|office|stadium"]["name"](${south},${west},${north},${east});
      );
      out center;
    `;
  }

  let lastError = null;
  
  // 미러 서버들을 순회하며 성공할 때까지 요청 시도 (CORS 및 일시적 서버 기동 중단 방어)
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      console.log(`🌐 Overpass API 요청 시도 중: ${endpoint}`);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: `data=${encodeURIComponent(overpassQuery)}`
      });

      if (!response.ok) {
        console.warn(`⚠️ Overpass 서버 응답 실패 (${response.status}): ${endpoint}`);
        continue;
      }

      const data = await response.json();

      if (!data || !data.elements || data.elements.length === 0) {
        console.warn(`⚠️ Overpass 데이터 빈 결과 반환: ${endpoint}`);
        continue;
      }

      console.log(`✅ Overpass 데이터 로딩 완료: ${data.elements.length}개 도로 요소 발견`);
      return data.elements;
    } catch (err) {
      console.error(`❌ Overpass API 요청 에러 발생 (${endpoint}):`, err);
      lastError = err;
    }
  }

  // 모든 미러 서버가 실패했을 경우 예외 처리
  throw new Error(
    `지도 도로 데이터를 수집하는 모든 서버가 현재 응답하지 않거나 CORS에 의해 차단되었습니다. 네트워크 연결을 확인하시거나, 일시적인 OSM 네트워크 트래픽 초과일 수 있으니 잠시 후 다시 시작해 주세요. (원인: ${lastError ? lastError.message : '네트워크 오프라인'})`
  );
}
