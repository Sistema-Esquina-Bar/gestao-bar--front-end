import { Link } from 'react-router-dom';
import useBodyClass from '../hooks/useBodyClass.js';
import Marca from '../components/Marca.jsx';

export default function Inicio() {
  useBodyClass('inicio');
  return (
    <div className="conteudo">
      <Marca />
      <p className="tag">Área dos funcionários</p>
      <h1>Da brasa<br />pra mesa,<br /><span>sem perder pedido.</span></h1>
      <div className="papeis">
        <div className="papel">📋<b>Garçom</b><span>Comandas pelo celular</span></div>
        <div className="papel">👨‍🍳<b>Cozinha</b><span>Pedidos em tempo real</span></div>
        <div className="papel">📊<b>Gerente</b><span>Vendas, caixa e estoque</span></div>
      </div>
      <div className="acoes">
        <Link className="btn btn-dourado" to="/login">Entrar no sistema</Link>
        <Link className="btn btn-contorno" to="/cadastro">Cadastrar funcionário</Link>
      </div>
    </div>
  );
}
