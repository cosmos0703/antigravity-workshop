import React, { useState, useEffect } from 'react';
import SetupScreen from './components/SetupScreen';
import GameBoard from './components/GameBoard';
import Sidebar from './components/Sidebar';
import InputConsole from './components/InputConsole';
import { fetchStreetsInBbox } from './utils/overpass';
import { groupStreetsByUniqueName } from './utils/matcher';
import { Trophy, Clock, Play, Map, RotateCcw, AlertTriangle } from 'lucide-react';
import confetti from 'canvas-confetti';

const GAME_DURATION_SECONDS = 900; // 15분 제한시간

export default function App() {
  const [gameState, setGameState] = useState('setup'); // 'setup' | 'playing' | 'gameover'
  const [currentLocation, setCurrentLocation] = useState(null);
  const [streetData, setStreetData] = useState({ uniqueStreets: [], streetGroups: {} });
  const [matchedStreets, setMatchedStreets] = useState([]);
  const [lastGuessedStreet, setLastGuessedStreet] = useState(null);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION_SECONDS);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState('');
  const [isVictory, setIsVictory] = useState(false);
  const [gameMode, setGameMode] = useState('street'); // 'street' | 'landmark'
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);

  // 1. 제한시간 타이머 루프
  useEffect(() => {
    if (gameState !== 'playing') return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleGameOver(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState]);

  // 2. 승리 조건 감지 (모든 길 발견 시)
  useEffect(() => {
    if (
      gameState === 'playing' && 
      streetData.uniqueStreets.length > 0 && 
      matchedStreets.length === streetData.uniqueStreets.length
    ) {
      handleGameOver(true);
    }
  }, [matchedStreets, streetData, gameState]);

  // 3. 게임 시작 (데이터 패칭 및 셋업)
  const handleStartGame = async (location) => {
    setLoadingData(true);
    setError('');
    setCurrentLocation(location);
    const mode = location.mode || 'street';
    setGameMode(mode);
    setGameState('playing');
    setTimeLeft(GAME_DURATION_SECONDS);
    setMatchedStreets([]);
    setLastGuessedStreet(null);
    setIsVictory(false);
    setStreak(0);
    setMaxStreak(0);

    try {
      // OSM 데이터 수신
      const rawElements = await fetchStreetsInBbox(location.bbox, mode);
      
      // 유일 도로/명소 가나다 정렬 및 피처 그룹핑 가공
      const grouped = groupStreetsByUniqueName(rawElements, mode);
      
      if (grouped.uniqueStreets.length === 0) {
        if (mode === 'street') {
          throw new Error('선택하신 구역에 이름이 지정된 도로명이 없습니다. 다른 주거 구역이나 도심지를 선택해 주세요.');
        } else {
          throw new Error('선택하신 구역에 수집 가능한 명소 및 유명 건물이 없습니다. 지하철역 근처나 번화가를 선택해 주세요.');
        }
      }

      setStreetData(grouped);
    } catch (err) {
      setError(err.message || '지도를 로딩하는 중 장애가 생겼습니다.');
      setGameState('setup');
    } finally {
      setLoadingData(false);
    }
  };

  // 4. 정답 성공 핸들러
  const handleGuessSuccess = (streetName) => {
    if (!matchedStreets.includes(streetName)) {
      setMatchedStreets((prev) => [...prev, streetName]);
      setLastGuessedStreet(streetName);
      
      setStreak((prevStreak) => {
        const nextStreak = prevStreak + 1;
        setMaxStreak((prevMax) => Math.max(prevMax, nextStreak));
        
        // streak >= 2 일 때만 꽃가루 터뜨림 (점점 더 격렬하게 터지도록 배율 조절)
        if (nextStreak >= 2) {
          const scalar = Math.min(1 + (nextStreak - 1) * 0.35, 3.5);
          confetti({
            particleCount: Math.round(40 * scalar),
            spread: 50 + nextStreak * 5,
            origin: { y: 0.75 },
            colors: ['#4f46e5', '#f59e0b', '#10b981', '#3b82f6', '#ec4899']
          });
        }
        return nextStreak;
      });
    }
  };

  // 4-2. 오답/실패 핸들러 (스트릭 리셋)
  const handleGuessFail = () => {
    setStreak(0);
  };

  // 5. 사이드바 항목 클릭 시 카메라 이동 연동
  const handleSelectGuessedStreet = (streetName) => {
    setLastGuessedStreet(null);
    // 상태 리셋 후 다시 타겟 설정하여 useEffect 강제 재반응 유도
    setTimeout(() => setLastGuessedStreet(streetName), 50);
  };

  // 6. 게임 포기 (정답 일괄 공개)
  const handleGiveUp = () => {
    if (window.confirm('정말 포기하시겠습니까? 맞히지 못한 모든 거리의 이름이 지도에 나타납니다.')) {
      // 모든 도로명을 정답 처리하여 맵 위에 활성화시킴
      const allNames = streetData.uniqueStreets.map((s) => s.name);
      setMatchedStreets(allNames);
      handleGameOver(false);
    }
  };

  // 7. 게임 오버 처리
  const handleGameOver = (victory) => {
    setGameState('gameover');
    setIsVictory(victory);
  };

  // 8. 초기 셋업 모드로 초기화
  const handleRestart = () => {
    setGameState('setup');
    setCurrentLocation(null);
    setStreetData({ uniqueStreets: [], streetGroups: {} });
    setMatchedStreets([]);
    setLastGuessedStreet(null);
    setError('');
    setStreak(0);
    setMaxStreak(0);
  };

  return (
    <div className="app-container">
      <style>{`
        /* 메인 오버레이 게임오버 모달 */
        .gameover-modal-backdrop {
          position: absolute;
          inset: 0;
          background: rgba(15, 23, 42, 0.4);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 100;
        }
        .gameover-card {
          width: 500px;
          padding: 40px;
          border-radius: var(--radius-lg);
          background-color: white;
          border: 1px solid hsl(var(--border-card));
          box-shadow: var(--shadow-lg);
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
        }
        .gameover-badge {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 8px;
        }
        .badge-victory {
          background-color: hsl(var(--success) / 0.1);
          color: hsl(var(--success));
        }
        .badge-defeat {
          background-color: hsl(var(--error) / 0.1);
          color: hsl(var(--error));
        }
        .gameover-title {
          font-family: 'Outfit';
          font-size: 2.2rem;
          font-weight: 800;
        }
        .gameover-desc {
          color: hsl(var(--text-muted));
          font-weight: 500;
          line-height: 1.6;
        }
        .error-toast-wrapper {
          position: absolute;
          top: 24px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 200;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 24px;
          background-color: #fef2f2;
          border: 1.5px solid #fee2e2;
          border-radius: var(--radius-md);
          color: #991b1b;
          font-weight: 600;
          box-shadow: var(--shadow-md);
        }
      `}</style>

      {/* 실시간 로딩 에러 토스트 */}
      {error && (
        <div className="error-toast-wrapper animate-fade-in">
          <AlertTriangle size={18} />
          <span>{error}</span>
          <button 
            onClick={() => setError('')} 
            style={{ marginLeft: '12px', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 'bold', color: '#991b1b' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* 게임 결과 (성공 / 패배) 오버레이 모달 */}
      {gameState === 'gameover' && (
        <div className="gameover-modal-backdrop">
          <div className="gameover-card animate-scale-up">
            <div className={`gameover-badge ${isVictory ? 'badge-victory' : 'badge-defeat'}`}>
              {isVictory ? <Trophy size={44} /> : <Clock size={44} />}
            </div>
            
            <h2 className="gameover-title">
              {isVictory ? '위대한 승리!' : '도전 종료'}
            </h2>
            
            <p className="gameover-desc">
              {isVictory 
                ? `축하합니다! 제한 시간 내에 "${currentLocation?.displayName}"의 총 ${streetData.uniqueStreets.length}개 ${gameMode === 'street' ? '도로명' : '명소 및 유명 건물'}을 빈틈없이 모두 맞히셨습니다!`
                : `아쉽습니다! 총 ${streetData.uniqueStreets.length}개의 ${gameMode === 'street' ? '도로' : '명소'} 중 ${matchedStreets.length}개를 맞히셨습니다. 발견하지 못한 곳들은 맵 위에 표시되어 있습니다.`
              }
            </p>

            <div style={{ display: 'flex', gap: '12px', width: '100%', marginTop: '8px' }}>
              <button onClick={handleRestart} className="btn-premium" style={{ flex: 1 }}>
                <RotateCcw size={18} /> 다시 도전하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 화면 분할 레이아웃 */}
      {gameState === 'setup' ? (
        <div style={{ width: '100%', overflowY: 'auto', background: 'linear-gradient(135deg, #f8fafc, #f1f5f9)' }}>
          <SetupScreen onStartGame={handleStartGame} />
        </div>
      ) : (
        <>
          {/* 사이드바 HUD */}
          <Sidebar
            locationName={currentLocation?.displayName || '지정 구역'}
            uniqueStreets={streetData.uniqueStreets}
            matchedStreets={matchedStreets}
            timeLeft={timeLeft}
            gameActive={gameState === 'playing'}
            onGiveUp={handleGiveUp}
            onRestart={handleRestart}
            onSelectGuessedStreet={handleSelectGuessedStreet}
            gameMode={gameMode}
            streak={streak}
            maxStreak={maxStreak}
          />

          {/* 3D 맵 영역 */}
          <GameBoard
            bbox={currentLocation?.bbox}
            center={currentLocation?.center}
            streetGroups={streetData.streetGroups}
            matchedStreets={matchedStreets}
            lastGuessedStreet={lastGuessedStreet}
            loadingData={loadingData}
            gameMode={gameMode}
          />

          {/* 하단 입력 폼 콘솔 */}
          <InputConsole
            uniqueStreets={streetData.uniqueStreets}
            matchedStreets={matchedStreets}
            onGuessSuccess={handleGuessSuccess}
            onGuessFail={handleGuessFail}
            gameActive={gameState === 'playing'}
            gameMode={gameMode}
            streak={streak}
          />
        </>
      )}
    </div>
  );
}
