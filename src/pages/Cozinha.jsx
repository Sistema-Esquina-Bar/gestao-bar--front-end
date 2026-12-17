import { useEffect, useMemo, useState } from 'react';
import { useDados } from '../context/DadosContext.jsx';
import useBodyClass from '../hooks/useBodyClass.js';
import { nomeMesa } from '../utils.js';

function minutosDesde(instante) {
  const minutos = Math.max(0, Math.floor((Date.now() - (instante || Date.now())) / 60000));
  return minutos < 1 ? 'agora' : `${minutos} min`;
}

// cada parte da página: o setor do item decide em qual delas ele aparece
const SETORES = [
  {
    setor: 'espetinho',
    titulo: '🔥 Espetinhos',
    classe: 'setor-espetinhos',
    colunas: [
      { status: 'fila', titulo: '◉ Na fila', classe: 'fila', acao: 'preparando', texto: 'Iniciar' },
      { status: 'preparando', titulo: '♨ Na brasa', classe: 'brasa', acao: 'pronto', texto: 'Pronto' },
      { status: 'pronto', titulo: '▣ Prontos · aguardando garçom', classe: 'prontos', acao: null, texto: '' },
    ],
  },
  {
    setor: 'cozinha',
    titulo: '🍽 Demais itens',
    classe: 'setor-outros',
    colunas: [
      { status: 'fila', titulo: '◉ Na fila', classe: 'fila', acao: 'preparando', texto: 'Iniciar' },
      { status: 'preparando', titulo: '♨ Preparando', classe: 'brasa', acao: 'pronto', texto: 'Pronto' },
      { status: 'pronto', titulo: '▣ Prontos · aguardando garçom', classe: 'prontos', acao: null, texto: '' },
    ],
  },
];

export default function Cozinha() {
  useBodyClass('cozinha-body');
  const { dados, atualizarStatusPedido, atualizarStatusItemPorId } = useDados();
  const [, atualizarRelogio] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => atualizarRelogio((valor) => valor + 1), 15000);
    return () => window.clearInterval(timer);
  }, []);

  // agrupa por setor e, dentro dele, por comanda + lote (itens enviados juntos)
  const porSetor = useMemo(() => {
    const resultado = { espetinho: [], cozinha: [] };
    dados.comandas.forEach((comanda) => {
      const grupos = new Map();
      comanda.itens.forEach((item) => {
        if (!item.cozinha || item.status === 'cancelado') return;
        // item antigo sem setor cai em "cozinha"
        const setor = item.setor === 'espetinho' ? 'espetinho' : 'cozinha';
        const chave = `${setor}-${item.pedidoId}`;
        if (!grupos.has(chave)) grupos.set(chave, { setor, lote: item.pedidoId, linhas: [] });
        grupos.get(chave).linhas.push(item);
      });
      grupos.forEach((grupo, chave) => {
        resultado[grupo.setor].push({ chave: `${comanda.id}-${chave}`, comanda, ...grupo });
      });
    });
    return resultado;
  }, [dados.comandas]);

  const porStatus = (setor, status) => porSetor[setor].flatMap((pedido) => {
    const linhas = pedido.linhas.filter((item) => item.status === status);
    return linhas.length ? [{ ...pedido, linhas }] : [];
  });

  const totalAtivos = (setor) => porSetor[setor].reduce((soma, pedido) =>
    soma + pedido.linhas.filter((item) => item.status === 'fila' || item.status === 'preparando').length, 0);

  return (
    <main className="pagina cozinha-pagina">
      <div className="cozinha-cabeca">
        <div><h1>Cozinha</h1><p>Pedidos enviados pelos garçons · atualizado automaticamente</p></div>
        <button className="btn btn-cozinha" onClick={() => document.documentElement.requestFullscreen?.()}>⛶ Tela cheia</button>
      </div>

      {SETORES.map(({ setor, titulo, classe, colunas }) => (
        <section className={`setor-cozinha ${classe}`} key={setor}>
          <h2>{titulo}<span>{totalAtivos(setor)} em andamento</span></h2>
          <div className="colunas-cozinha">
            {colunas.map((coluna) => {
              const lista = porStatus(setor, coluna.status);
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
                        {pedido.linhas.map((item) => (
                          <div className="linha-pedido-cozinha" key={item.id}>
                            <div>
                              <b>1× {item.nome}</b>
                              {item.observacao && <small className="alerta-observacao">⚠ {item.observacao}</small>}
                            </div>
                            {coluna.acao && (
                              <button onClick={() => atualizarStatusItemPorId(item.id, coluna.acao)}>
                                {coluna.texto}
                              </button>
                            )}
                          </div>
                        ))}
                        {coluna.acao && pedido.linhas.length > 1 && (
                          <button
                            className="iniciar-todos"
                            onClick={() => atualizarStatusPedido(pedido.comanda.id, pedido.lote, coluna.acao, setor)}
                          >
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
        </section>
      ))}
    </main>
  );
}