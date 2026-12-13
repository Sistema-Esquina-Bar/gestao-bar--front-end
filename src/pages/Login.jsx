import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PaginaDividida from '../components/PaginaDividida.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const { entrar } = useAuth();
  const navigate = useNavigate();

  async function aoEnviar(e) {
    e.preventDefault();
    setErro('');
    try {
      const sessao = await entrar(email, senha);
      if (!sessao.funcoes.length) {
        navigate(`/aguardando?nome=${encodeURIComponent(sessao.nome)}`);
        return;
      }
      navigate(sessao.funcoes.includes('Gerente') || sessao.funcoes.includes('Garçom')
        ? '/comandas'
        : '/cozinha');
    } catch (error) {
      if (error.message.includes('Aguardando liberação')) {
        navigate(`/aguardando?nome=${encodeURIComponent(email.split('@')[0])}`);
        return;
      }
      setErro(error.message);
    }
  }

  return (
    <PaginaDividida>
      <div className="caixa">
        <nav className="abas">
          <Link className="on" to="/login">Entrar</Link>
          <Link to="/cadastro">Cadastrar</Link>
        </nav>
        <form className="card" onSubmit={aoEnviar}>
          <h2>Bem-vindo de volta</h2>
          <p className="sub">Use seu e-mail e senha cadastrados no sistema.</p>
          <label htmlFor="email">E-mail</label>
          <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <label htmlFor="senha">Senha</label>
          <input id="senha" type="password" required value={senha} onChange={(e) => setSenha(e.target.value)} />
          {erro && <p className="erro-form" role="alert">{erro}</p>}
          <button className="btn btn-vinho" type="submit">Entrar</button>
        </form>
      </div>
    </PaginaDividida>
  );
}