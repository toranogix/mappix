import { Navigate, Route, Routes } from 'react-router'
import LanguageSwitcher from './components/LanguageSwitcher'
import { LocaleProvider } from './lib/LocaleContext'
import HomePage from './pages/HomePage'
import GamePage from './pages/GamePage'
import ResultPage from './pages/ResultPage'
import LeaderBoardPage from './pages/LeaderBoardPage'
import DailyPage from './pages/DailyPage'
import CollectionPage from './pages/CollectionPage'

export default function App() {
  return (
    <LocaleProvider>
      <div className="app-shell">
        <LanguageSwitcher />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/play" element={<GamePage />} />
          <Route path="/result" element={<ResultPage />} />
          <Route path="/daily" element={<DailyPage />} />
          <Route path="/collection" element={<CollectionPage />} />
          <Route path="/daily/play" element={<GamePage mode="daily" />} />
          <Route path="/classement" element={<LeaderBoardPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </LocaleProvider>
  )
}
