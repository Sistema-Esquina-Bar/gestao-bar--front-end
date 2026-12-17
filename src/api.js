// sem barra no final: os caminhos já começam com "/" (ex.: "/login"); com barra dupla a API responde 404
const API_URL = (import.meta.env.VITE_API_URL || 'https://gestao-bar-yvcx.onrender.com').replace(/\/+$/, '');

export function getToken() {
  return localStorage.getItem('espetinho:token');
}

export function setToken(token) {
  if (token) localStorage.setItem('espetinho:token', token);
  else localStorage.removeItem('espetinho:token');
}

// o FastAPI devolve "detail" como texto ou como lista (erros de validação)
function mensagem(data, padrao) {
  const d = data?.detail;
  if (typeof d === 'string') return d;
  if (Array.isArray(d) && d.length) {
    const campo = Array.isArray(d[0].loc) ? d[0].loc[d[0].loc.length - 1] : '';
    return `Confira o campo "${campo}": ${d[0].msg}`;
  }
  return padrao;
}

export async function api(path, options = {}) {
  const token = getToken();
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error('Não foi possível falar com a API. Ela está rodando?');
    throw new Error(`Não foi possível falar com a API (${API_URL}). Se o endereço está certo, é bloqueio de CORS: confira CORS_ORIGINS no Render.`);
  }
  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);
  if (response.status === 401 && token) {
    setToken(null); // sessão expirada: o AuthContext volta para o login
    window.dispatchEvent(new Event('espetinho:sessao-expirada'));
  }
  if (response.status === 403 && token) {
    // o cargo pode ter sido alterado pelo gerente depois do login: confere de novo
    window.dispatchEvent(new Event('espetinho:permissao-negada'));
  }
  if (!response.ok) {
    const erro = new Error(mensagem(data, 'Não foi possível concluir a operação.'));
    erro.status = response.status;
    throw erro;
  }
  return data;
}

export async function apiLogin(email, senha) {
  const body = new URLSearchParams({ username: email, password: senha });
  let response;
  try {
    response = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
  } catch {
    throw new Error('Não foi possível falar com a API. Ela está rodando?');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const erro = new Error(mensagem(data, 'E-mail ou senha inválidos.'));
    erro.status = response.status;
    throw erro;
  }
  setToken(data.access_token);
  return data;
}
