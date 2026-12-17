import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from './AuthContext.jsx';

const DadosContext = createContext(null);
const VAZIO = { categorias: [], categoriasInfo: [], produtos: [], comandas: [], vendas: [], fechamentos: [] };
const ms = (iso) => (iso ? new Date(iso).getTime() : null);

// converte o que a API devolve no formato que as telas usam
function converter({ categorias, produtos, pedidos, vendas, fechamentos }) {
  const indice = new Map(categorias.map((categoria, i) => [categoria.id, i]));
  const cat = (id) => indice.get(id) ?? -1;
  return {
    categorias: categorias.map((categoria) => categoria.categoria),
    categoriasInfo: categorias,
    produtos: produtos.map((produto) => ({
      id: produto.id,
      nome: produto.nome,
      preco: produto.preco,
      custo: produto.custo,
      estoque: produto.estoque,
      minEstoque: produto.minimo_estoque,
      cat: cat(produto.categoria_id),
    })),
    comandas: pedidos.map((pedido) => ({
      id: pedido.id,
      mesa: pedido.mesa,
      cliente: pedido.cliente,
      garcom: pedido.garcom,
      criadaEm: ms(pedido.data_criacao),
      itens: pedido.itens.map((item) => ({
        id: item.id,
        produtoId: item.produto_id,
        nome: item.nome,
        preco: item.preco,
        status: item.status,
        pedidoId: item.lote, // itens enviados juntos
        observacao: item.observacao,
        cozinha: item.cozinha,
        setor: item.setor,
        filaEm: ms(item.fila_em),
        iniciouEm: ms(item.iniciou_em),
        prontoEm: ms(item.pronto_em),
      })),
    })),
    vendas: vendas.map((venda) => ({
      id: venda.id,
      comandaId: venda.pedido_id,
      mesa: venda.mesa,
      garcom: venda.garcom,
      pagamento: venda.pagamento,
      total: venda.total,
      pagaEm: ms(venda.paga_em),
      itens: venda.itens.map((item) => ({
        produtoId: item.produto_id, nome: item.nome, preco: item.preco, cat: cat(item.categoria_id),
      })),
    })),
    fechamentos: fechamentos.map((fechamento) => ({
      id: fechamento.id,
      data: ms(fechamento.data),
      dinheiroContado: fechamento.dinheiro_contado,
      total: fechamento.total_dia,
      comandas: fechamento.qtd_comandas,
      observacao: fechamento.observacao,
    })),
  };
}

export function DadosProvider({ children }) {
  const { usuario } = useAuth();
  const [dados, setDados] = useState(VAZIO);
  const [carregado, setCarregado] = useState(false);
  const ultima = useRef(0);
  const liberado = Boolean(usuario?.funcoes.length);
  const gerente = Boolean(usuario?.funcoes.includes('Gerente'));

  const recarregar = useCallback(async () => {
    const numero = ++ultima.current;
    const [categorias, produtos, pedidos, vendas, fechamentos] = await Promise.all([
      api('/Categoria'),
      api('/Produto'),
      api('/Pedido'),
      gerente ? api('/Venda') : [],
      gerente ? api('/Fechamento') : [],
    ]);
    if (numero !== ultima.current) return; // chegou uma resposta mais nova
    setDados(converter({ categorias, produtos, pedidos, vendas, fechamentos }));
    setCarregado(true);
  }, [gerente]);

  // carrega ao entrar e atualiza a cada 5 segundos (a cozinha e o salão se enxergam)
  useEffect(() => {
    if (!liberado) {
      ultima.current++;
      setDados(VAZIO);
      setCarregado(false);
      return undefined;
    }
    const buscar = () => recarregar().catch(() => {});
    buscar();
    const timer = window.setInterval(buscar, 5000);
    return () => window.clearInterval(timer);
  }, [liberado, usuario?.id, recarregar]);

  // roda a ação na API, atualiza a tela e avisa se der erro
  const executar = useCallback(async (acao) => {
    try {
      await acao();
      await recarregar();
      return true;
    } catch (error) {
      window.alert(error.message);
      recarregar().catch(() => {});
      return false;
    }
  }, [recarregar]);

  const post = (caminho, corpo) => api(caminho, { method: 'POST', body: corpo ? JSON.stringify(corpo) : undefined });
  const patch = (caminho, corpo) => api(caminho, { method: 'PATCH', body: JSON.stringify(corpo) });
  const itemDe = (comandaId, indice) =>
    dados.comandas.find((comanda) => comanda.id === comandaId)?.itens[indice];

  const abrirComanda = useCallback(async ({ mesa, cliente, garcom }) => {
    const pedido = await post('/Pedido', { mesa, cliente, garcom });
    await recarregar();
    return pedido.id;
  }, [recarregar]);

  const adicionarPedido = useCallback((comandaId, linhas) => executar(() =>
    post(`/Pedido/${comandaId}/itens`, {
      linhas: linhas.map((linha) => ({
        produto_id: linha.produtoId, quantidade: linha.quantidade, observacao: linha.observacao || '',
      })),
    })), [executar]);

   // "setor" limita a mudança aos itens daquele setor dentro do lote (espetinho ou cozinha)
  const atualizarStatusPedido = useCallback((comandaId, lote, status, setor) =>
    executar(() => patch(`/Pedido/${comandaId}/lotes/${lote}/status`, { status, setor })), [executar]);

  // usa o id do item (mais seguro que a posição na lista, que muda a cada atualização)
  const atualizarStatusItemPorId = useCallback((itemId, status) =>
    executar(() => patch(`/Item/${itemId}/status`, { status })), [executar]);
  
  const mudarItem = useCallback((comandaId, indice, status) => {
    const item = itemDe(comandaId, indice);
    return item ? executar(() => patch(`/Item/${item.id}/status`, { status })) : false;
  }, [executar, dados.comandas]);

  const atualizarStatusItem = mudarItem;
  const marcarEntregue = useCallback((comandaId, indice) => mudarItem(comandaId, indice, 'entregue'), [mudarItem]);

  const cancelarItem = useCallback((comandaId, indice) => {
    const item = itemDe(comandaId, indice);
    return item ? executar(() => post(`/Item/${item.id}/cancelar`)) : false;
  }, [executar, dados.comandas]);

  const fecharComanda = useCallback((comandaId, pagamento) =>
    executar(() => post(`/Pedido/${comandaId}/fechar`, { pagamento })), [executar]);

  const cancelarComanda = useCallback((comandaId) =>
    executar(() => post(`/Pedido/${comandaId}/cancelar`)), [executar]);

  const adicionarCategoria = useCallback((categoria, setor = 'balcao') =>
    executar(() => post('/Categoria', { categoria, setor })), [executar]);

  const editarSetorCategoria = useCallback((categoriaId, setor) =>
    executar(() => patch(`/Categoria/${categoriaId}`, { setor })), [executar]);

  const salvarProduto = useCallback((produto) => executar(async () => {
    const categoria = dados.categoriasInfo[produto.cat];
    if (!categoria) throw new Error('Crie e escolha uma categoria antes de salvar o produto.');
    const corpo = {
      nome: produto.nome,
      preco: produto.preco,
      custo: produto.custo,
      estoque: produto.estoque,
      minimo_estoque: produto.minEstoque,
      categoria_id: categoria.id,
    };
    if (produto.id) await patch(`/Produto/${produto.id}`, corpo);
    else await post('/Produto', corpo);
  }), [executar, dados.categoriasInfo]);

  const removerProduto = useCallback((produtoId) =>
    executar(() => api(`/Produto/${produtoId}`, { method: 'DELETE' })), [executar]);

  const adicionarEstoque = useCallback((produtoId, quantidade) =>
    executar(() => post(`/Produto/${produtoId}/estoque`, { quantidade })), [executar]);

  const registrarFechamento = useCallback(({ dinheiroContado, observacao }) =>
    executar(() => post('/Fechamento', { dinheiro_contado: dinheiroContado, observacao })), [executar]);

  return (
    <DadosContext.Provider value={{
      dados, carregado, abrirComanda, adicionarPedido, atualizarStatusPedido, atualizarStatusItem,
      atualizarStatusItemPorId, editarSetorCategoria, marcarEntregue,
      cancelarItem, fecharComanda, cancelarComanda, adicionarCategoria, salvarProduto,
      removerProduto, adicionarEstoque, registrarFechamento,
    }}>
      {children}
    </DadosContext.Provider>
  );
}

export const useDados = () => useContext(DadosContext);