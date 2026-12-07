import { useMemo, useState } from 'react'
import { LangSwitch } from '../components/LangSwitch'
import { MinionIcon } from '../components/MinionIcon'
import { compName, COMPS_BY_MINION, tierLabel } from '../data/comps'
import { MINIONS_BY_ID } from '../data/minions'
import { useI18n, type MessageKey } from '../i18n'
import type { BgState, LogMinion, MarkerConfig, MarkerSettings, MarkerSettingsChange } from './bridge'
import { minionLevel, rankComps } from './ranking'
import { useOverlayBridge } from './useOverlayBridge'

function TavernRow({ minion, targetComps }: { minion: LogMinion; targetComps: Set<string> }) {
  const { lang, t } = useI18n()
  const data = MINIONS_BY_ID.get(minion.cardId)
  if (!data) return null

  const comps = COMPS_BY_MINION.get(minion.cardId) ?? []
  const level = minionLevel(minion.cardId, targetComps)
  // Primero los comps hacia los que vas; el resto ya viene ordenado por tier. Mostramos hasta 3.
  const shown = [...comps].sort((a, b) => Number(targetComps.has(b.id)) - Number(targetComps.has(a.id))).slice(0, 3)

  return (
    <li className={`ov-minion ov-minion--${level}`}>
      <MinionIcon minion={data} small />
      <div className="ov-minion__info">
        <span className="ov-minion__name">
          {data.name[lang]}
          {level === 'target' && <span className="ov-badge">★ {t('overlayForYou')}</span>}
        </span>
        {shown.map((comp) => (
          <span key={comp.id} className={`ov-comp ov-comp--key${targetComps.has(comp.id) ? ' is-target' : ''}`}>
            {t('keyIn')} {compName(comp, lang)} · {tierLabel(comp.tier)}
          </span>
        ))}
        {comps.length > shown.length && (
          <span className="ov-comp">{t('overlayMoreComps', { n: comps.length - shown.length })}</span>
        )}
      </div>
    </li>
  )
}

function GameView({ state }: { state: BgState }) {
  const { lang, t } = useI18n()
  const owned = useMemo(() => [...state.board, ...state.hand].map((m) => m.cardId), [state.board, state.hand])
  const matches = useMemo(() => rankComps(owned), [owned])
  const targetComps = useMemo(() => new Set(matches.map((m) => m.comp.id)), [matches])

  return (
    <>
      <section className="ov-section">
        <h2>
          {t('overlayTavern')}
          <span className={`ov-phase ov-phase--${state.phase}`}>
            {t(state.phase === 'recruit' ? 'overlayRecruit' : 'overlayCombat')} ·{' '}
            {t('overlayTurn', { n: Math.ceil(state.turn / 2) || 1 })}
          </span>
        </h2>
        {state.phase === 'combat' ? (
          <p className="ov-muted">{t('overlayCombatHint')}</p>
        ) : (
          <ul className="ov-list">
            {state.tavern.map((m) => (
              <TavernRow key={m.entityId} minion={m} targetComps={targetComps} />
            ))}
          </ul>
        )}
      </section>

      <section className="ov-section">
        <h2>{t('overlayYourComps')}</h2>
        {matches.length === 0 ? (
          <p className="ov-muted">{t('overlayYourCompsEmpty')}</p>
        ) : (
          <ul className="ov-comps">
            {matches.map(({ comp, keyOwned }) => (
              <li key={comp.id}>
                <span>
                  <span className={`comp__tier comp__tier--${tierLabel(comp.tier)}`}>{tierLabel(comp.tier)}</span>{' '}
                  {compName(comp, lang)}
                </span>
                <span className="ov-muted">{t('overlayKeyCount', { owned: keyOwned, total: comp.key.length })}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

/** Campos ajustables de la calibración y cuánto cambia cada click. */
const CALIBRATION_FIELDS: { key: keyof MarkerConfig; label: MessageKey; step: number }[] = [
  { key: 'y', label: 'calibrateY', step: 2 },
  { key: 'centerX', label: 'calibrateCenterX', step: 2 },
  { key: 'spacing', label: 'calibrateSpacing', step: 1 },
  { key: 'width', label: 'calibrateWidth', step: 2 },
  { key: 'height', label: 'calibrateHeight', step: 2 },
]

function Calibration({
  settings,
  onChange,
}: {
  settings: MarkerSettings
  onChange: (change: MarkerSettingsChange) => void
}) {
  const { t } = useI18n()
  const { config } = settings

  return (
    <section className="ov-section ov-calibrate">
      <h2>{t('calibrateTitle')}</h2>
      <p className="ov-muted">{t('calibrateHint')}</p>
      {CALIBRATION_FIELDS.map(({ key, label, step }) => (
        <div key={key} className="ov-field">
          <span>{t(label)}</span>
          <button type="button" onClick={() => onChange({ config: { [key]: config[key] - step } })}>
            −
          </button>
          <input
            type="number"
            value={config[key]}
            onChange={(e) => onChange({ config: { [key]: Number(e.target.value) } })}
          />
          <button type="button" onClick={() => onChange({ config: { [key]: config[key] + step } })}>
            +
          </button>
        </div>
      ))}
      <div className="ov-calibrate__actions">
        <button type="button" className="link-button" onClick={() => onChange({ reset: true })}>
          {t('calibrateReset')}
        </button>
        <button type="button" className="ov-primary" onClick={() => onChange({ calibrating: false })}>
          {t('calibrateDone')}
        </button>
      </div>
    </section>
  )
}

export function OverlayApp() {
  const { t } = useI18n()
  const { api, update, markers } = useOverlayBridge()
  const [enabling, setEnabling] = useState(false)

  let body
  if (markers?.calibrating && api) body = <Calibration settings={markers} onChange={api.setMarkerSettings} />
  else if (update?.status === 'game') body = <GameView state={update.state} />
  else if (update?.status === 'no-install') body = <p className="ov-muted">{t('overlayNoInstall')}</p>
  else if (update?.status === 'no-log-config')
    body = (
      <div className="ov-setup">
        <p>{t('overlayNoLogConfig')}</p>
        <button
          type="button"
          className="ov-primary"
          disabled={enabling}
          onClick={async () => {
            setEnabling(true)
            await api?.enableLogConfig()
            setEnabling(false)
          }}
        >
          {t('overlayEnableLogs')}
        </button>
        <p className="ov-muted">{t('overlayRestartHint')}</p>
      </div>
    )
  else body = <p className="ov-muted">{t('overlayWaiting')}</p>

  return (
    <div className="ov">
      <header className="ov-header">
        <span className="ov-title">BG Planner</span>
        <LangSwitch />
        {api && (
          <>
            <button
              type="button"
              className={`ov-icon${markers?.calibrating ? ' is-active' : ''}`}
              title={t('calibrateTitle')}
              aria-pressed={markers?.calibrating}
              onClick={() => api.setMarkerSettings({ calibrating: !markers?.calibrating })}
            >
              ⌖
            </button>
            <button type="button" className="ov-icon ov-close" aria-label={t('overlayClose')} onClick={api.close}>
              ×
            </button>
          </>
        )}
      </header>
      <main className="ov-body">{body}</main>
    </div>
  )
}
