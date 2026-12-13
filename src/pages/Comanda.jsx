import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useDados } from '../context/DadosContext.jsx';
import { moeda, nomeMesa, tempo, totalComanda } from '../utils.js';

const ROTULO = {
  fila: 'Na fila',
  preparando: 'Na brasa',
  pronto: 'Pronto',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
};
const PAGAMENTOS = ['Dinheiro', 'Pix', 'Cartão de débito', 'Cartão de crédito'];

function Modal({ titulo, fechar, children, classe = '' }) {
  return (
    <div className="fundo-modal" onClick={(e) => { if (e.target === e.currentTarget) fechar(); }}>
      <section className={`modal ${classe}`} role="dialog" aria-modal="true">
        <button type="button" className="fechar" onClick={fechar} aria-label="Fechar">✕</button>
        <h2>{titulo}</h2>
        {children}
      </section>
    </div>
  );
}

export default function Comanda() {
  const { id } = useParams();
  const {
    dados, carregado, adicionarPedido, marcarEntregue, cancelarItem, fecharComanda, cancelarComanda,
  } = useDados();
  const [aba, setAba] = useState(0);
  const [rascunho, setRascunho] = useState({});
  const [revisando, setRevisando] = useState(false);
  const [pagamentoAberto, setPagamentoAberto] = useState(false);
  const [pagamento, setPagamento] = useState('Pix');

  const comanda = dados.comandas.find((c) => c.id === Number(id));
  const categorias = dados.categorias;
  const selecionados = useMemo(() => Object.entries(rascunho)
    .map(([produtoId, linha]) => ({
      produto: dados.produtos.find((p) => p.id === Number(produtoId)),
      ...linha,
    }))
    .filter((linha) => linha.produto && linha.quantidade > 0), [dados.produtos, rascunho]);
  const totalRascunho = selecionados.reduce((soma, linha) =>
    soma + linha.produto.preco * linha.quantidade, 0);

  if (!carregado) return <p className="vazio">Carregando…</p>;
  if (!comanda) return <Navigate to="/comandas" replace />;
  const produtos = dados.produtos.filter((produto) => produto.cat === aba);

  function alterarQuantidade(produto, delta) {
    setRascunho((atual) => {
      const linha = atual[produto.id] || { quantidade: 0, observacao: '' };
      const quantidade = Math.max(0, Math.min(produto.estoque, linha.quantidade + delta));
      const novo = { ...atual };
      if (quantidade === 0) delete novo[produto.id];
      else novo[produto.id] = { ...linha, quantidade };
      return novo;
    });
  }

  async function enviarPedido(e) {
    e.preventDefault();
    const enviado = await adicionarPedido(comanda.id, selecionados.map(({ produto, quantidade, observacao }) => ({
      produtoId: produto.id, quantidade, observacao,
    })));
    if (!enviado) return; // deu erro: mantém o rascunho para tentar de novo
    setRascunho({});
    setRevisando(false);
  }

  function confirmarCancelamento() {
    if (window.confirm(`Cancelar a comanda ${nomeMesa(comanda.mesa)}? Os itens ativos retornarão ao estoque.`)) {
      cancelarComanda(comanda.id);
    }
  }

  return (
    <main className="pagina">
      <div className="cabeca">
        <div className="titulo-mesa">
          <Link className="voltar" to="/comandas" title="Voltar">←</Link>
          <div>
            <small>Comanda #{comanda.id} · aberta há {tempo(comanda)} · garçom: {comanda.garcom}</small>
            <h1>{nomeMesa(comanda.mesa)}{comanda.cliente && <span className="cliente-titulo"> · {comanda.cliente}</span>}</h1>
          </div>
        </div>
        <div className="total"><small>Total</small><b>{moeda(totalComanda(comanda))}</b></div>
      </div>

      <div className="layout-comanda">
        <section>
          <div className="cats">
            {categorias.map((nome, i) => (
              <button key={nome} className={i === aba ? 'on' : ''} onClick={() => setAba(i)}>{nome}</button>
            ))}
          </div>
          {!categorias.length && <p className="vazio">Nenhum produto cadastrado. O gerente cadastra em Estoque.</p>}
          <div className="produtos">
            {produtos.map((produto) => {
              const quantidade = rascunho[produto.id]?.quantidade || 0;
              return (
                <div className={`produto ${quantidade ? 'selecionado' : ''}`} key={produto.id}>
                  <div>
                    <b>{produto.nome}</b>
                    <span className="preco">{moeda(produto.preco)}</span>
                    <small>{produto.estoque} em estoque</small>
                  </div>
                  {quantidade ? (
                    <div className="seletor-qtd">
                      <button type="button" aria-label={`Remover ${produto.nome}`} onClick={() => alterarQuantidade(produto, -1)}>−</button>
                      <b>{quantidade}</b>
                      <button type="button" aria-label={`Adicionar ${produto.nome}`} disabled={quantidade >= produto.estoque} onClick={() => alterarQuantidade(produto, 1)}>＋</button>
                    </div>
                  ) : (
                    <button disabled={produto.estoque < 1} title="Adicionar ao pedido" onClick={() => alterarQuantidade(produto, 1)}>＋</button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <aside>
          <section className="itens">
            <h2>▣ Itens da comanda</h2>
            {comanda.itens.length ? (
              <ul>
                {comanda.itens.map((item, indice) => (
                  <li className={item.status === 'cancelado' ? 'item-cancelado' : ''} key={`${item.pedidoId}-${indice}`}>
                    <div className="info">
                      <b>1× {item.nome}</b>
                      {item.observacao && <small className="observacao-item">Obs: {item.observacao}</small>}
                      <span className={`selo ${item.status}`}>{ROTULO[item.status] || item.status}</span>
                      <small className={item.status === 'cancelado' ? 'preco-riscado' : ''}>{moeda(item.preco)}</small>
                    </div>
                    {item.status === 'pronto' && (
                      <button className="btn-entregue" onClick={() => marcarEntregue(comanda.id, indice)}>✓ Entregue</button>
                    )}
                    {item.status !== 'cancelado' && (
                      <button className="btn-x" title="Cancelar item" aria-label={`Cancelar ${item.nome}`} onClick={() => cancelarItem(comanda.id, indice)}>✕</button>
                    )}
                  </li>
                ))}
              </ul>
            ) : <p className="vazio">Nenhum item lançado ainda.</p>}
          </section>
          <div className="acoes-comanda">
            <button className="btn btn-cancelar" onClick={confirmarCancelamento}>⊘ Cancelar</button>
            <button className="btn btn-vinho" disabled={totalComanda(comanda) <= 0} onClick={() => setPagamentoAberto(true)}>▣ Fechar conta</button>
          </div>
        </aside>
      </div>

      {selecionados.length > 0 && (
        <button className="resumo-rascunho" onClick={() => setRevisando(true)}>
          <span>▤ {selecionados.reduce((soma, linha) => soma + linha.quantidade, 0)} itens · {moeda(totalRascunho)}</span>
          <b>Revisar e enviar ↗</b>
        </button>
      )}

      {revisando && (
        <Modal titulo={`Novo pedido · ${nomeMesa(comanda.mesa)}`} fechar={() => setRevisando(false)} classe="modal-pedido">
          <form onSubmit={enviarPedido}>
            {selecionados.map(({ produto, quantidade, observacao }) => (
              <div className="linha-revisao" key={produto.id}>
                <div className="linha-revisao-cabeca">
                  <b>{quantidade}× {produto.nome}</b>
                  <div className="seletor-qtd">
                    <button type="button" onClick={() => alterarQuantidade(produto, -1)}>−</button>
                    <span>{quantidade}</span>
                    <button type="button" onClick={() => alterarQuantidade(produto, 1)}>＋</button>
                  </div>
                </div>
                <input
                  aria-label={`Observação para ${produto.nome}`}
                  placeholder="Observação (ex.: bem passado, sem cebola)"
                  value={observacao}
                  onChange={(e) => setRascunho((atual) => ({
                    ...atual,
                    [produto.id]: { ...atual[produto.id], observacao: e.target.value },
                  }))}
                />
              </div>
            ))}
            <div className="total-revisao"><b>Total do pedido</b><b>{moeda(totalRascunho)}</b></div>
            <button className="btn btn-vinho" type="submit">↗ Enviar pedido</button>
          </form>
        </Modal>
      )}

      {pagamentoAberto && (
        <Modal titulo={`Fechar conta · ${moeda(totalComanda(comanda))}`} fechar={() => setPagamentoAberto(false)} classe="modal-pagamento">
          <div className="opcoes-pagamento">
            {PAGAMENTOS.map((forma) => (
              <button key={forma} className={pagamento === forma ? 'on' : ''} onClick={() => setPagamento(forma)}>{forma}</button>
            ))}
          </div>
          <p className="aviso-pagamento">Confirme somente após o estabelecimento receber o pagamento.</p>
          <button className="btn btn-vinho" onClick={() => fecharComanda(comanda.id, pagamento)}>✓ Confirmar pagamento</button>
        </Modal>
      )}
    </main>
  );
}
