/**
 * 한국어 도로명 주소 매칭 및 정규화 모듈
 */

/**
 * 문자열에서 공백을 제거하고 영어인 경우 소문자로 변환하여 정규화합니다.
 * @param {string} str 
 * @returns {string}
 */
export function normalizeString(str) {
  if (!str) return '';
  return str.replace(/\s+/g, '').toLowerCase();
}

/**
 * 사용자가 입력한 거리명이 실제 도로명과 일치하는지 스마트 매칭을 수행합니다.
 * @param {string} input 사용자 입력값
 * @param {string} target OSM 실제 도로명 (정답)
 * @returns {boolean}
 */
export function matchStreetName(input, target) {
  const normInput = normalizeString(input);
  const normTarget = normalizeString(target);
  
  if (!normInput || !normTarget) return false;
  
  // 1. 완전 일치 여부 확인
  if (normInput === normTarget) return true;
  
  // 2. 한국어 접미사 (~대로, ~로, ~길) 생략 보정
  const suffixes = ['대로', '로', '길'];
  for (const suffix of suffixes) {
    if (normTarget.endsWith(suffix)) {
      const baseTarget = normTarget.slice(0, -suffix.length);
      // 예: 테헤란로 -> 테헤란 입력 시 참
      if (normInput === baseTarget) return true;
    }
  }
  
  return false;
}

export function groupStreetsByUniqueName(elements, mode = 'street') {
  const streetGroups = {};
  
  if (!elements || !Array.isArray(elements)) {
    return { uniqueStreets: [], streetGroups: {} };
  }

  elements.forEach(element => {
    // name 태그가 있고 필요한 좌표 속성이 있는 경우 처리
    if (element.tags && element.tags.name) {
      const name = element.tags.name.trim();
      
      // 도로명/랜드마크 기준 그룹 생성
      if (!streetGroups[name]) {
        streetGroups[name] = {
          name: name,
          type: element.tags.highway || element.tags.amenity || element.tags.tourism || element.tags.shop || 'building',
          features: []
        };
      }
      
      if (mode === 'street') {
        // 1. 도로 모드 (LineString 형상)
        let coordinates = [];
        if (element.geometry) {
          coordinates = element.geometry.map(pt => [pt.lon, pt.lat]);
        }
        
        if (coordinates.length >= 2) {
          streetGroups[name].features.push({
            type: 'Feature',
            properties: {
              name: name,
              highway: element.tags.highway
            },
            geometry: {
              type: 'LineString',
              coordinates: coordinates
            }
          });
        }
      } else {
        // 2. 유명 건물/명소 모드 (Point 형상)
        let lon = null;
        let lat = null;
        
        if (element.center) {
          lon = element.center.lon;
          lat = element.center.lat;
        } else if (element.lon && element.lat) {
          lon = element.lon;
          lat = element.lat;
        }
        
        if (lon !== null && lat !== null) {
          streetGroups[name].features.push({
            type: 'Feature',
            properties: {
              name: name,
              type: element.tags.amenity || element.tags.tourism || element.tags.shop || 'building'
            },
            geometry: {
              type: 'Point',
              coordinates: [lon, lat]
            }
          });
        }
      }
    }
  });

  // 도로명/건물명이 있는 목록 생성
  const uniqueStreets = Object.keys(streetGroups)
    .sort((a, b) => a.localeCompare(b, 'ko'))
    .map(name => ({
      name: name,
      type: streetGroups[name].type,
      segmentCount: streetGroups[name].features.length
    }));

  return { uniqueStreets, streetGroups };
}
