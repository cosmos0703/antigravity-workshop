import React, { useState, useEffect } from 'react';
import { Send, Flame } from 'lucide-react';
import { matchStreetName } from '../utils/matcher';

export default function InputConsole({
  uniqueStreets,
  matchedStreets,
  onGuessSuccess,
  onGuessFail,
  gameActive,
  gameMode = 'street',
  streak = 0
}) {
  const [inputValue, setInputValue] = useState('');
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'fail', message: string }
  const [shake, setShake] = useState(false);

  // 피드백 2.5초 후 자동 제거
  useEffect(() => {
    if (feedback) {
      const timer = setTimeout(() => setFeedback(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [feedback]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputValue.trim() || !gameActive) return;

    const trimmedInput = inputValue.trim();

    // 1. 이미 맞힌 도로/명소인지 체크
    const alreadyMatched = matchedStreets.some(
      (street) => matchStreetName(trimmedInput, street)
    );

    if (alreadyMatched) {
      setFeedback({ type: 'warning', message: `이미 찾은 ${gameMode === 'street' ? '도로' : '명소'}입니다: "${trimmedInput}"` });
      setInputValue('');
      return;
    }

    // 2. 미개척 리스트에서 정답 확인
    const correctStreet = uniqueStreets.find(
      (streetObj) => matchStreetName(trimmedInput, streetObj.name)
    );

    if (correctStreet) {
      // 정답! 성공 핸들러 호출
      onGuessSuccess(correctStreet.name);
      setFeedback({ 
        type: 'success', 
        message: `🎉 정답입니다! "${correctStreet.name}" 발견!` 
      });
      setInputValue('');
    } else {
      // 오답: 인풋 흔들기, 실패 피드백 및 스트릭 초기화 호출
      setShake(true);
      setTimeout(() => setShake(false), 500);
      setFeedback({ 
        type: 'fail', 
        message: `"${trimmedInput}" 일치하는 한국어 ${gameMode === 'street' ? '도로명' : '명소/건물명'}이 없습니다.` 
      });
      onGuessFail && onGuessFail();
    }
  };

  return (
    <div className="input-console-wrapper">
      <style>{`
        .input-console-wrapper {
          position: absolute;
          bottom: 30px;
          left: 50%;
          transform: translateX(-50%);
          width: 520px;
          max-width: 90%;
          z-index: 10;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          pointer-events: none;
        }
        .input-console-container {
          width: 100%;
          padding: 8px;
          border-radius: var(--radius-lg);
          pointer-events: auto;
          display: flex;
          align-items: center;
          gap: 8px;
          box-shadow: var(--shadow-lg);
          transition: var(--transition-smooth);
        }
        .input-console-container.shake {
          animation: inputShake 0.4s ease-in-out;
        }
        .input-console-container.streak-glow {
          border-color: #fde68a;
          box-shadow: 0 0 15px rgb(245 158 11 / 0.18), var(--shadow-lg);
        }
        @keyframes inputShake {
          0%, 100% { transform: translateX(0); }
          15%, 45%, 75% { transform: translateX(-8px); }
          30%, 60%, 90% { transform: translateX(8px); }
        }
        .feedback-bubble {
          padding: 8px 16px;
          border-radius: var(--radius-sm);
          font-size: 0.85rem;
          font-weight: 700;
          color: white;
          box-shadow: var(--shadow-sm);
          animation: floatUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .feedback-success {
          background-color: hsl(var(--success));
          box-shadow: 0 4px 12px rgb(34 197 94 / 0.3);
        }
        .feedback-warning {
          background-color: hsl(var(--warning));
          box-shadow: 0 4px 12px rgb(245 158 11 / 0.3);
        }
        .feedback-fail {
          background-color: hsl(var(--error));
          box-shadow: 0 4px 12px rgb(244 63 94 / 0.3);
        }
        @keyframes floatUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .console-streak-badge {
          display: flex;
          align-items: center;
          gap: 4px;
          background: linear-gradient(135deg, #f97316, #ef4444);
          color: white;
          padding: 4px 8px;
          border-radius: var(--radius-sm);
          font-size: 0.75rem;
          font-weight: 800;
          font-family: 'Outfit';
          margin-left: 8px;
          box-shadow: 0 2px 6px rgb(249 115 22 / 0.3);
          animation: scalePulse 1s infinite alternate;
        }
        @keyframes scalePulse {
          from { transform: scale(1); }
          to { transform: scale(1.06); }
        }
      `}</style>

      {/* 실시간 플로팅 피드백 말풍선 */}
      {feedback && (
        <div className={`feedback-bubble feedback-${feedback.type}`}>
          {feedback.message}
        </div>
      )}

      {/* 입력부 폼 */}
      <form 
        onSubmit={handleSubmit} 
        className={`input-console-container glass ${shake ? 'shake' : ''} ${streak >= 1 ? 'streak-glow' : ''}`}
      >
        <input
          type="text"
          className="input-premium"
          style={{ border: 'none', background: 'transparent', padding: '12px 16px', flex: 1 }}
          placeholder={gameActive ? `한국어 ${gameMode === 'street' ? '도로명' : '명소/건물명'} 입력 (예: ${gameMode === 'street' ? '강남대로, 영동대로, 테헤란' : '코엑스, 현대백화점, 삼성역'})` : "게임이 시작되지 않았습니다"}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={!gameActive}
        />
        
        {streak >= 1 && (
          <div className="console-streak-badge">
            <Flame size={12} fill="currentColor" />
            <span>{streak} COMBO</span>
          </div>
        )}

        <button 
          type="submit" 
          className="btn-premium"
          style={{ padding: '12px 18px', borderRadius: 'var(--radius-md)', marginLeft: '6px' }}
          disabled={!gameActive}
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}
