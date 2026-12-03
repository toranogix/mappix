import { useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { useLocale } from '../lib/LocaleContext'
import { getSoundEnabled, setSoundEnabled, unlockAudio } from '../lib/feedback'


export default function SoundToggle() {
  const { t } = useLocale()
  const [on, setOn] = useState(() => getSoundEnabled())

  return (
    <button
      type="button"
      className="sound-toggle"
      aria-pressed={on}
      aria-label={on ? t.game.soundOff : t.game.soundOn}
      title={on ? t.game.soundOff : t.game.soundOn}
      onClick={() => {
        const next = !on
        setSoundEnabled(next)
        setOn(next)
        if (next) unlockAudio()
      }}
    >
      {on ? <Volume2 size={20} aria-hidden /> : <VolumeX size={20} aria-hidden />}
    </button>
  )
}
