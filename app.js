const SUPABASE_URL = "https://wedfusjqakxohllvirtd.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_tO4_cuFWBMNODz7ZdIuF6g_psUCYgJ-";
const TABLE = "registros_entregas";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    flowType: "pkce",
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

const authScreen = document.getElementById("authScreen");
const appScreen = document.getElementById("appScreen");
const tabLogin = document.getElementById("tabLogin");
const tabCadastro = document.getElementById("tabCadastro");
const authTitle = document.getElementById("authTitle");
const authSubtitle = document.getElementById("authSubtitle");
const authForm = document.getElementById("authForm");
const authSubmit = document.getElementById("authSubmit");
const authMsg = document.getElementById("authMsg");
const googleLoginBtn = document.getElementById("googleLoginBtn");
const logoutBtn = document.getElementById("logoutBtn");
const userEmailLabel = document.getElementById("userEmailLabel");

const form = document.getElementById("registroForm");
const listaEl = document.getElementById("listaRegistros");
const exportBtn = document.getElementById("exportCsvBtn");
const comparativoBox = document.getElementById("comparativoBox");

const kmInicialInput = document.getElementById("kmInicial");
const kmFinalInput = document.getElementById("kmFinal");
const kmPreview = document.getElementById("kmCalculadoPreview");

let modoAuth = "login";
let usuarioAtual = null;
let registrosCache = [];
let periodoAtual = "dia";
let carregandoId = null;

document.getElementById("data").valueAsDate = new Date();

const moeda = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const gastoTotal = (r) => Number(r.gasolina) + Number(r.comida) + Number(r.pedagio) + Number(r.outros);
const lucroReg = (r) => Number(r.bruto) - gastoTotal(r);

function atualizarPreviewKm() {
  const ini = parseFloat(kmInicialInput.value) || 0;
  const fim = parseFloat(kmFinalInput.value) || 0;
  if (fim > 0 && fim < ini) {
    kmPreview.textContent = "Atenção: KM Final menor que o KM Inicial.";
    return;
  }
  const diff = fim > ini ? fim - ini : 0;
  kmPreview.textContent = `KM rodados no dia: ${diff.toFixed(1)} km`;
}

function sugerirKmInicial() {
  const comKmFinal = registrosCache.find((r) => r.km_final !== null && r.km_final !== undefined);
  if (comKmFinal && !kmInicialInput.value) {
    kmInicialInput.value = comKmFinal.km_final;
    atualizarPreviewKm();
  }
}

kmInicialInput.addEventListener("input", atualizarPreviewKm);
kmFinalInput.addEventListener("input", atualizarPreviewKm);

function setModoAuth(modo) {
  modoAuth = modo;
  authMsg.textContent = "";
  const isCadastro = modo === "cadastro";
  tabLogin.classList.toggle("active", !isCadastro);
  tabCadastro.classList.toggle("active", isCadastro);
  authTitle.textContent = isCadastro ? "Criar conta com e-mail" : "Entrar na conta";
  authSubtitle.textContent = isCadastro
    ? "Cadastre seu e-mail e senha para salvar seus registros."
    : "Acesse seus registros de entregas e gastos.";
  authSubmit.textContent = isCadastro ? "Criar conta" : "Entrar";
}

tabLogin.addEventListener("click", () => setModoAuth("login"));
tabCadastro.addEventListener("click", () => setModoAuth("cadastro"));

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("authEmail").value.trim();
  const password = document.getElementById("authSenha").value;
  authMsg.textContent = "Processando...";

  if (modoAuth === "cadastro") {
    const { data, error } = await supabaseClient.auth.signUp({ email, password });
    if (error) {
      authMsg.textContent = "Erro ao criar conta: " + error.message;
      return;
    }
    authMsg.textContent = data.session
      ? "Conta criada! Entrando..."
      : "Conta criada! Verifique seu e-mail para confirmar e depois faça login.";
    return;
  }

  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) {
    authMsg.textContent = "Falha no login: " + error.message;
  }
});

googleLoginBtn.addEventListener("click", async () => {
  authMsg.textContent = "Redirecionando para o Google...";
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const { error } = await supabaseClient.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });
  if (error) authMsg.textContent = "Erro no Google: " + error.message;
});

logoutBtn.addEventListener("click", async () => {
  await supabaseClient.auth.signOut();
});

function parseDataLocal(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d);
}
const inicioDoDia = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const addDias = (date, dias) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + dias);
  return copy;
};
const filtrarIntervalo = (registros, inicio, fimExclusivo) =>
  registros.filter((r) => {
    const d = parseDataLocal(r.data);
    return d >= inicio && (!fimExclusivo || d < fimExclusivo);
  });

function calcularMetricas(lista) {
  const bruto = lista.reduce((acc, r) => acc + Number(r.bruto), 0);
  const gasolina = lista.reduce((acc, r) => acc + Number(r.gasolina), 0);
  const comida = lista.reduce((acc, r) => acc + Number(r.comida), 0);
  const pedagio = lista.reduce((acc, r) => acc + Number(r.pedagio), 0);
  const outros = lista.reduce((acc, r) => acc + Number(r.outros), 0);
  const gastos = gasolina + comida + pedagio + outros;
  const km = lista.reduce((acc, r) => acc + Number(r.km), 0);
  const entregas = lista.reduce((acc, r) => acc + Number(r.entregas), 0);
  const lucro = bruto - gastos;
  return {
    bruto, gasolina, comida, pedagio, outros, gastos, lucro, km, entregas,
    mediaKm: km > 0 ? lucro / km : 0,
    mediaEntrega: entregas > 0 ? lucro / entregas : 0,
  };
}

function obterJanelasPeriodo(periodo) {
  const hoje = inicioDoDia(new Date());
  const amanha = addDias(hoje, 1);
  if (periodo === "dia") return { atualIni: hoje, atualFim: amanha, antIni: addDias(hoje, -1), antFim: hoje, rotulo: "ontem" };
  if (periodo === "semana") return { atualIni: addDias(hoje, -6), atualFim: amanha, antIni: addDias(hoje, -13), antFim: addDias(hoje, -6), rotulo: "7 dias anteriores" };
  if (periodo === "mes") {
    const iniMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const iniMesAnt = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
    return { atualIni: iniMes, atualFim: amanha, antIni: iniMesAnt, antFim: iniMes, rotulo: "mês anterior" };
  }
  return null;
}

function renderizar() {
  const ordenados = [...registrosCache].sort((a, b) => b.data.localeCompare(a.data));
  const janelas = obterJanelasPeriodo(periodoAtual);
  const baseAtual = janelas ? filtrarIntervalo(ordenados, janelas.atualIni, janelas.atualFim) : ordenados;
  const m = calcularMetricas(baseAtual);

  document.getElementById("totalLucro").textContent = moeda(m.lucro);
  document.getElementById("totalBruto").textContent = moeda(m.bruto);
  document.getElementById("totalKmEntregas").textContent = `${m.km.toFixed(1)} km • ${m.entregas}`;
  document.getElementById("mediasResumo").textContent = `${moeda(m.mediaKm)} • ${moeda(m.mediaEntrega)}`;

  document.getElementById("gastoGasolina").textContent = moeda(m.gasolina);
  document.getElementById("gastoComida").textContent = moeda(m.comida);
  document.getElementById("gastoPedagio").textContent = moeda(m.pedagio);
  document.getElementById("gastoOutros").textContent = moeda(m.outros);
  document.getElementById("totalGastos").textContent = moeda(m.gastos);

  if (!janelas) {
    comparativoBox.className = "comparativo neutro";
    comparativoBox.textContent = "Visualizando todo o histórico acumulado.";
  } else {
    const baseAnt = filtrarIntervalo(ordenados, janelas.antIni, janelas.antFim);
    const mAnt = calcularMetricas(baseAnt);
    const diffLucro = m.lucro - mAnt.lucro;
    const pct = mAnt.lucro !== 0 ? ((diffLucro / Math.abs(mAnt.lucro)) * 100).toFixed(1) : null;
    const sinal = diffLucro > 0 ? "+" : "";
    comparativoBox.className = `comparativo ${diffLucro > 0 ? "positivo" : diffLucro < 0 ? "negativo" : "neutro"}`;
    comparativoBox.textContent =
      `vs. ${janelas.rotulo}: Lucro ${sinal}${moeda(diffLucro)}${pct !== null ? ` (${sinal}${pct}%)` : ""} • ` +
      `KM: ${(m.km - mAnt.km >= 0 ? "+" : "")}${(m.km - mAnt.km).toFixed(1)} • ` +
      `Entregas: ${m.entregas - mAnt.entregas >= 0 ? "+" : ""}${m.entregas - mAnt.entregas}`;
  }

  listaEl.innerHTML = baseAtual.length
    ? baseAtual.map((r) => {
        const [y, m, d] = r.data.split("-");
        const faixaKm = r.km_inicial != null && r.km_final != null ? ` (${r.km_inicial} → ${r.km_final})` : "";
        return `
          <div class="item">
            <div class="item-top">
              <strong>${d}/${m}/${y}</strong>
              <span class="item-lucro">${moeda(lucroReg(r))}</span>
            </div>
            <div class="item-details">
              KM: ${r.km}${faixaKm} | Entregas: ${r.entregas} | Bruto: ${moeda(r.bruto)}<br>
              Gasolina: ${moeda(r.gasolina)} | Comida: ${moeda(r.comida)} | Pedágio: ${moeda(r.pedagio)} | Outros: ${moeda(r.outros)}
              ${r.obs ? `<br>Obs: ${r.obs}` : ""}
            </div>
            <button class="btn-delete" type="button" onclick="excluirRegistro(${r.id})">Excluir</button>
          </div>
        `;
      }).join("")
    : `<p class="item-details">Sem registros nesse período.</p>`;
}

async function carregarRegistros() {
  if (!usuarioAtual || carregandoId === usuarioAtual.id) return;
  carregandoId = usuarioAtual.id;
  try {
    const { data, error } = await supabaseClient
      .from(TABLE)
      .select("*")
      .eq("user_id", usuarioAtual.id)
      .order("data", { ascending: false });

    if (error) {
      alert("Erro ao carregar registros: " + error.message);
      return;
    }
    registrosCache = data || [];
    renderizar();
    sugerirKmInicial();
  } finally {
    carregandoId = null;
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!usuarioAtual) return;

  const kmInicial = parseFloat(kmInicialInput.value) || 0;
  const kmFinal = parseFloat(kmFinalInput.value) || 0;

  if (kmFinal < kmInicial) {
    return alert("O KM Final não pode ser menor que o KM Inicial.");
  }

  const novo = {
    user_id: usuarioAtual.id,
    data: document.getElementById("data").value,
    km_inicial: kmInicial,
    km_final: kmFinal,
    km: Number((kmFinal - kmInicial).toFixed(1)),
    entregas: parseInt(document.getElementById("entregas").value, 10) || 0,
    bruto: parseFloat(document.getElementById("bruto").value) || 0,
    gasolina: parseFloat(document.getElementById("gasolina").value) || 0,
    comida: parseFloat(document.getElementById("comida").value) || 0,
    pedagio: parseFloat(document.getElementById("pedagio").value) || 0,
    outros: parseFloat(document.getElementById("outros").value) || 0,
    obs: document.getElementById("obs").value.trim(),
  };

  const { error } = await supabaseClient.from(TABLE).insert([novo]);
  if (error) return alert("Erro ao salvar: " + error.message);

  form.reset();
  document.getElementById("data").valueAsDate = new Date();
  ["gasolina", "comida", "pedagio", "outros"].forEach((id) => (document.getElementById(id).value = 0));
  atualizarPreviewKm();
  await carregarRegistros();
});

window.excluirRegistro = async function (id) {
  const { error } = await supabaseClient.from(TABLE).delete().eq("id", id);
  if (error) return alert("Erro ao excluir: " + error.message);
  await carregarRegistros();
};

document.querySelectorAll(".chip[data-periodo]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".chip[data-periodo]").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    periodoAtual = btn.dataset.periodo;
    renderizar();
  });
});

exportBtn.addEventListener("click", () => {
  if (!registrosCache.length) return alert("Sem dados para exportar.");
  const header = ["data,km_inicial,km_final,km,entregas,bruto,gasolina,comida,pedagio,outros,total_gasto,lucro,obs"];
  const rows = registrosCache.map((r) =>
    [r.data, r.km_inicial ?? "", r.km_final ?? "", r.km, r.entregas, r.bruto, r.gasolina, r.comida, r.pedagio, r.outros, gastoTotal(r).toFixed(2), lucroReg(r).toFixed(2), `"${(r.obs || "").replaceAll('"', '""')}"`].join(",")
  );
  const blob = new Blob([header.concat(rows).join("\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "controle-entregas.csv";
  a.click();
});

function aplicarSessao(session) {
  usuarioAtual = session?.user || null;
  if (usuarioAtual) {
    authScreen.classList.add("hidden");
    appScreen.classList.remove("hidden");
    userEmailLabel.textContent = usuarioAtual.email;
    carregarRegistros();
  } else {
    registrosCache = [];
    appScreen.classList.add("hidden");
    authScreen.classList.remove("hidden");
  }
}

supabaseClient.auth.getSession().then(({ data }) => {
  aplicarSessao(data.session);
  if (window.location.search.includes("code=") || window.location.hash.includes("access_token=")) {
    window.history.replaceState({}, document.title, window.location.pathname);
  }
});

supabaseClient.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "TOKEN_REFRESHED") {
    aplicarSessao(session);
    if (event === "SIGNED_IN" && (window.location.search.includes("code=") || window.location.hash.includes("access_token="))) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }
});
