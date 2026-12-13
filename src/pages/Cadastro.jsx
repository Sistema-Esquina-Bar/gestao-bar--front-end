import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PaginaDividida from '../components/PaginaDividida.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Cadastro() {
  const [form, setForm] = useState({ nome: '', email: '', senha: '', cpf: '', dataNascimento: '' });
  const [erro, setErro] = useState('');
  const { cadastrar } = useAuth();
  const navigate = useNavigate();
  const campo = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function aoEnviar(e) {
    e.preventDefault();
    setErro('');
    try {
      await cadastrar(form);
      navigate(`/confirmar-email?email=${encodeURIComponent(form.email)}`);
    } catch (error) {
      setErro(error.message);
    }
  }

  return (
    <PaginaDividida>
      <div className="caixa">
        <nav className="abas">
          <Link to="/login">Entrar</Link>
          <Link className="on" to="/cadastro">Cadastrar</Link>
        </nav>
        <form className="card" onSubmit={aoEnviar}>
          <h2>Novo funcionário</h2>
          <p className="sub">Após o cadastro, o gerente libera sua função.</p>
          <label htmlFor="nome">Nome completo</label>
          <input id="nome" type="text" required value={form.nome} onChange={campo('nome')} />
          <label htmlFor="email">E-mail</label>
          <input id="email" type="email" required value={form.email} onChange={campo('email')} />
          <label htmlFor="cpf">CPF</label>
          <input id="cpf" inputMode="numeric" pattern="[0-9]{11}" minLength={11} maxLength={11} required value={form.cpf} onChange={campo('cpf')} />
          <label htmlFor="nascimento">Data de nascimento</label>
          <input id="nascimento" type="date" required value={form.dataNascimento} onChange={campo('dataNascimento')} />
          <label htmlFor="senha">Senha</label>
          <input id="senha" type="password" minLength={8} required value={form.senha} onChange={campo('senha')} />
          {erro && <p className="erro-form" role="alert">{erro}</p>}
          <button className="btn btn-vinho" type="submit">Criar cadastro</button>
        </form>
      </div>
    </PaginaDividida>
  );
}