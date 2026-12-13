import { useEffect, useMemo, useState } from 'react';
import { useDados } from '../context/DadosContext.jsx';
import useBodyClass from '../hooks/useBodyClass.js';
import { nomeMesa } from '../utils.js';

function minutosDesde(instante) {
  const minutos = Math.max(0, Math.floor((Date.now() - (instante || Date.now())) / 60000));
  return minutos < 1 ? 'agora' : `${minutos} min`;
}

export default function Cozinha() {
  useBodyClass('cozinha-body');
  const { dados, atualizarStatusPedido, atualizarStatusItem } = useDados();
  const [, atualizarRelogio] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => atualizarRelogio((valor) => valor + 1), 15000);
    return () => window.clearInterval(timer);
  }, []);

  const pedidos = useMemo(() => dados.comandas.flatMap((comanda) => {
    const itens = comanda.itens.filter((item) =>
      item.status !== 'cancelado' && item.cozinha
    );
    const porPedido = new Map();
    itens.forEach((item) => {
      const chave = item.pedidoId || `antigo-${comanda.id}`;
      if (!porPedido.has(chave)) porPedido.set(chave, []);
      porPedido.get(chave).push(item);
    });
    return Array.from(porPedido.entries()).map(([pedidoId, linhas]) => ({
      chave: `${comanda.id}-${pedidoId}`,
      comanda,
      pedidoId: linhas[0].pedidoId,
      linhas,
    }));
  }), [dados.comandas]);

  const porStatus = (status) => pedidos.flatMap((pedido) => {
    const linhas = pedido.linhas.filter((item) => item.status === status);
    return linhas.length ? [{ ...pedido, linhas }] : [];
  });

  function marcar(pedido, status) {
    if (pedido.pedidoId) {
      atualizarStatusPedido(pedido.comanda.id, pedido.pedidoId, status);
      return;
    }
    pedido.linhas.forEach((item) => {
      const indice = pedido.comanda.itens.indexOf(item);
      if (indice >= 0) atualizarStatusPedido(pedido.comanda.id, item.pedidoId, status);
    });
  }

  const colunas = [
    { status: 'fila', titulo: '◉ Na fila', classe: 'fila', acao: 'preparando', texto: 'Iniciar' },
    { status: 'preparando', titulo: '♨ Na brasa', classe: 'brasa', acao: 'pronto', texto: 'Pronto' },
    { status: 'pronto', titulo: '▣ Prontos · aguardando garçom', classe: 'prontos', acao: null, texto: '' },
  ];

  return (
    <main className="pagina cozinha-pagina">
      <div className="cozinha-cabeca">
        <div><h1>Cozinha</h1><p>Pedidos enviados pelos garçons · atualizado automaticamente</p></div>
        <button className="btn btn-cozinha" onClick={() => document.documentElement.requestFullscreen?.()}>⛶ Tela cheia</button>
      </div>
      <div className="colunas-cozinha">
        {colunas.map((coluna) => {
          const lista = porStatus(coluna.status);
          return (
            <section className={`coluna-cozinha ${coluna.classe}`} key={coluna.status}>
              <h2>{coluna.titulo}<span>{lista.reduce((soma, pedido) => soma + pedido.linhas.length, 0)}</span></h2>
              {lista.length ? lista.map((pedido) => {
                const inicio = coluna.status === 'preparando'
                  ? pedido.linhas[0].iniciouEm
                  : pedido.linhas[0].filaEm || pedido.comanda.criadaEm;
                return (
                  <article className="cartao-cozinha" key={`${pedido.chave}-${coluna.status}`}>
                    <div className="linha">
                      <div><h3>{nomeMesa(pedido.comanda.mesa)}</h3><small>Comanda #{pedido.comanda.id}</small></div>
                      <span className="tempo-cozinha">{minutosDesde(inicio)}</span>
                    </div>
                    {pedido.linhas.map((item, indice) => (
                      <div className="linha-pedido-cozinha" key={`${item.produtoId}-${indice}`}>
                        <div>
                          <b>1× {item.nome}</b>
                          {item.observacao && <small className="alerta-observacao">⚠ {item.observacao}</small>}
                        </div>
                        {coluna.acao && (
                          <button onClick={() => atualizarStatusItem(pedido.comanda.id, pedido.comanda.itens.indexOf(item), coluna.acao)}>
                            {coluna.texto}
                          </button>
                        )}
                      </div>
                    ))}
                    {coluna.acao && pedido.linhas.length > 1 && (
                      <button className="iniciar-todos" onClick={() => marcar(pedido, coluna.acao)}>
                        ✓ {coluna.acao === 'preparando' ? 'Iniciar todos' : 'Marcar todos prontos'}
                      </button>
                    )}
                  </article>
                );
              }) : <p className="vazio-cozinha">Nada por aqui.</p>}
            </section>
          );
        })}
      </div>
    </main>
  );
}