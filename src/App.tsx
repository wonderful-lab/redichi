import { useState } from 'react';
import ResultScreen from './components/ResultScreen';
import SessionScreen from './components/SessionScreen';
import TitleScreen from './components/TitleScreen';
import { loadHistory, recordToday } from './lib/history';
import { Sound } from './lib/sound';
import { exercisesFor, type Mode } from './lib/taiso/exercises';
import { gradeOf } from './lib/taiso/judge';
import { totalScore, type ExerciseResult } from './lib/taiso/session';

type Screen =
  | { name: 'title' }
  // runは、やり直すたびに体操の画面を作り直す為の番号
  | { name: 'session'; mode: Mode; run: number }
  | { name: 'result'; mode: Mode; results: ExerciseResult[] };

const cameraAvailable = typeof navigator.mediaDevices?.getUserMedia === 'function';

function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'title' });
  const [history, setHistory] = useState(loadHistory);
  const [sound] = useState(() => new Sound());
  const [soundOn, setSoundOn] = useState(true);

  const toggleSound = (): void => {
    sound.enabled = !soundOn;
    if (soundOn) sound.silence();
    setSoundOn(!soundOn);
  };

  const start = (mode: Mode): void => {
    sound.unlock();
    setScreen({ name: 'session', mode, run: Date.now() });
  };

  const finish = (mode: Mode, results: ExerciseResult[]): void => {
    const total = totalScore(results);
    setHistory(recordToday(total, mode));
    sound.fanfare();
    sound.speak(`おつかれさまでした。${total}点。${gradeOf(total).label}`);
    setScreen({ name: 'result', mode, results });
  };

  if (screen.name === 'session') {
    return (
      <SessionScreen
        key={screen.run}
        exercises={exercisesFor(screen.mode)}
        sound={sound}
        soundOn={soundOn}
        onToggleSound={toggleSound}
        onDone={(results) => finish(screen.mode, results)}
        onQuit={() => setScreen({ name: 'title' })}
      />
    );
  }

  if (screen.name === 'result') {
    return (
      <ResultScreen
        results={screen.results}
        history={history}
        onRetry={() => start(screen.mode)}
        onTitle={() => setScreen({ name: 'title' })}
      />
    );
  }

  return (
    <TitleScreen
      history={history}
      soundOn={soundOn}
      cameraAvailable={cameraAvailable}
      onToggleSound={toggleSound}
      onStart={start}
    />
  );
}

export default App;
