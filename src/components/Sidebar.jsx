import React from 'react';
import { Trophy, Timer, ArrowLeft, Eye, RefreshCw, Flame, Target } from 'lucide-react';

export default function Sidebar({
  locationName,
  uniqueStreets,
  matchedStreets,
  timeLeft,
  gameActive,
  onGiveUp,
  onRestart,
  onSelectGuessedStreet,
  gameMode = 'street',
  streak = 0,
  maxStreak = 0
}) {
  const totalStreets = uniqueStreets.length;
  const foundCount = matchedStreets.length;
  const progressPercent = totalStreets > 0 ? Math.round((foundCount / totalStreets) * 100) : 0;

  // 타이머 분:초 포맷팅
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="sidebar-container glass">
      <style>{`
        .sidebar-container {
          width: 380px;
          height: 100%;
          display: flex;
          flex-direction: column;
          z-index: 5;
          border-right: 1px solid hsl(var(--border-card));
          box-shadow: var(--shadow-lg);
          transition: var(--transition-smooth);
        }
        @media (max-width: 768px) {
          .sidebar-container {
            width: 100%;
            height: 40vh;
            border-right: none;
            border-top: 1px solid hsl(var(--border-card));
          }
        }
        .sidebar-header {
          padding: 24px;
          border-bottom: 1px solid hsl(var(--border-card));
        }
        .location-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.8rem;
          font-weight: 700;
          color: hsl(var(--primary));
          background: hsl(var(--primary-glow));
          padding: 6px 12px;
          border-radius: 9999px;
          margin-bottom: 12px;
        }
        .location-title {
          font-size: 1.5rem;
          font-weight: 800;
          color: hsl(var(--text-main));
          word-break: keep-all;
        }
        .stats-dashboard {
          padding: 24px;
          background: hsl(var(--bg-app) / 0.5);
          border-bottom: 1px solid hsl(var(--border-card));
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }
        .stat-card {
          background: white;
          padding: 16px;
          border-radius: var(--radius-md);
          border: 1px solid hsl(var(--border-card));
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
        }
        .stat-val {
          font-family: 'Outfit', var(--font-sans);
          font-size: 1.6rem;
          font-weight: 800;
          color: hsl(var(--text-main));
        }
        .stat-lbl {
          font-size: 0.8rem;
          font-weight: 600;
          color: hsl(var(--text-muted));
          display: flex;
          align-items: center;
          gap: 4px;
        }
        
        /* 스트릭 컨테이너 스타일 */
        .streak-container {
          grid-column: span 2;
          background: hsl(var(--bg-app) / 0.4);
          border: 1.5px solid hsl(var(--border-card));
          padding: 12px 18px;
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: space-between;
          transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .streak-container.active {
          background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
          border-color: #fde68a;
          box-shadow: 0 4px 20px rgb(245 158 11 / 0.12);
          animation: streakPulse 2s infinite alternate;
        }
        @keyframes streakPulse {
          0% { box-shadow: 0 4px 12px rgb(245 158 11 / 0.08); transform: scale(1); }
          100% { box-shadow: 0 4px 24px rgb(245 158 11 / 0.22); transform: scale(1.02); }
        }
        .streak-info {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .streak-flame {
          color: #d1d5db;
          transition: color 0.4s ease;
        }
        .streak-flame.active {
          color: #f97316;
          animation: flameWiggle 0.6s infinite alternate;
        }
        @keyframes flameWiggle {
          0% { transform: scale(1) rotate(-2deg); filter: drop-shadow(0 0 2px #f97316); }
          100% { transform: scale(1.15) rotate(4deg); filter: drop-shadow(0 0 6px #ea580c); }
        }
        .streak-label {
          font-size: 0.85rem;
          font-weight: 700;
          color: hsl(var(--text-muted));
        }
        .streak-label.active {
          color: #ea580c;
        }
        .streak-counter {
          font-family: 'Outfit';
          font-size: 1.4rem;
          font-weight: 800;
          color: hsl(var(--text-muted));
          display: flex;
          align-items: baseline;
          gap: 4px;
        }
        .streak-counter.active {
          color: #e11d48;
          text-shadow: 0 1px 2px rgb(225 29 72 / 0.1);
        }
        .max-streak-label {
          font-size: 0.75rem;
          color: hsl(var(--text-muted));
          background: hsl(var(--text-muted) / 0.08);
          padding: 2px 8px;
          border-radius: 9999px;
          font-weight: 600;
        }

        .progress-wrapper {
          padding: 20px 24px;
          border-bottom: 1px solid hsl(var(--border-card));
        }
        .progress-header {
          display: flex;
          justify-content: space-between;
          font-size: 0.85rem;
          font-weight: 700;
          margin-bottom: 8px;
        }
        .progress-bar-outer {
          height: 10px;
          border-radius: 9999px;
          background-color: hsl(var(--text-muted) / 0.12);
          overflow: hidden;
        }
        .progress-bar-inner {
          height: 100%;
          border-radius: 9999px;
          background: linear-gradient(90deg, hsl(var(--primary)), hsl(var(--secondary)));
          transition: width 0.5s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .list-section {
          flex: 1;
          overflow-y: auto;
          padding: 24px;
          display: flex;
          flex-direction: column;
        }
        .list-title {
          font-size: 0.95rem;
          font-weight: 700;
          color: hsl(var(--text-muted));
          margin-bottom: 12px;
          display: flex;
          justify-content: space-between;
        }
        .guessed-streets-list {
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .guessed-item {
          padding: 12px 16px;
          border-radius: var(--radius-sm);
          background-color: white;
          border: 1.5px solid hsl(var(--border-card));
          font-size: 0.95rem;
          font-weight: 600;
          color: hsl(var(--text-main));
          cursor: pointer;
          display: flex;
          justify-content: space-between;
          align-items: center;
          transition: var(--transition-smooth);
        }
        .guessed-item:hover {
          border-color: hsl(var(--primary) / 0.5);
          background-color: hsl(var(--primary) / 0.02);
          transform: translateX(2px);
        }
        .guessed-item-index {
          font-size: 0.75rem;
          color: hsl(var(--text-muted));
          font-family: 'Outfit';
        }
        .sidebar-footer-actions {
          padding: 20px 24px;
          border-top: 1px solid hsl(var(--border-card));
          display: flex;
          gap: 12px;
        }
        .btn-action-outline {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 12px;
          border-radius: var(--radius-md);
          border: 1.5px solid hsl(var(--border-card));
          background: white;
          color: hsl(var(--text-main));
          font-weight: 600;
          font-size: 0.9rem;
          cursor: pointer;
          transition: var(--transition-smooth);
        }
        .btn-action-outline:hover {
          background-color: hsl(var(--text-muted) / 0.05);
          border-color: hsl(var(--text-muted) / 0.3);
        }
        .btn-action-danger {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 12px;
          border-radius: var(--radius-md);
          border: 1.5px solid hsl(var(--error) / 0.3);
          background: hsl(var(--error) / 0.05);
          color: hsl(var(--error));
          font-weight: 600;
          font-size: 0.9rem;
          cursor: pointer;
          transition: var(--transition-smooth);
        }
        .btn-action-danger:hover {
          background: hsl(var(--error));
          color: white;
          border-color: hsl(var(--error));
          box-shadow: 0 4px 12px rgb(239 68 68 / 0.2);
        }
      `}</style>

      {/* 헤더 */}
      <div className="sidebar-header">
        <button 
          onClick={onRestart}
          style={{ 
            background: 'none', 
            border: 'none', 
            cursor: 'pointer', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '4px',
            color: 'hsl(var(--text-muted))',
            fontSize: '0.85rem',
            fontWeight: 600,
            marginBottom: '16px'
          }}
        >
          <ArrowLeft size={14} /> 처음으로 돌아가기
        </button>
        <span className="location-badge">📍 대한민국 활성 구역</span>
        <h2 className="location-title">{locationName}</h2>
      </div>

      {/* 상태 계기판 */}
      <div className="stats-dashboard">
        <div className="stat-card">
          <div className="stat-lbl">
            <Trophy size={14} style={{ color: 'hsl(var(--primary))' }} />
            {gameMode === 'street' ? '찾은 도로' : '찾은 명소'}
          </div>
          <div className="stat-val">
            {foundCount} <span style={{ fontSize: '1rem', color: 'hsl(var(--text-muted))' }}>/ {totalStreets}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-lbl">
            <Timer size={14} style={{ color: 'hsl(var(--secondary))' }} />
            남은 시간
          </div>
          <div className="stat-val" style={{ color: timeLeft < 60 ? 'hsl(var(--error))' : 'inherit' }}>
            {formatTime(timeLeft)}
          </div>
        </div>

        {/* 스트릭 미터 카운터 */}
        <div className={`streak-container ${streak >= 1 ? 'active' : ''}`}>
          <div className="streak-info">
            <Flame 
              size={20} 
              className={`streak-flame ${streak >= 1 ? 'active' : ''}`} 
              fill={streak >= 1 ? 'currentColor' : 'none'} 
            />
            <div>
              <div className={`streak-label ${streak >= 1 ? 'active' : ''}`}>
                {streak >= 1 ? '연속 맞히기 진행 중!' : '연속 정답 스트릭'}
              </div>
              <div className="max-streak-label">최고 스트릭: {maxStreak}</div>
            </div>
          </div>
          <div className={`streak-counter ${streak >= 1 ? 'active' : ''}`}>
            {streak} <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>COMBO</span>
          </div>
        </div>
      </div>

      {/* 진행률 바 */}
      <div className="progress-wrapper">
        <div className="progress-header">
          <span>진행률</span>
          <span style={{ color: 'hsl(var(--primary))' }}>{progressPercent}%</span>
        </div>
        <div className="progress-bar-outer">
          <div className="progress-bar-inner" style={{ width: `${progressPercent}%` }}></div>
        </div>
      </div>

      {/* 맞힌 리스트 */}
      <div className="list-section">
        <h3 className="list-title">
          <span>{gameMode === 'street' ? '발견한 도로 목록' : '발견한 명소 목록'}</span>
          <span style={{ fontFamily: 'Outfit' }}>{foundCount}개</span>
        </h3>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {matchedStreets.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'hsl(var(--text-muted))', padding: '40px 0', fontSize: '0.9rem', fontWeight: 500, lineHeight: 1.6 }}>
              하단 입력창에 {gameMode === 'street' ? '도로명을' : '명소/건물명을'}<br />타이핑하여 맞혀 보세요!
            </div>
          ) : (
            <ul className="guessed-streets-list">
              {matchedStreets.map((street, idx) => (
                <li 
                  key={street} 
                  className="guessed-item"
                  onClick={() => onSelectGuessedStreet(street)}
                >
                  <span>{street}</span>
                  <span className="guessed-item-index">#{idx + 1}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* 하단 제어 조작부 */}
      {gameActive && (
        <div className="sidebar-footer-actions">
          <button onClick={onGiveUp} className="btn-action-danger">
            <Eye size={16} /> 포기하기
          </button>
          <button onClick={onRestart} className="btn-action-outline">
            <RefreshCw size={14} /> 다시 시작
          </button>
        </div>
      )}
    </div>
  );
}
