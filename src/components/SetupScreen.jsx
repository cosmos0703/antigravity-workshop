import React, { useState } from 'react';
import { MapPin, Search, Play, Compass, Loader2 } from 'lucide-react';
import { searchLocationInKorea } from '../utils/overpass';

// 사용자들이 즉시 시작해볼 수 있는 한국의 대표 번화가/도심 핫스팟 프리셋
const PRESET_LOCATIONS = [
  {
    name: '강남역 주변',
    description: '서울의 중심 교통 요지이자 초밀집 도로망',
    bbox: [37.493, 127.022, 37.503, 127.032],
    center: [127.027, 37.498]
  },
  {
    name: '홍대입구 주변',
    description: '수많은 잔가지 길과 예술적 거리명이 가득한 홍대',
    bbox: [37.550, 126.918, 37.560, 126.930],
    center: [126.924, 37.555]
  },
  {
    name: '명동/을지로',
    description: '역사적인 대로와 상업 골목길이 어우러진 명동',
    bbox: [37.558, 126.977, 37.568, 126.989],
    center: [126.983, 37.563]
  },
  {
    name: '부산 서면',
    description: '부산 최대의 번화가이자 바둑판과 방사형 도로 조합',
    bbox: [35.152, 129.053, 35.162, 129.065],
    center: [129.059, 35.157]
  }
];

export default function SetupScreen({ onStartGame }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [customLocation, setCustomLocation] = useState(null);
  const [gameMode, setGameMode] = useState('street'); // 'street' | 'landmark'

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setLoading(true);
    setError('');
    setCustomLocation(null);

    try {
      const location = await searchLocationInKorea(searchQuery);
      setCustomLocation(location);
    } catch (err) {
      setError(err.message || '지명 검색에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleStart = (loc) => {
    onStartGame({ ...loc, mode: gameMode });
  };

  return (
    <div className="setup-container animate-fade-in">
      <style>{`
        .setup-container {
          max-width: 800px;
          margin: 60px auto;
          padding: 40px;
          border-radius: var(--radius-lg);
          background-color: white;
          border: 1px solid hsl(var(--border-card));
          box-shadow: var(--shadow-lg);
        }
        .setup-title {
          font-family: 'Outfit', var(--font-sans);
          font-size: 2.8rem;
          font-weight: 800;
          text-align: center;
          margin-bottom: 8px;
          background: linear-gradient(135deg, hsl(var(--primary)), hsl(var(--secondary)));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .setup-subtitle {
          text-align: center;
          color: hsl(var(--text-muted));
          font-size: 1.1rem;
          margin-bottom: 30px;
          font-weight: 500;
        }
        .mode-selector-wrapper {
          margin-bottom: 35px;
        }
        .mode-selector {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
        }
        .mode-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          padding: 16px;
          border-radius: var(--radius-md);
          border: 2px solid hsl(var(--border-card));
          background: white;
          cursor: pointer;
          transition: var(--transition-smooth);
        }
        .mode-btn:hover {
          border-color: hsl(var(--primary) / 0.5);
          background-color: hsl(var(--primary) / 0.01);
        }
        .mode-btn.active {
          border-color: hsl(var(--primary));
          background-color: hsl(var(--primary-glow));
          box-shadow: 0 4px 12px rgb(79 70 229 / 0.08);
        }
        .mode-icon {
          font-size: 1.6rem;
          margin-bottom: 2px;
        }
        .mode-title {
          font-weight: 700;
          font-size: 1.05rem;
          color: hsl(var(--text-main));
        }
        .mode-desc {
          font-size: 0.8rem;
          color: hsl(var(--text-muted));
          text-align: center;
        }
        .search-box {
          margin-bottom: 32px;
        }
        .search-form {
          display: flex;
          gap: 12px;
        }
        .error-message {
          color: hsl(var(--error));
          font-weight: 500;
          margin-top: 12px;
          font-size: 0.95rem;
          background: hsl(var(--error) / 0.08);
          padding: 12px 16px;
          border-radius: var(--radius-md);
        }
        .preview-box {
          margin-top: 24px;
          padding: 24px;
          border-radius: var(--radius-md);
          background-color: hsl(var(--bg-app));
          border: 1.5px dashed hsl(var(--primary) / 0.3);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .preview-info h4 {
          font-size: 1.2rem;
          color: hsl(var(--text-main));
          margin-bottom: 6px;
        }
        .preview-info p {
          font-size: 0.9rem;
          color: hsl(var(--text-muted));
        }
        .presets-title {
          font-size: 1.2rem;
          font-weight: 700;
          margin-bottom: 16px;
          color: hsl(var(--text-main));
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .presets-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
        }
        @media (max-width: 640px) {
          .presets-grid {
            grid-template-columns: 1fr;
          }
          .setup-container {
            margin: 20px;
            padding: 24px;
          }
        }
        .preset-card {
          padding: 20px;
          border-radius: var(--radius-md);
          background: white;
          border: 1.5px solid hsl(var(--border-card));
          cursor: pointer;
          transition: var(--transition-smooth);
          text-align: left;
        }
        .preset-card:hover {
          border-color: hsl(var(--primary));
          box-shadow: var(--shadow-md);
          transform: translateY(-2px);
        }
        .preset-name {
          font-size: 1.1rem;
          font-weight: 700;
          color: hsl(var(--text-main));
          margin-bottom: 4px;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .preset-desc {
          font-size: 0.85rem;
          color: hsl(var(--text-muted));
          line-height: 1.4;
        }
      `}</style>

      <h1 className="setup-title">Street Guesser</h1>
      <p className="setup-subtitle">지도의 길 이름을 가리고, 타이핑하여 정답을 맞춰 보세요!</p>

      {/* 게임 모드 선택 */}
      <div className="mode-selector-wrapper">
        <h3 className="presets-title">
          🎮 플레이할 게임 모드 선택
        </h3>
        <div className="mode-selector">
          <button 
            className={`mode-btn ${gameMode === 'street' ? 'active' : ''}`}
            onClick={() => setGameMode('street')}
          >
            <span className="mode-icon">🛣️</span>
            <span className="mode-title">도로명 맞히기 (어려움)</span>
            <span className="mode-desc">수많은 로, 대로, 길 이름을 모두 알아맞힙니다.</span>
          </button>
          
          <button 
            className={`mode-btn ${gameMode === 'landmark' ? 'active' : ''}`}
            onClick={() => setGameMode('landmark')}
          >
            <span className="mode-icon">🏢</span>
            <span className="mode-title">명소 및 유명 건물 맞히기 (쉬움)</span>
            <span className="mode-desc">코엑스, 병원, 역, 백화점 등 인지도 높은 랜드마크를 맞힙니다.</span>
          </button>
        </div>
      </div>

      {/* 지역 직접 검색 */}
      <div className="search-box">
        <h3 className="presets-title">
          <Compass size={20} className="text-primary" style={{ color: 'hsl(var(--primary))' }} />
          원하는 지역 탐색하기 (대한민국 전역)
        </h3>
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            className="input-premium"
            placeholder="동네, 도시, 지하철역 등 (예: 서교동, 광화문, 대구 동성로)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            disabled={loading}
          />
          <button type="submit" className="btn-premium" disabled={loading}>
            {loading ? <Loader2 className="animate-spin" size={20} /> : <Search size={20} />}
            검색
          </button>
        </form>

        {error && <div className="error-message">{error}</div>}

        {/* 검색 완료 미리보기 카드 */}
        {customLocation && (
          <div className="preview-box animate-scale-up">
            <div className="preview-info">
              <h4>🗺️ {customLocation.displayName}</h4>
              <p>주소: {customLocation.fullName}</p>
              <p style={{ marginTop: '4px', fontSize: '0.8rem', color: 'hsl(var(--primary))' }}>
                {gameMode === 'street' 
                  ? '가로/세로 약 1.5km 격자 구역 내의 모든 가로망을 수집합니다.'
                  : '가로/세로 약 1.5km 격자 구역 내의 모든 유명 빌딩/지명/명소를 수집합니다.'
                }
              </p>
            </div>
            <button
              onClick={() => handleStart(customLocation)}
              className="btn-premium"
              style={{ padding: '12px 20px', whiteSpace: 'nowrap' }}
            >
              <Play size={18} fill="currentColor" />
              게임 시작
            </button>
          </div>
        )}
      </div>

      <hr style={{ border: 'none', borderTop: '1px solid hsl(var(--border-card))', margin: '32px 0' }} />

      {/* 추천 핫스팟 목록 */}
      <div>
        <h3 className="presets-title">
          <MapPin size={20} style={{ color: 'hsl(var(--primary))' }} />
          추천 대표 구역 바로 플레이
        </h3>
        <div className="presets-grid">
          {PRESET_LOCATIONS.map((preset) => (
            <button
              key={preset.name}
              className="preset-card"
              onClick={() => handleStart(preset)}
            >
              <div className="preset-name">
                <MapPin size={16} style={{ color: 'hsl(var(--secondary))' }} />
                {preset.name}
              </div>
              <div className="preset-desc">{preset.description}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
