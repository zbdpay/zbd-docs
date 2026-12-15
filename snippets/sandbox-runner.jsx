export const SandboxRunner = () => {
  const COMPONENTS = ["kyc", "bank-linking", "cashout", "method-picker", "balance", "transactions"]
  const MODES = ["success", "bank_rejection", "returned"]

  const [base, setBase] = useState("https://sandbox-api.zbdpay.com")
  const [apiKey, setApiKey] = useState("")
  const [publisherId, setPublisherId] = useState("")
  const [workspaceId, setWorkspaceId] = useState("")
  const [playerId, setPlayerId] = useState("test-player-1")
  const [userId, setUserId] = useState("")
  const [currency, setCurrency] = useState("GOLD")
  const [rewardAmount, setRewardAmount] = useState("1000")
  const [component, setComponent] = useState("cashout")
  const [widgetUrl, setWidgetUrl] = useState("")
  const [topUp, setTopUp] = useState("10000000")
  const [payoutId, setPayoutId] = useState("")
  const [mode, setMode] = useState("success")
  const [results, setResults] = useState({})

  const uuid = () => crypto.randomUUID()

  const send = async (step, method, path, body, extraHeaders = {}) => {
    const url = `${base.replace(/\/$/, "")}${path}`
    const headers = { "x-api-key": apiKey, "Content-Type": "application/json", ...extraHeaders }
    setResults((r) => ({ ...r, [step]: { status: "sending", request: { method, url, body } } }))
    try {
      const response = await fetch(url, { method, headers, body: JSON.stringify(body) })
      const text = await response.text()
      let json = null
      try { json = JSON.parse(text) } catch { json = text }
      setResults((r) => ({ ...r, [step]: { status: response.status, request: { method, url, body }, response: json } }))
      return { ok: response.ok, json }
    } catch (error) {
      setResults((r) => ({ ...r, [step]: { status: "error", request: { method, url, body }, response: String(error) } }))
      return { ok: false, json: null }
    }
  }

  const register = async () => {
    const { ok, json } = await send("register", "POST", `/api/v1/publishers/${publisherId}/users`, {
      publisher_user_id: playerId,
      workspace_id: workspaceId,
      accepted_disclosure_type_ids: [6],
    })
    if (ok && json?.data?.user_id) setUserId(json.data.user_id)
  }

  const reward = () =>
    send("reward", "POST", "/api/v1/transactions/rewards/virtual-currencies",
      { user_id: userId, currency_code: currency, amount: Number(rewardAmount) },
      { "x-workspace-id": workspaceId, "Idempotency-Key": uuid() })

  const openSession = async () => {
    const { ok, json } = await send("session", "POST", "/api/v1/zbd-widget/sessions", {
      user_id: userId,
      workspace_id: workspaceId,
      component,
    })
    if (ok && json?.data?.widget_url) setWidgetUrl(json.data.widget_url)
  }

  const widgetLink = (value) => {
    if (!widgetUrl) return ""
    const url = new URL(widgetUrl)
    url.searchParams.set("component", value)
    return url.toString()
  }

  const fund = () =>
    send("fund", "POST", "/sandbox/developer/pay-in",
      { amount: Number(topUp), currency: "USD", idempotency_key: uuid(), account_type: "crb" })

  const simulate = () =>
    send("simulate", "POST", `/sandbox/v1/cashouts/${payoutId}/simulate`, { mode })

  const input = "w-full rounded-md border border-gray-300 dark:border-gray-700 bg-transparent px-2 py-1 text-sm"
  const button = "rounded-md bg-primary px-3 py-1 text-sm font-medium text-white disabled:opacity-40"
  const label = "block text-xs font-medium text-gray-600 dark:text-gray-400 mt-2"

  const Field = ({ name, value, onChange, type = "text", placeholder }) => (
    <label className={label}>
      {name}
      <input className={input} type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  )

  const result = (step) => {
    const entry = results[step]
    if (!entry) return null
    return (
      <div className="mt-2 text-xs">
        <div className="font-mono">{entry.request.method} {entry.request.url} → <b>{String(entry.status)}</b></div>
        {entry.response !== undefined ? (
          <pre className="mt-1 max-h-64 overflow-auto rounded-md bg-gray-100 dark:bg-gray-900 p-2">{typeof entry.response === "string" ? entry.response : JSON.stringify(entry.response, null, 2)}</pre>
        ) : null}
      </div>
    )
  }

  const card = (title, children) => (
    <div className="mt-4 rounded-lg border border-gray-200 dark:border-gray-800 p-4">
      <div className="text-sm font-semibold">{title}</div>
      {children}
    </div>
  )

  return (
    <div className="not-prose">
      {card("Your sandbox details", <>
        <div className="text-xs text-gray-600 dark:text-gray-400">Kept in this tab only and sent straight to the sandbox.</div>
        {Field({ name: "API base URL", value: base, onChange: setBase })}
        {Field({ name: "Sandbox API key", value: apiKey, onChange: setApiKey, type: "password" })}
        {Field({ name: "Publisher ID", value: publisherId, onChange: setPublisherId })}
        {Field({ name: "Workspace ID", value: workspaceId, onChange: setWorkspaceId })}
      </>)}

      {card("1. Register a player", <>
        {Field({ name: "publisher_user_id", value: playerId, onChange: setPlayerId })}
        <div className="mt-1 text-xs text-gray-600 dark:text-gray-400">Sends <code>accepted_disclosure_type_ids: [6]</code>, as if the player accepted the EFT disclosure in your game.</div>
        <button className={`${button} mt-2`} disabled={!apiKey || !publisherId || !workspaceId} onClick={register}>Send</button>
        {result("register")}
      </>)}

      {card("2. Reward the player", <>
        {Field({ name: "user_id", value: userId, onChange: setUserId })}
        {Field({ name: "currency_code", value: currency, onChange: setCurrency })}
        {Field({ name: "amount (minor units)", value: rewardAmount, onChange: setRewardAmount })}
        <button className={`${button} mt-2`} disabled={!apiKey || !userId} onClick={reward}>Send</button>
        {result("reward")}
      </>)}

      {card("3. Open the widget", <>
        <label className={label}>
          component
          <select className={input} value={component} onChange={(e) => setComponent(e.target.value)}>
            {COMPONENTS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <button className={`${button} mt-2`} disabled={!apiKey || !userId} onClick={openSession}>Create session</button>
        {result("session")}
        {widgetUrl ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {COMPONENTS.map((c) => (
              <a key={c} className="rounded-md border border-gray-300 dark:border-gray-700 px-2 py-1 text-xs" href={widgetLink(c)} target="_blank" rel="noopener noreferrer">Open {c}</a>
            ))}
          </div>
        ) : null}
      </>)}

      {card("4. Top up your USD balance", <>
        {Field({ name: "amount (USD, 5 decimals: 10000000 = $100.00)", value: topUp, onChange: setTopUp })}
        <button className={`${button} mt-2`} disabled={!apiKey} onClick={fund}>Send</button>
        {result("fund")}
      </>)}

      {card("5. Settle a payout", <>
        {Field({ name: "Payout ID (from the widget's transaction details)", value: payoutId, onChange: setPayoutId })}
        <label className={label}>
          mode
          <select className={input} value={mode} onChange={(e) => setMode(e.target.value)}>
            {MODES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </label>
        <button className={`${button} mt-2`} disabled={!apiKey || !payoutId} onClick={simulate}>Send</button>
        {result("simulate")}
      </>)}
    </div>
  )
}
