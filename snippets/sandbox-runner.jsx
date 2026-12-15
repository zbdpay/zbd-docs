export const useSandbox = () => {
  const defaults = {
    base: "https://sandbox-api.zbdpay.com",
    apiKey: "",
    publisherId: "",
    workspaceId: "",
    playerId: "test-player-1",
    userId: "",
    currency: "GOLD",
    rewardAmount: "1000",
    component: "cashout",
    widgetUrl: "",
    topUp: "10000000",
    payoutId: "",
    mode: "success",
    results: {},
  }
  const shared = typeof window === "undefined"
    ? { values: defaults }
    : (window.__zbdSandbox = window.__zbdSandbox || { values: defaults })
  const [values, setLocal] = useState(shared.values)

  useEffect(() => {
    const onChange = () => setLocal({ ...window.__zbdSandbox.values })
    window.addEventListener("zbd-sandbox", onChange)
    return () => window.removeEventListener("zbd-sandbox", onChange)
  }, [])

  const set = (patch) => {
    window.__zbdSandbox.values = { ...window.__zbdSandbox.values, ...patch }
    window.dispatchEvent(new Event("zbd-sandbox"))
  }

  const send = async (step, method, path, body, extraHeaders = {}) => {
    const current = window.__zbdSandbox.values
    const url = `${current.base.replace(/\/$/, "")}${path}`
    const request = { method, url, body }
    const record = (entry) => set({ results: { ...window.__zbdSandbox.values.results, [step]: entry } })
    record({ status: "sending…", request })
    try {
      const response = await fetch(url, {
        method,
        headers: { "x-api-key": current.apiKey, "Content-Type": "application/json", ...extraHeaders },
        body: JSON.stringify(body),
      })
      const text = await response.text()
      let json = text
      try { json = JSON.parse(text) } catch { }
      record({ status: response.status, request, response: json })
      return { ok: response.ok, json }
    } catch (error) {
      record({ status: "network error", request, response: String(error) })
      return { ok: false, json: null }
    }
  }

  return { values, set, send }
}

export const SandboxStyles = {
  card: "not-prose mt-3 rounded-lg border border-gray-200 dark:border-gray-800 p-4",
  input: "w-full rounded-md border border-gray-300 dark:border-gray-700 bg-transparent px-2 py-1 text-sm",
  button: "mt-3 rounded-md bg-primary px-3 py-1 text-sm font-medium text-white disabled:opacity-40",
  label: "mt-2 block text-xs font-medium text-gray-600 dark:text-gray-400",
  hint: "mt-1 text-xs text-gray-600 dark:text-gray-400",
}

export const SandboxField = ({ name, value, onChange, type = "text" }) => (
  <label className={SandboxStyles.label}>
    {name}
    <input className={SandboxStyles.input} type={type} value={value} onChange={(e) => onChange(e.target.value)} />
  </label>
)

export const SandboxResult = ({ entry }) => {
  if (!entry) return null
  const shown = typeof entry.response === "string" ? entry.response : JSON.stringify(entry.response, null, 2)
  return (
    <div className="mt-3 text-xs">
      <div className="font-mono break-all">{entry.request.method} {entry.request.url} → <b>{String(entry.status)}</b></div>
      {entry.response !== undefined ? (
        <pre className="mt-1 max-h-64 overflow-auto rounded-md bg-gray-100 dark:bg-gray-900 p-2">{shown}</pre>
      ) : null}
    </div>
  )
}

export const SandboxDetails = () => {
  const { values, set } = useSandbox()
  return (
    <div className={SandboxStyles.card}>
      <div className="text-sm font-semibold">Your sandbox details</div>
      <div className={SandboxStyles.hint}>Used by the Send buttons on this page. Kept in this tab only and sent straight to the sandbox.</div>
      {SandboxField({ name: "Sandbox API key", value: values.apiKey, onChange: (v) => set({ apiKey: v }), type: "password" })}
      {SandboxField({ name: "Publisher ID", value: values.publisherId, onChange: (v) => set({ publisherId: v }) })}
      {SandboxField({ name: "Workspace ID", value: values.workspaceId, onChange: (v) => set({ workspaceId: v }) })}
      {SandboxField({ name: "API base URL", value: values.base, onChange: (v) => set({ base: v }) })}
    </div>
  )
}

export const SandboxRegister = () => {
  const { values, set, send } = useSandbox()
  const register = async () => {
    const { ok, json } = await send("register", "POST", `/api/v1/publishers/${values.publisherId}/users`, {
      publisher_user_id: values.playerId,
      workspace_id: values.workspaceId,
      accepted_disclosure_type_ids: [6],
    })
    if (ok && json?.data?.user_id) set({ userId: json.data.user_id })
  }
  return (
    <div className={SandboxStyles.card}>
      {SandboxField({ name: "publisher_user_id", value: values.playerId, onChange: (v) => set({ playerId: v }) })}
      <button className={SandboxStyles.button} disabled={!values.apiKey || !values.publisherId || !values.workspaceId} onClick={register}>Send</button>
      <SandboxResult entry={values.results.register} />
    </div>
  )
}

export const SandboxReward = () => {
  const { values, set, send } = useSandbox()
  const reward = () =>
    send("reward", "POST", "/api/v1/transactions/rewards/virtual-currencies",
      { user_id: values.userId, currency_code: values.currency, amount: Number(values.rewardAmount) },
      { "x-workspace-id": values.workspaceId, "Idempotency-Key": crypto.randomUUID() })
  return (
    <div className={SandboxStyles.card}>
      {SandboxField({ name: "user_id", value: values.userId, onChange: (v) => set({ userId: v }) })}
      {SandboxField({ name: "currency_code", value: values.currency, onChange: (v) => set({ currency: v }) })}
      {SandboxField({ name: "amount (minor units)", value: values.rewardAmount, onChange: (v) => set({ rewardAmount: v }) })}
      <button className={SandboxStyles.button} disabled={!values.apiKey || !values.userId} onClick={reward}>Send</button>
      <SandboxResult entry={values.results.reward} />
    </div>
  )
}

export const SandboxWidget = () => {
  const { values, set, send } = useSandbox()
  const components = ["kyc", "bank-linking", "cashout", "method-picker", "balance", "transactions"]
  const open = async () => {
    const { ok, json } = await send("session", "POST", "/api/v1/zbd-widget/sessions", {
      user_id: values.userId,
      workspace_id: values.workspaceId,
      component: values.component,
    })
    if (ok && json?.data?.widget_url) set({ widgetUrl: json.data.widget_url })
  }
  const link = (value) => {
    const url = new URL(values.widgetUrl)
    url.searchParams.set("component", value)
    return url.toString()
  }
  return (
    <div className={SandboxStyles.card}>
      <label className={SandboxStyles.label}>
        component
        <select className={SandboxStyles.input} value={values.component} onChange={(e) => set({ component: e.target.value })}>
          {components.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </label>
      <button className={SandboxStyles.button} disabled={!values.apiKey || !values.userId} onClick={open}>Create session</button>
      <SandboxResult entry={values.results.session} />
      {values.widgetUrl ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {components.map((c) => (
            <a key={c} className="rounded-md border border-gray-300 dark:border-gray-700 px-2 py-1 text-xs" href={link(c)} target="_blank" rel="noopener noreferrer">Open {c}</a>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export const SandboxSettle = () => {
  const { values, set, send } = useSandbox()
  const simulate = () =>
    send("simulate", "POST", `/sandbox/v1/cashouts/${values.payoutId}/simulate`, { mode: values.mode })
  return (
    <div className={SandboxStyles.card}>
      {SandboxField({ name: "Payout ID", value: values.payoutId, onChange: (v) => set({ payoutId: v }) })}
      <label className={SandboxStyles.label}>
        mode
        <select className={SandboxStyles.input} value={values.mode} onChange={(e) => set({ mode: e.target.value })}>
          {["success", "bank_rejection", "returned"].map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      </label>
      <button className={SandboxStyles.button} disabled={!values.apiKey || !values.payoutId} onClick={simulate}>Send</button>
      <SandboxResult entry={values.results.simulate} />
    </div>
  )
}

export const SandboxTopUp = () => {
  const { values, set, send } = useSandbox()
  const fund = () =>
    send("fund", "POST", "/sandbox/developer/pay-in",
      { amount: Number(values.topUp), currency: "USD", idempotency_key: crypto.randomUUID(), account_type: "crb" })
  return (
    <div className={SandboxStyles.card}>
      {SandboxField({ name: "amount (USD, 5 decimals: 10000000 = $100.00)", value: values.topUp, onChange: (v) => set({ topUp: v }) })}
      <button className={SandboxStyles.button} disabled={!values.apiKey} onClick={fund}>Send</button>
      <SandboxResult entry={values.results.fund} />
    </div>
  )
}
