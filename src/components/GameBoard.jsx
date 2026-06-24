import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { Loader2 } from 'lucide-react';

export default function GameBoard({ 
  bbox, 
  center, 
  streetGroups, 
  matchedStreets, 
  lastGuessedStreet, 
  loadingData 
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // 1. 지도 초기화
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // CartoDB Positron (No Labels) 타일을 백엔드로 하여, 글자 정보가 없는 커스텀 라이트 모드 스타일을 맵리브레 스타일에 구성합니다.
    const cleanLightStyle = {
      version: 8,
      sources: {
        'carto-basemap': {
          type: 'raster',
          tiles: [
            'https://a.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}.png',
            'https://b.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}.png',
            'https://c.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}.png',
            'https://d.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}.png'
          ],
          tileSize: 256,
          attribution: '© OpenStreetMap contributors, © CARTO'
        }
      },
      layers: [
        {
          id: 'basemap-layer',
          type: 'raster',
          source: 'carto-basemap',
          minzoom: 0,
          maxzoom: 20
        }
      ]
    };

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: cleanLightStyle,
      center: center || [127.027, 37.498],
      zoom: 15,
      maxZoom: 18,
      minZoom: 13,
      pitchWithRotate: false,
      dragRotate: false // 2D 락킹 탑다운 뷰 (게임성 극대화)
    });

    // 영역 바운딩 박스로 스무스 피팅
    if (bbox) {
      const [south, west, north, east] = bbox;
      map.fitBounds([west, south, east, north], {
        padding: 40,
        animate: true,
        duration: 1500
      });
    }

    mapRef.current = map;

    map.on('load', () => {
      setMapLoaded(true);

      // 전체 도로망(가이드라인) 소스 및 레이어 추가 (faint grey 실선으로 위치만 희미하게 가이드)
      map.addSource('all-streets', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: []
        }
      });

      // 1. 도로 가이드라인 (LineString전용)
      map.addLayer({
        id: 'all-streets-layer',
        type: 'line',
        source: 'all-streets',
        filter: ['==', ['geometry-type'], 'LineString'],
        layout: {
          'line-join': 'round',
          'line-cap': 'round'
        },
        paint: {
          'line-color': '#475569',
          'line-width': 2.5,
          'line-opacity': 0.12 // 은은하고 세련되게 숨김 처리된 도로 가이드라인
        }
      });

      // 2. 유명 랜드마크 가이드라인 (Point전용)
      map.addLayer({
        id: 'all-landmarks-layer',
        type: 'circle',
        source: 'all-streets',
        filter: ['==', ['geometry-type'], 'Point'],
        paint: {
          'circle-radius': 7,
          'circle-color': '#475569',
          'circle-opacity': 0.14 // 희미하게 표시되는 명소 점
        }
      });

      // 정답을 맞힌 도로의 선명한 하이라이트용 소스 및 레이어 추가
      map.addSource('matched-streets', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: []
        }
      });

      // 3. 도로 정답 글로우 백 레이어
      map.addLayer({
        id: 'matched-streets-glow',
        type: 'line',
        source: 'matched-streets',
        filter: ['==', ['geometry-type'], 'LineString'],
        layout: {
          'line-join': 'round',
          'line-cap': 'round'
        },
        paint: {
          'line-color': '#ff6d00',
          'line-width': 10,
          'line-opacity': 0.25,
          'line-blur': 4
        }
      });

      // 4. 도로 정답 전경 레이어
      map.addLayer({
        id: 'matched-streets-layer',
        type: 'line',
        source: 'matched-streets',
        filter: ['==', ['geometry-type'], 'LineString'],
        layout: {
          'line-join': 'round',
          'line-cap': 'round'
        },
        paint: {
          'line-color': '#1a73e8',
          'line-width': 4.5,
          'line-opacity': 0.95
        }
      });

      // 5. 랜드마크 정답 글로우 백 레이어
      map.addLayer({
        id: 'matched-landmarks-glow',
        type: 'circle',
        source: 'matched-streets',
        filter: ['==', ['geometry-type'], 'Point'],
        paint: {
          'circle-radius': 14,
          'circle-color': '#ff6d00',
          'circle-opacity': 0.3,
          'circle-blur': 0.5
        }
      });

      // 6. 랜드마크 정답 원경 레이어
      map.addLayer({
        id: 'matched-landmarks-layer',
        type: 'circle',
        source: 'matched-streets',
        filter: ['==', ['geometry-type'], 'Point'],
        paint: {
          'circle-radius': 8,
          'circle-color': '#1a73e8',
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 2,
          'circle-opacity': 0.95
        }
      });

      // 7. 랜드마크 정답 텍스트 글자 라벨 레이어
      map.addLayer({
        id: 'matched-landmarks-labels',
        type: 'symbol',
        source: 'matched-streets',
        filter: ['==', ['geometry-type'], 'Point'],
        layout: {
          'text-field': ['get', 'name'],
          'text-size': 11.5,
          'text-offset': [0, 1.3],
          'text-anchor': 'top'
        },
        paint: {
          'text-color': '#0f172a',
          'text-halo-color': '#ffffff',
          'text-halo-width': 1.8
        }
      });
    });

    // 컴포넌트 해제 시 리소스 클린업
    return () => {
      map.remove();
    };
  }, [bbox, center]);

  // 2. Overpass에서 도로 정보 수집 시 지도 소스 채우기
  useEffect(() => {
    if (!mapLoaded || !mapRef.current || !streetGroups) return;

    // 모든 도로의 Feature들을 취합하여 지도에 부드럽게 세팅
    const allFeatures = [];
    Object.keys(streetGroups).forEach(name => {
      allFeatures.push(...streetGroups[name].features);
    });

    const source = mapRef.current.getSource('all-streets');
    if (source) {
      source.setData({
        type: 'FeatureCollection',
        features: allFeatures
      });
    }
  }, [mapLoaded, streetGroups]);

  // 3. 사용자가 새로운 도로를 맞혔을 때 하이라이트 레이어 갱신
  useEffect(() => {
    if (!mapLoaded || !mapRef.current || !streetGroups) return;

    // 맞힌 도로 이름들의 모든 지리적 Feature들을 수집
    const matchedFeatures = [];
    matchedStreets.forEach(streetName => {
      if (streetGroups[streetName]) {
        matchedFeatures.push(...streetGroups[streetName].features);
      }
    });

    const source = mapRef.current.getSource('matched-streets');
    if (source) {
      source.setData({
        type: 'FeatureCollection',
        features: matchedFeatures
      });
    }
  }, [mapLoaded, matchedStreets, streetGroups]);

  // 4. 마지막으로 맞힌 길로 화면 포커스 이동 (Pan & Zoom)
  useEffect(() => {
    if (!mapLoaded || !mapRef.current || !lastGuessedStreet || !streetGroups) return;

    const targetGroup = streetGroups[lastGuessedStreet];
    if (targetGroup && targetGroup.features.length > 0) {
      // 해당 거리/명소 세그먼트 중 가장 첫 피처의 중간 위치로 카메라 이동
      const firstFeature = targetGroup.features[0];
      const isPoint = firstFeature.geometry.type === 'Point';
      const coords = firstFeature.geometry.coordinates;
      const midPoint = isPoint 
        ? coords 
        : coords[Math.floor(coords.length / 2)];

      mapRef.current.easeTo({
        center: midPoint,
        zoom: isPoint ? 17.2 : 16.5, // 랜드마크일 때는 약간 더 줌인하여 뷰감을 높임
        duration: 1000,
        essential: true
      });
    }
  }, [mapLoaded, lastGuessedStreet, streetGroups]);

  return (
    <div className="game-board-wrapper">
      <style>{`
        .game-board-wrapper {
          flex: 1;
          height: 100%;
          position: relative;
        }
        .map-container {
          width: 100%;
          height: 100%;
          background-color: #f1f5f9;
        }
        .map-overlay-loading {
          position: absolute;
          inset: 0;
          background: rgba(255, 255, 255, 0.85);
          backdrop-filter: blur(8px);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          z-index: 10;
        }
        .loading-text {
          font-size: 1.1rem;
          font-weight: 600;
          color: hsl(var(--text-main));
        }
      `}</style>

      {loadingData && (
        <div className="map-overlay-loading animate-fade-in">
          <Loader2 className="animate-spin" size={48} style={{ color: 'hsl(var(--primary))' }} />
          <div className="loading-text">지정 영역의 실시간 도로 지도 데이터를 연산 중입니다...</div>
          <div style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))' }}>약 3~5초 가량 소요될 수 있습니다.</div>
        </div>
      )}

      <div ref={mapContainerRef} className="map-container" />
    </div>
  );
}
