import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useDados } from '../context/DadosContext.jsx';
import { moeda, nomeMesa, prontos, tempo, totalComanda } from '../utils.js';

function ModalNovaComanda({ garcons, onFechar }) {
  const { usuario } = useAuth();
  const { dados, abrirComanda } = useDados();
  const navigate = useNavigate();

  // o usuário logado aparece primeiro, depois os outros garçons
  const nomes = [usuario.nome, ...garcons.filter((g) => g !== usuario.nome)];
  const [mesa, setMesa] = useState('');
  const [garcom, setGarcom] = useState(usuario.nome);
  const [cliente, setCliente] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    const aoTeclar = (e) => { if (e.key === 'Escape') onFechar(); };
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, [onFechar]);

  async function aoEnviar(e) {
    e.preventDefault();
    const mesaLimpa = mesa.trim();
    if (dados.comandas.some((comanda) => comanda.mesa.toLocaleLowerCase() === mesaLimpa.toLocaleLowerCase())) {
      setErro('Já existe uma comanda aberta para essa mesa.');
      return;
    }
    try {
      const id = await abrirComanda({ mesa: mesaLimpa, cliente: cliente.trim(), garcom });
      navigate(`/comandas/${id}`);
    } catch (error) {
      setErro(error.message);
    }
  }

  return (
    <div className="fundo-modal" onClick={(e) => { if (e.target === e.currentTarget) onFechar(); }}>
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-titulo" onSubmit={aoEnviar}>
        <button type="button" className="fechar" onClick={onFechar} title="Fechar">✕</button>
        <h2 id="modal-titulo">Nova comanda</h2>
        <label htmlFor="n-mesa">Mesa</label>
        <input id="n-mesa" type="text" placeholder="Ex.: 5 ou Balcão" required autoFocus
               value={mesa} onChange={(e) => { setMesa(e.target.value); setErro(''); }} />
        <label htmlFor="n-garcom">Garçom responsável</label>
        <select id="n-garcom" value={garcom} onChange={(e) => setGarcom(e.target.value)}>
          {nomes.map((g, i) => <option key={g} value={g}>{g}{i === 0 ? ' (você)' : ''}</option>)}
        </select>
        <label htmlFor="n-cliente">Nome do cliente (opcional)</label>
        <input id="n-cliente" type="text" placeholder="Ex.: João"
               value={cliente} onChange={(e) => setCliente(e.target.value)} />
        {erro && <p className="erro-form" role="alert">{erro}</p>}
        <button className="btn btn-vinho" type="submit">Abrir comanda</button>
      </form>
    </div>
  );
}

export default function Comandas() {
  const { dados } = useDados();
  const { usuario, garcons: garconsApi } = useAuth();
  const [filtro, setFiltro] = useState('');
  const [modalAberto, setModalAberto] = useState(false);

  const garcons = useMemo(() => [...new Set([
    ...dados.comandas.map((c) => c.garcom),
    ...garconsApi,
  ])], [dados.comandas, garconsApi]);
  const lista = dados.comandas.filter((c) => !filtro || c.garcom === filtro);

  return (
    <main className="pagina">
      <div className="cabeca">
        <div>
          <h1>Comandas abertas</h1>
          <p>{lista.length} {lista.length === 1 ? 'comanda em andamento' : 'comandas em andamento'}</p>
        </div>
        <button className="btn btn-novo" onClick={() => setModalAberto(true)}>＋ Nova comanda</button>
      </div>

      <div className="filtro">
        <label htmlFor="garcom">Garçom:</label>
        <select id="garcom" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="">Todos os garçons</option>
          {garcons.map((g) => <option key={g}>{g}</option>)}
        </select>
      </div>

      <div className="lista-comandas">
        {lista.length ? lista.map((c) => {
          const p = prontos(c);
          const cozinha = c.itens.filter((item) => item.status === 'fila' || item.status === 'preparando').length;
          return (
            <Link key={c.id} className="cartao" to={`/comandas/${c.id}`}>
              <div className="linha">
                <div><small>Comanda #{c.id}</small><h2>{nomeMesa(c.mesa)}</h2></div>
                <div className="preco"><b>{moeda(totalComanda(c))}</b><small>há {tempo(c)}</small></div>
              </div>
              {c.cliente && <div className="pessoa">👥 {c.cliente}</div>}
              <div className="pessoa">👤 {c.garcom}</div>
              <div className="chips">
                <span className="chip">{c.itens.length} itens</span>
                {cozinha > 0 && <span className="chip cozinhando">{cozinha} na cozinha</span>}
                {p > 0 && <span className="chip verde">🔔 {p} prontos</span>}
              </div>
            </Link>
          );
        }) : <p className="vazio">Nenhuma comanda aberta.</p>}
      </div>

      {modalAberto && <ModalNovaComanda garcons={[usuario.nome, ...garcons.filter((nome) => nome !== usuario.nome)]} onFechar={() => setModalAberto(false)} />}
    </main>
  );
}