import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, apiLogin, getToken, setToken } from '../api.js';

const AuthContext = createContext(null);
const FUNCAO = { garcom: 'Garçom', cozinha: 'Cozinha', gerente: 'Gerente' };

function paraSessao(pessoa) {
  return {
    id: pessoa.id,
    nome: pessoa.nome,
    email: pessoa.email,
    funcoes: pessoa.liberado ? [FUNCAO[pessoa.cargo]] : [],
  };
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [equipe, setEquipe] = useState([]);
  const [garcons, setGarcons] = useState([]);
  const [carregando, setCarregando] = useState(() => Boolean(getToken()));

  const sair = useCallback(() => {
    setToken(null);
    setUsuario(null);
    setEquipe([]);
    setGarcons([]);
  }, []);

  const carregarEquipe = useCallback(async () => {
    const funcionarios = await api('/Funcionario');
    setEquipe(funcionarios.map((pessoa) => ({ ...paraSessao(pessoa), cargo: pessoa.cargo, liberado: pessoa.liberado })));
  }, []);

  // limpa o que versões antigas guardavam no navegador
  useEffect(() => {
    ['usuario', 'espetinho:dados', 'espetinho:equipe'].forEach((chave) => localStorage.removeItem(chave));
  }, []);

  // recupera a sessão ao recarregar a página
  useEffect(() => {
    if (!getToken()) return;
    api('/me')
      .then((pessoa) => setUsuario(paraSessao(pessoa)))
      .catch(() => setToken(null))
      .finally(() => setCarregando(false));
  }, []);

  // token vencido durante o uso
  useEffect(() => {
    window.addEventListener('espetinho:sessao-expirada', sair);
    return () => window.removeEventListener('espetinho:sessao-expirada', sair);
  }, [sair]);

    // o gerente pode ter mudado o cargo depois do login: relê o usuário quando a API negar algo
  useEffect(() => {
    const reler = () => api('/me').then((pessoa) => setUsuario(paraSessao(pessoa))).catch(() => {});
    window.addEventListener('espetinho:permissao-negada', reler);
    return () => window.removeEventListener('espetinho:permissao-negada', reler);
  }, []);
  
  // listas que dependem de quem entrou
  useEffect(() => {
    if (!usuario?.funcoes.length) return;
    api('/garcons').then((lista) => setGarcons(lista.map((g) => g.nome))).catch(() => setGarcons([]));
    if (usuario.funcoes.includes('Gerente')) carregarEquipe().catch(() => setEquipe([]));
  }, [usuario, carregarEquipe]);

  const entrar = useCallback(async (email, senha) => {
    await apiLogin(email.trim(), senha);
    const sessao = paraSessao(await api('/me'));
    setUsuario(sessao);
    return sessao;
  }, []);

  const cadastrar = useCallback(async ({ nome, email, senha, cpf, dataNascimento }) => {
    await api('/cadastro', {
      method: 'POST',
      body: JSON.stringify({
        nome: nome.trim(),
        email: email.trim(),
        senha,
        cpf: String(cpf || '').replace(/\D/g, ''),
        data_nascimento: dataNascimento,
      }),
    });
    return true;
  }, []);

  const definirCargo = useCallback(async (id, cargo) => {
    await api(`/Funcionario/${id}/liberar`, { method: 'PATCH', body: JSON.stringify({ cargo }) });
    await carregarEquipe();
  }, [carregarEquipe]);

  return (
    <AuthContext.Provider value={{
      usuario, equipe, garcons, carregando, entrar, cadastrar, definirCargo, sair,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);