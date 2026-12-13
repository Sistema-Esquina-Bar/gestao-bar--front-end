import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Marca from './Marca.jsx';

export default function Header() {
  const { usuario, sair } = useAuth();
  const navigate = useNavigate();

  function aoSair(e) {
    e.preventDefault();
    sair();
    navigate('/login');
  }

  const funcoes = usuario.funcoes || [];
  const gerente = funcoes.includes('Gerente');
  const garcom = funcoes.includes('Garçom');
  const cozinha = funcoes.includes('Cozinha');
  const inicio = gerente || garcom ? '/comandas' : '/cozinha';

  return (
    <header className="topo">
      <div className="topo-in">
        <Link to={inicio}><Marca /></Link>
        <nav className="menu">
          {(garcom || gerente) && <NavLink to="/comandas" className={({ isActive }) => (isActive ? 'on' : '')}>📋 Comandas</NavLink>}
          {(cozinha || gerente) && <NavLink to="/cozinha" className={({ isActive }) => (isActive ? 'on' : '')}>👨‍🍳 Cozinha</NavLink>}
          {gerente && <NavLink to="/estoque" className={({ isActive }) => (isActive ? 'on' : '')}>📦 Estoque</NavLink>}
          {gerente && <NavLink to="/gerencia" className={({ isActive }) => (isActive ? 'on' : '')}>📊 Gerência</NavLink>}
        </nav>
        <div className="usuario">
          <div><b>{usuario.nome}</b><small>{funcoes.join(' · ')}</small></div>
          <a href="/login" onClick={aoSair} title="Sair">⎋</a>
        </div>
      </div>
    </header>
  );
}
